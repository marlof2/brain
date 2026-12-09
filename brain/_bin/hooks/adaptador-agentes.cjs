#!/usr/bin/env node
// O QUE É: adaptador único dos hooks dos clientes de IA (Claude Code, Codex,
// Devin e Antigravity, este com o nome interno `gemini`).
// O QUE FAZ: traduz cada evento para o formato do cliente.
//   SessionStart: indica a entrada (AGENTS.md e índice) e limpa sessões antigas.
//   UserPromptSubmit / PreInvocation: sugere até três notas pelo índice e pelo
//     frontmatter, com deduplicação por sessão e limite de caracteres.
//   Stop: roda `conferir` em leitura e, quando a infraestrutura mudou, o
//     `harness`; devolve ao agente as pendências como continuação limitada.
//   PreToolUse: restringe o subagente leitor a notas do Brain e o revisor a
//     comandos de leitura do Git e do brain.sh; no papel `subagente`, pede
//     confirmação nativa antes de criar ou retomar subagente Fable/Mythos.
//   PostToolUse (subagente): registra o agentId de subagente restrito.
//   metricas: imprime as métricas locais (tempo, caminhos, volume, falhas).
// Mutações documentais ficam nos comandos explícitos do brain.sh; o hook só lê.
// QUEM USA: os manifestos de hooks (.claude/settings.json, .codex/hooks.json,
// .devin/hooks.v1.json, .agents/hooks.json) e os papéis do Claude Code.
// COMO USAR: `./brain/brain.sh hook <Evento> <cliente> [papel]` com o payload
// JSON do cliente no stdin, ou `./brain/brain.sh metricas`.

const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const os = require('node:os')
const { spawnSync } = require('node:child_process')
const { domainPath: isDomainPath, loadNotes, normalize, tagsGenericas, readStamp } = require('../lib/lib-brain.cjs')

const ROOT = path.resolve(__dirname, '../../..')
const EVENTS = new Set(['SessionStart', 'UserPromptSubmit', 'PreInvocation', 'Stop'])
const PROTOCOL = 'Brain: siga AGENTS.md e localize as fontes pertinentes em brain/INDICE.md.'
const MAX_CONTEXT = 2000
const VISIBILITY = 'Informe etapas e hooks observados sem repetir a cada comando ou prompt. Ao consultar regra, nota ou domínio pertinente, cite a fonte. Uma sugestão do hook não prova leitura. Use **Modelo principal:** seguido apenas do nome conhecido, sem a origem, ou desconhecido. Só quando houver subagentes informe seus modelos solicitados e confirmados.'
const MAX_HARNESS_BLOCKS = 2
const ROUTING_EFFORTS = new Set(['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max', 'ultra'])
const GENERIC_RESUME = /^(?:pode |por favor )?(?:continue|continuar|prossiga|prosseguir|retome|retomar|siga|seguir)(?: de onde parou)?[.!?]*$/
const KEY = crypto.createHash('sha256').update(ROOT).digest('hex').slice(0, 20)
const STATE = path.join(os.tmpdir(), `brain-hooks-${process.getuid ? process.getuid() : 'default'}`)
// Preferência privada, por usuário e checkout; não é versionada nem expira no /tmp.
const CONFIG_HOME = path.isAbsolute(process.env.XDG_CONFIG_HOME || '') ? process.env.XDG_CONFIG_HOME : path.join(os.homedir(), '.config')
const METRICS_FILE = path.join(CONFIG_HOME, 'brain', 'metricas', KEY + '.json')
const METRIC_LOG = path.join(STATE, KEY + '.metrics.jsonl')
const PREVIOUS_METRIC_LOG = path.join(STATE, KEY + '.metrics.previous.jsonl')
const EVALUATION_LOG = path.join(STATE, KEY + '.avaliacoes.jsonl')
const ROUTING_FILE = path.join(CONFIG_HOME, 'brain', 'roteamento', KEY + '.json')
const STOP_WORDS = new Set(
  'ajuste ajustar altere alterar consulte criar implemente implementar sistema projeto brain contrato especificacao interface funcionalidade para como uma com dos das que por sobre pedido fazer faca gostaria preciso quero fluxo atual fonte markdown antes depois corrigir corrija'.split(' ')
)

function tokens(text) {
  const words = normalize(text).match(/[a-z0-9]{3,}/g) || []
  const result = new Set()
  for (const w of words) {
    if (!/^\d+$/.test(w) && !STOP_WORDS.has(w)) {
      result.add(w)
    }
  }
  return result
}

function atomicJson(file, value) {
  const temp = `${file}.${process.pid}.tmp`
  fs.writeFileSync(temp, JSON.stringify(value, null, 2), { mode: 0o600, flag: 'wx' })
  try { fs.renameSync(temp, file) } finally { fs.rmSync(temp, { force: true }) }
}

function routingEnabled() {
  try {
    const config = JSON.parse(fs.readFileSync(ROUTING_FILE, 'utf8'))
    return config.ativo !== false
  } catch { return true }
}

function routingContext(model, effort) {
  if (!routingEnabled()) {
    return 'Brain Model Routing: desligado (modo manual). Não recomende nem imponha modelos ou aprovações próprias do roteamento; siga a escolha do usuário e as demais permissões.'
  }
  const instruction = 'Brain Model Routing: ativo. Avalie modelo e esforço separadamente antes de trabalho não trivial. Se recomendar mudar o modelo ou só o esforço, encerre o turno com o bloco de brain-fluxo na resposta final.'
  if (model === 'gpt-6-luna' || model === 'gpt-5.6-luna') {
    return instruction + ' Com Luna, leitura delimitada e resumo podem ser adequados. Para mapear código ou especificar comportamento existente, avalie Terra high. Para especificações complexas ou regras de backend complexas, avalie Sol 6.2 high. Compare com a etapa real antes de prosseguir.'
  }
  if (model === 'gpt-6.1-terra') {
    const hint = ' Para mapear código e documentar comportamento existente entre componentes, avalie Terra high.'
    return instruction + hint + (effort === 'low'
      ? ' Neste turno, Terra está em low. Se a etapa exigir high, faça a pausa com Terra nos dois campos de modelo.'
      : effort ? '' : ' Se o esforço estiver indisponível, considere o nível que o usuário declarar para este turno e não presuma que esteja em high.')
  }
  return instruction
}

function routingCommand(action) {
  if (!action || action === 'status') {
    console.log('Model Routing: ' + (routingEnabled() ? 'ligado' : 'desligado (manual)') + ' — preferência deste usuário e checkout.')
    return
  }
  if (!['ligar', 'desligar'].includes(action)) {
    console.error('Uso: ./brain/brain.sh roteamento [status|ligar|desligar]')
    process.exitCode = 1
    return
  }
  fs.mkdirSync(path.dirname(ROUTING_FILE), { recursive: true, mode: 0o700 })
  atomicJson(ROUTING_FILE, { ativo: action === 'ligar' })
  console.log('Model Routing: ' + (action === 'ligar' ? 'ligado' : 'desligado (manual)') + ' — preferência deste usuário e checkout.')
}

function cicloMetricas() {
  const config = readState(METRICS_FILE, null)
  return config?.ativo === true && typeof config.ciclo === 'string' ? config.ciclo : null
}

function lockMetrics() {
  fs.mkdirSync(path.dirname(METRICS_FILE), { recursive: true, mode: 0o700 })
  return acquireLock(METRICS_FILE + '.lock')
}

function metricsCommand(action) {
  if (action !== 'status') {
    const unlock = lockMetrics()
    try {
      if (action === 'desligar') atomicJson(METRICS_FILE, { ativo: false })
      else if (!cicloMetricas()) atomicJson(METRICS_FILE, { ativo: true, ciclo: crypto.randomUUID() })
    } finally { unlock() }
  }
  console.log('Métricas: ' + (cicloMetricas() ? 'ligadas' : 'desligadas') + ' — preferência deste usuário e checkout.')
}

function clearMetrics() {
  const { salvar } = require('../lib/relatorio-metricas.cjs')
  const unlock = lockMetrics()
  try {
    const ligadas = Boolean(cicloMetricas())
    if (fs.lstatSync(STATE, { throwIfNoEntry: false })) {
      assertPrivateState()
      const pendingTurns = fs.readdirSync(STATE)
        .filter(name => name.startsWith(KEY + '.') && /^[a-f0-9]{24}\.turno\.json$/.test(name.slice(KEY.length + 1)))
        .map(name => path.join(STATE, name))
      const files = [METRIC_LOG, PREVIOUS_METRIC_LOG, EVALUATION_LOG, EVALUATION_LOG + '.anterior', ...pendingTurns]
      for (const file of files) {
        const info = fs.lstatSync(file, { throwIfNoEntry: false })
        if (info && !info.isFile()) throw new Error('Arquivo de métricas inesperado: ' + path.basename(file))
      }
      for (const file of files) fs.rmSync(file, { force: true })
    }
    if (ligadas) atomicJson(METRICS_FILE, { ativo: true, ciclo: crypto.randomUUID() })
    const destino = salvar(ROOT, { records: [], evaluation: { registros: [], invalidos: 0 }, ligadas })
    console.log('Histórico das métricas limpo. Relatório atualizado: ' + destino)
  } finally { unlock() }
}

function command(args, timeout = 8000) {
  const [cmd, ...cmdArgs] = args
  const res = spawnSync(cmd, cmdArgs, {
    cwd: ROOT,
    encoding: 'utf8',
    timeout
  })
  return {
    returncode: res.status ?? 1,
    stdout: res.stdout || '',
    stderr: res.stderr || ''
  }
}

function context(event, text, client) {
  if (client === 'gemini') return { injectSteps: [{ systemMessage: { systemMessage: text } }] }
  const output = {
    hookSpecificOutput: {
      hookEventName: event,
      additionalContext: text
    }
  }
  return output
}

// Trechos de restrição ("não modifique a autenticação", "preserve as permissões",
// "sem subagentes") citam o que não deve mudar, não o assunto do pedido. Saem da
// busca lexical até o fim da frase; códigos REG continuam valendo no texto todo.
// Só ordens de restrição: "o lembrete não chega", "cliente sem CPF" e "a agenda
// mantém" continuam sendo o assunto.
const VERBS = '(?:modifique|modificar|altere|alterar|mexa|mexer|mude|mudar|toque|tocar|quebre|quebrar|' +
  'remova|remover|apague|apagar|instale|instalar|inicie|iniciar|conecte|conectar|consulte|consultar|' +
  'use|usar|crie|criar|faca|fazer|afirme|edite|editar|commite|envie|enviar)'
const RESTRICTION = new RegExp('\\b(?:(?:nao|nunca)(?: (?:se|o|a|os|as))? ' + VERBS + '|sem ' + VERBS +
  '|preserve|preservando|mantenha|mantendo|exceto)\\b[^.;!?\\n]*', 'g')
// "Nesta sessão", "desta cópia", "neste checkout" descrevem o ambiente do agente.
const ENVIRONMENT = /\b(?:nest|dest|ness|dess)[ae]s? (?:sessao|copia|conversa|checkout|maquina|branch|worktree)\b/g
function focus(prompt) {
  const stripped = normalize(prompt).replace(RESTRICTION, ' ').replace(ENVIRONMENT, ' ')
  return tokens(stripped).size ? stripped : prompt
}

function suggestions(fullPrompt) {
  const prompt = focus(fullPrompt)
  const indexPath = path.join(ROOT, 'brain/INDICE.md')
  const stat = fs.lstatSync(indexPath)
  if (!stat.isFile() || stat.size > 512 * 1024) throw new Error('Índice inválido')
  const content = fs.readFileSync(indexPath, 'utf8')
  const wanted = tokens(prompt)
  const normalizedPrompt = normalize(prompt)
  const words = new Set(normalizedPrompt.match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) || [])
  const parts = new Set(normalizedPrompt.match(/[a-z0-9]+/g) || [])
  const notes = loadNotes({ metadataOnly: true })
  const byPath = new Map(notes.map(note => ['brain/' + note.relative, note]))
  const genericTags = tagsGenericas(notes)
  if (wanted.size === 0 && ![...words].some(word => /^[a-z]{2,4}-\d{3}$/.test(word))) return []

  const rules = new Set(fullPrompt.toUpperCase().match(/REG-[A-Z]{3}-[0-9]{3}/g) || [])
  if (rules.size > 0) {
    const catalogPath = path.join(ROOT, 'brain/Nucleo/00 - Protocolo/Catálogo de Regras.md')
    if (byPath.has('brain/Nucleo/00 - Protocolo/Catálogo de Regras.md')) {
      const catalog = fs.readFileSync(catalogPath, 'utf8')
      const ruleRegex = /^\| (REG-[A-Z]{3}-[0-9]{3}) \| ([^|]+) \| \[([^\]]+)\]\(([^)]+)\)/gm
      const explicit = []
      let match
      while ((match = ruleRegex.exec(catalog)) !== null) {
        const [_, code, label, title, link] = match
        if (!rules.has(code)) continue
        const rel = path.relative(ROOT, path.resolve(path.dirname(catalogPath), decodeURIComponent(link))).split(path.sep).join('/')
        const note = byPath.get(rel)
        if (!note) continue
        const maturity = ['rascunho', 'a-validar'].includes(note.status) ? ' [' + note.status + ']' : ''
        explicit.push({
          path: rel,
          title,
          description: ' — ' + code + ': ' + label.trim().slice(0, 100) + maturity,
          file: note.file,
          score: 100
        })
      }
      const unique = new Map()
      for (const item of explicit) {
        if (!unique.has(item.path)) unique.set(item.path, item)
      }
      if (unique.size) return fingerprint(Array.from(unique.values()).slice(0, 3))
    }
  }

  const selected = []
  const indexed = new Set()
  const lineRegex = /^- \*\*\[([^\]]+)\]\(([^)]+)\)\*\*(.*)$/gm
  let match
  while ((match = lineRegex.exec(content)) !== null) {
    const [_, title, link, description] = match
    const relative = 'brain/' + decodeURIComponent(link)
    const note = byPath.get(relative)
    if (!note || indexed.has(relative)) continue
    indexed.add(relative)
    if (
      relative.includes('/_Templates/') ||
      relative.includes('/Registros/') ||
      relative.endsWith('MANIFESTO.md') ||
      relative.endsWith('_Inventário do Projeto.md')
    ) {
      continue
    }
    const titleTokens = tokens(title.replace(/_/g, ' '))
    const descTokens = tokens(description)
    let matchesCount = 0
    for (const t of titleTokens) {
      if (wanted.has(t)) matchesCount++
    }
    let descMatchesCount = 0
    for (const t of descTokens) {
      if (wanted.has(t)) descMatchesCount++
    }
    const normalizedTitle = normalize(title)
    const tags = note.tags
    const matchingTags = tags.map(normalize).filter(tag =>
      tag.length >= 3 && !STOP_WORDS.has(tag) && !genericTags.has(tag) &&
      (words.has(tag) || (tag.includes('-') && tag.split('-').every(part => parts.has(part))))
    )
    const tagScore = matchingTags.some(tag => tag.split('-').filter(word => word.length >= 3).length >= 2)
      ? 52 : matchingTags.length ? 40 : 0
    const titleMatch = normalizedTitle.length >= 12 && normalizedPrompt.includes(normalizedTitle)
    if (!titleMatch && !tagScore && matchesCount === 0) continue
    const score = (titleMatch ? 80 : 0) + tagScore + matchesCount * 4 + descMatchesCount
    const maturity = ['rascunho', 'a-validar'].includes(note.status) ? ' [' + note.status + ']' : ''
    selected.push({
      path: relative,
      title,
      description: maturity + description.slice(0, 120),
      file: note.file,
      score
    })
  }
  selected.sort((a, b) => b.score - a.score || a.path.localeCompare(b.path))
  // Reserva no máximo uma vaga para o domínio declarado pela especificação
  // mais relevante. Não percorre grafo nem injeta corpo de nota.
  const top = selected[0]
  if (!top) return []
  const relevant = selected.filter(item => item.score * 2 >= top.score)
  if (top.path.startsWith('brain/Projeto/Especificações/')) {
    for (const domainPath of byPath.get(top.path)?.dominios || []) {
      const domain = byPath.get(domainPath)
      if (!domain || !isDomainPath(domainPath)) continue
      const maturity = ['rascunho', 'a-validar'].includes(domain.status) ? ' [' + domain.status + ']' : ''
      const item = {
        path: domainPath,
        title: domain.title,
        description: ' — domínio referenciado pela especificação' + maturity,
        file: domain.file
      }
      return fingerprint([top, item, ...relevant.filter(x => x.path !== top.path && x.path !== domainPath)].slice(0, 3))
    }
  }
  return fingerprint(relevant.slice(0, 3))
}

function fingerprint(choices) {
  return choices.map(item => ({
    ...item,
    hash: crypto.createHash('sha256').update(fs.readFileSync(item.file)).digest('hex')
  }))
}

function metric(event, output, started, paths = [], redundant = 0, failure = false, details = {}) {
  let text = ''
  if (output.injectSteps && output.injectSteps.length > 0) {
    const step = output.injectSteps[0].systemMessage
    text = (step && typeof step === 'object') ? (step.systemMessage || '') : ''
  } else if (output.hookSpecificOutput) {
    text = output.hookSpecificOutput.additionalContext || ''
  } else if (output.reason) {
    text = output.reason
  }
  const warning = output.systemMessage || ''
  const duration = Math.round(Number(process.hrtime.bigint() - started) / 1e6)
  const record = {
    timestamp: Date.now() / 1000,
    event,
    duration_ms: duration,
    chars: text.length,
    tokens_estimated_chars_div_4: Math.floor((text.length + 3) / 4),
    suggested_paths: Array.from(paths),
    repeated_suggestions_avoided: redundant,
    failure_or_manual_fallback: failure || Boolean(warning),
    continued: output.decision === 'block' || output.decision === 'continue',
    ...details
  }
  try {
    if (fs.existsSync(METRIC_LOG)) {
      const stat = fs.statSync(METRIC_LOG)
      if (stat.size > 256 * 1024) {
        fs.renameSync(METRIC_LOG, PREVIOUS_METRIC_LOG)
      }
    }
    fs.appendFileSync(METRIC_LOG, JSON.stringify(record) + '\n', { mode: 0o600 })
  } catch {}
}

function readState(file, fallbackValue) {
  if (!file) return fallbackValue
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) ?? fallbackValue
  } catch {
    return fallbackValue
  }
}

function readMetrics(lerAvaliacoes) {
  let records = []
  let invalid = 0
  if (fs.existsSync(STATE)) assertPrivateState()
  const evaluation = lerAvaliacoes(EVALUATION_LOG)
  if (fs.lstatSync(METRIC_LOG, { throwIfNoEntry: false })?.isFile()) {
    records = fs.readFileSync(METRIC_LOG, 'utf8').split('\n').filter(Boolean).flatMap(line => {
      try {
        const value = JSON.parse(line)
        if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('registro inválido')
        return [value]
      } catch {
        invalid++
        return []
      }
    })
  }
  return { records, evaluation, invalid, ligadas: Boolean(cicloMetricas()) }
}

function fallback(event, client, message) {
  if (client === 'gemini' && event !== 'Stop') return [context(event, message, client), [], 0, true]
  if (event === 'Stop' && ['gemini', 'devin'].includes(client)) {
    console.error(message)
    return [{}, [], 0, true]
  }
  return [{ systemMessage: message }, [], 0, true]
}

// O hook não recebe esforço. A transcrição do Codex pode já conter o contexto
// do turno quando UserPromptSubmit roda. Leia só o final, sem usar outros turnos.
function codexTurnEffort({ transcript_path: file, turn_id: turn, model }) {
  if (typeof file !== 'string' || !path.isAbsolute(file) || typeof turn !== 'string' || !turn || !model) return
  try {
    const fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK)
    try {
      const info = fs.fstatSync(fd)
      if (!info.isFile() || (process.getuid && info.uid !== process.getuid())) return
      const size = Math.min(info.size, 1024 * 1024)
      const offset = info.size - size
      const buffer = Buffer.alloc(size)
      const bytes = fs.readSync(fd, buffer, 0, size, offset)
      const lines = buffer.toString('utf8', 0, bytes).split('\n')
      for (let i = lines.length - 1; i >= (offset ? 1 : 0); i--) {
        let record
        try { record = JSON.parse(lines[i]) } catch { continue }
        if (record?.type !== 'turn_context' || record.payload?.turn_id !== turn) continue
        const effort = record.payload.effort
        if (record.payload.model === model && ROUTING_EFFORTS.has(effort)) return effort
        return
      }
    } finally { fs.closeSync(fd) }
  } catch { /* Transcrição opcional ou ainda indisponível. */ }
}

function entryRouting(event, payload, client) {
  if (!['codex', 'claude'].includes(client)) return ''
  const model = client === 'codex' && typeof payload.model === 'string' &&
    /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(payload.model) ? payload.model : undefined
  const effort = event === 'UserPromptSubmit' && model && routingEnabled() ? codexTurnEffort(payload) : undefined
  const modelText = client !== 'codex' ? '' : [
    model ? 'Brain: modelo informado neste evento: ' + model : 'Brain: modelo deste evento indisponível',
    effort ? 'esforço observado no registro deste turno: ' + effort : 'esforço não informado pelo hook'
  ].join('; ') + '. '
  return modelText + routingContext(event === 'UserPromptSubmit' ? model : undefined, effort)
}

// Só reconhece a pausa contratual emitida como mensagem completa da principal.
function routingPause(message) {
  if (typeof message !== 'string' || message.length > 4000) return false
  const lines = message.trim().split(/\r?\n/).filter(line => line.trim())
  if (lines.length !== 7) return false
  const title = lines[0].trim().replace(/^\*\*(.+)\*\*$/, '$1').replace(/^#{1,3}\s+/, '')
  const contracts = {
    'Model Routing — troca recomendada': [['Modelo atual', 'Modelo recomendado', 'Raciocínio recomendado', 'Etapa', 'Motivo'], 'Aguardando troca de modelo ou autorização para continuar com o atual.'],
    'Model Routing — aprovação de subagente': [['Tarefa', 'Modelo recomendado', 'Raciocínio recomendado', 'Motivo', 'Alternativa'], 'Aguardando sua escolha antes de iniciar o subagente.']
  }
  if (!Object.hasOwn(contracts, title)) return false
  const contract = contracts[title]
  const valid = contract[0]
      .every((label, i) => {
        const line = lines[i + 1].trim().replace(/\*\*/g, '')
        return line.startsWith('- ' + label + ':') && line.slice(label.length + 3).trim()
      }) &&
    (lines[6].trim() === contract[1] || (title === 'Model Routing — troca recomendada' &&
      lines[6].trim() === 'Aguardando ajuste de modelo ou esforço, ou autorização para continuar com a configuração atual.'))
  if (!valid) return false
  if (title === 'Model Routing — aprovação de subagente') return { kind: 'subagent' }
  const field = i => lines[i].replace(/\*\*/g, '').replace(/^[^:]+:/, '').trim()
  return { kind: 'main', current: field(1), model: field(2), effort: field(3) }
}

function pendingCodexRouting(file, payload, prompt) {
  const pause = readState(file, null)
  if (!pause) return {}
  const effort = codexTurnEffort(payload)
  if (payload.model === pause.model && effort === pause.effort) {
    fs.rmSync(file, { force: true })
    return {}
  }
  const stillObserved = payload.model === pause.current &&
    (pause.current !== pause.model || (effort && effort === pause.before && effort !== pause.effort))
  const target = pause.model + ' com esforço ' + pause.effort
  const instruction = 'Brain Model Routing: pausa da etapa anterior pendente. A recomendação foi ' + target +
    '. Para retomar a etapa, confirme o ajuste ou a autorização explícita para seguir com a configuração atual.'
  if (stillObserved && GENERIC_RESUME.test(normalize(prompt).trim().replace(/\s+/g, ' '))) {
    return { reason: instruction }
  }
  return { context: instruction + ' Um pedido genérico de continuação não autoriza a retomada. Dúvidas e pedidos independentes podem ser atendidos.' }
}

function handle(event, payload, client = 'codex', timings = {}) {
  const isGemini = client === 'gemini'
  const session = isGemini ? payload.conversationId : payload.session_id
  const sessionPrefix = typeof session === 'string' && session
    ? path.join(STATE, KEY + '.' + crypto.createHash('sha256').update(client + ':' + session).digest('hex').slice(0, 20))
    : null
  const routingFile = client === 'codex' && sessionPrefix && sessionPrefix + '.routing-pause.json'

  if (event === 'UserPromptSubmit' || event === 'PreInvocation') {
    const prompt = isGemini ? payload.lastUserInput : payload.prompt ?? payload.user_prompt ?? payload.message
    let pending = {}
    if (routingFile && event === 'UserPromptSubmit' && typeof prompt === 'string') {
      if (routingEnabled()) pending = pendingCodexRouting(routingFile, payload, prompt)
      else fs.rmSync(routingFile, { force: true })
    }
    if (pending.reason) return [{ decision: 'block', reason: pending.reason, systemMessage: pending.reason }, [], 0]
    const routing = [entryRouting(event, payload, client), pending.context].filter(Boolean).join(' ')
    const modelContext = routing ? routing + ' Brain: hook UserPromptSubmit executado. ' + VISIBILITY : ''
    if (typeof prompt !== 'string' || !prompt.trim()) return [modelContext ? context(event, modelContext, client) : {}, [], 0]
    const choices = suggestions(prompt.slice(0, 16000))
    const seenFile = sessionPrefix && sessionPrefix + '.seen.json'
    const seen = readState(seenFile, {})
    const fresh = choices.filter(item => seen[item.path] !== item.hash)
    let text = (modelContext ? modelContext + '\n' : '') + 'Brain: caminhos sugeridos. Abra somente o necessário e confira a maturidade da nota.'
    const paths = []
    for (const item of fresh) {
      const label = (item.title + item.description).replace(/[\p{Cc}]/gu, ' ').slice(0, 220)
      const line = '\n- ' + item.path.replace(/[\p{Cc}]/gu, ' ') + ' — ' + label
      if (text.length + line.length > MAX_CONTEXT) continue
      text += line
      paths.push(item.path)
      seen[item.path] = item.hash
    }
    if (paths.length && seenFile) atomicJson(seenFile, seen)
    const selectedContext = paths.length ? text : modelContext
    return [selectedContext ? context(event, selectedContext, client) : {}, paths, choices.length - fresh.length]
  }

  if (event === 'SessionStart') {
    if (sessionPrefix) fs.rmSync(sessionPrefix + '.seen.json', { force: true })
    const expiry = Date.now() - 7 * 86400 * 1000
    for (const file of fs.readdirSync(STATE)) {
      if (!file.startsWith(KEY + '.') || !/\.(seen|stop|harness|finalizado|criticos|turno|routing-pause)\.json$/.test(file)) continue
      const full = path.join(STATE, file)
      if (fs.lstatSync(full).mtimeMs < expiry) fs.rmSync(full, { force: true })
    }
    const ready = fs.existsSync(path.join(ROOT, 'brain/INDICE.md'))
    const routing = entryRouting(event, payload, client)
    const text = PROTOCOL + (routing ? ' ' + routing + ' Brain: hook SessionStart executado. ' + VISIBILITY : '') + (ready ? '' : ' Índice ausente. Para preparar os derivados, execute ./brain/brain.sh iniciar quando houver autorização de escrita.')
    return [context(event, text, client), [], 0, !ready]
  }

  if (event === 'Stop' && ['codex', 'claude'].includes(client) && routingEnabled()) {
    const pause = routingPause(payload.last_assistant_message)
    if (pause) {
      if (routingFile && pause.kind === 'main' && pause.current === payload.model &&
        [pause.current, pause.model].every(model => /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(model)) &&
        ROUTING_EFFORTS.has(pause.effort)) {
        atomicJson(routingFile, { ...pause, before: codexTurnEffort(payload) })
      }
      return [{}, [], 0]
    }
    if (routingFile && !payload.stop_hook_active && typeof payload.last_assistant_message === 'string' &&
      payload.last_assistant_message.trim()) fs.rmSync(routingFile, { force: true })
  }
  if (payload.stop_hook_active || payload.continuationActive) return [{}, [], 0]
  if (isGemini && (payload.fullyIdle === false ||
    (payload.terminationReason && payload.terminationReason !== 'model_stop'))) return [{}, [], 0]

  let stepStarted = process.hrtime.bigint()
  const result = command([path.join(ROOT, 'brain/brain.sh'), 'conferir', '--json', '--estado'])
  timings.conferir_ms = Math.round(Number(process.hrtime.bigint() - stepStarted) / 1e6)
  let status
  try { status = JSON.parse(result.stdout) } catch {}
  if (![0, 1].includes(result.returncode) || !Array.isArray(status?.pendencias)) {
    timings.reason = 'conferir_indisponivel'
    return fallback(event, client, 'Brain: conferência indisponível. Execute ./brain/brain.sh conferir para diagnosticar.')
  }
  const steps = []
  if (status.pendencias.length) {
    timings.reason = 'pendencias_documentais'
    steps.push('há ' + status.pendencias.length + ' pendência(s) documental(is): execute ./brain/brain.sh conferir, revise ' +
      'as notas e fontes indicadas e só então registre as notas revisadas com ./brain/brain.sh registrar')
  }
  // Contratos aninhados do harness disparam hooks em repositórios temporários.
  const work = process.env.BRAIN_HARNESS ? null : status.estado
  if (!process.env.BRAIN_HARNESS && !work?.signature) {
    timings.reason = 'estado_git_indisponivel'
    return fallback(event, client, 'Brain: estado do Git indisponível no Stop. Execute ./brain/brain.sh conferir e revise as verificações pendentes.')
  }
  let harnessFailed = false
  if (work?.relevant.length) {
    if (work.infra && readStamp(ROOT, 'harness') !== work.signature && isGemini) {
      steps.push('a infraestrutura do Brain mudou: execute ./brain/brain.sh harness')
    } else if (work.infra && readStamp(ROOT, 'harness') !== work.signature) {
      stepStarted = process.hrtime.bigint()
      const harness = command([path.join(ROOT, 'brain/brain.sh'), 'harness'], 150000)
      timings.harness_ms = Math.round(Number(process.hrtime.bigint() - stepStarted) / 1e6)
      if (harness.returncode !== 0) {
        timings.reason = 'harness_indisponivel_ou_falhou'
        const failed = [...harness.stdout.matchAll(/^(.+): (FALHOU|NÃO CONCLUÍDO.*)$/gm)].map(match => match[1]).slice(0, 5)
        if (/Brain ocupado/.test(harness.stderr)) steps.push('o harness não rodou porque o Brain estava ocupado: execute ./brain/brain.sh harness')
        else {
          harnessFailed = true
          steps.push('./brain/brain.sh harness falhou' + (failed.length ? ' em: ' + failed.join('; ') : '') +
            '. Corrija dentro do escopo e execute-o novamente')
        }
      }
    }
    if (readStamp(ROOT, 'finalizado') !== work.signature) {
      steps.push('execute ./brain/brain.sh finalizar para regenerar os derivados e conferir a estrutura')
    }
  }
  // Um plano cobre caminhos previstos. Só a evidência vinculada ao diff
  // atual dispensa a cobrança, inclusive quando o caminho já foi classificado.
  const criticalFile = sessionPrefix && sessionPrefix + '.criticos.json'
  const classification = readStamp(ROOT, 'classificacao')
  const verified = work?.criticalSignature && classification?.assinatura === work.criticalSignature
  if (work?.critical.length && !verified && (!criticalFile || readState(criticalFile, null) !== work.criticalKey)) {
    timings.reason = 'classificacao_pendente'
    if (criticalFile) atomicJson(criticalFile, work.criticalKey)
    const paths = work.critical.slice(0, 5).join(', ') + (work.critical.length > 5 ? ' e outros' : '')
    steps.push('o diff atual toca caminhos sensíveis (' + paths + '): confirme a classificação e faça as verificações aplicáveis, incluindo plano aprovado e ' +
      (client === 'claude' ? '/brain-revisao com fluxo critical' : 'revisão independente em leitura') +
      ' quando for Critical; registre o diff revisado com ./brain/brain.sh classificar --verificado <fluxo> "<justificativa e verificações feitas>"')
  }
  const marker = sessionPrefix && sessionPrefix + '.stop.json'
  const attemptsFile = sessionPrefix && sessionPrefix + '.harness.json'
  if (!harnessFailed && attemptsFile) fs.rmSync(attemptsFile, { force: true })
  if (!steps.length) {
    if (marker) fs.rmSync(marker, { force: true })
    return [{}, [], 0]
  }
  if (!timings.reason) timings.reason = 'verificacao_ou_finalizacao_pendente'
  const message = 'Brain: antes de encerrar, ' + steps.join('; ') + '.'
  if (!sessionPrefix) return fallback(event, client, message)
  const signature = crypto.createHash('sha256').update(JSON.stringify([steps, status.pendencias, work?.signature])).digest('hex')
  if (readState(marker, null) === signature) return [{}, [], 0]
  atomicJson(marker, signature)
  if (harnessFailed) {
    const attempts = readState(attemptsFile, 0) + 1
    atomicJson(attemptsFile, attempts)
    // Até duas correções automáticas; depois o bloqueio é reportado ao usuário.
    if (attempts > MAX_HARNESS_BLOCKS) return fallback(event, client, message + ' Limite de tentativas automáticas atingido.')
  }
  const reason = message + ' Se esta sessão for apenas de leitura ou as alterações não forem suas, apenas relate as ' +
    'pendências. Preserve o escopo autorizado e não registre hashes sem revisão semântica.'
  return [{ decision: isGemini ? 'continue' : 'block', reason }, [], 0]
}

function acquireLock(lockPath, timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs
  const sleepBuffer = new Int32Array(new SharedArrayBuffer(4))
  while (true) {
    try {
      const fd = fs.openSync(lockPath, 'wx')
      return () => {
        try { fs.closeSync(fd) } catch {}
        try { fs.unlinkSync(lockPath) } catch {}
      }
    } catch (err) {
      if (err.code === 'EEXIST') {
        try {
          const stat = fs.statSync(lockPath)
          if (Date.now() - stat.mtimeMs > 300000) {
            try { fs.unlinkSync(lockPath) } catch {}
            continue
          }
        } catch {}
        if (Date.now() >= deadline) {
          throw new Error('Brain ocupado')
        }
        Atomics.wait(sleepBuffer, 0, 0, 50)
        continue
      }
      throw err
    }
  }
}

function assertPrivateState() {
  const state = fs.lstatSync(STATE)
  if (!state.isDirectory() || (process.getuid && (state.uid !== process.getuid() || (state.mode & 0o077)))) {
    throw new Error('Estado de hooks não é privado')
  }
}

function restrictClaudeRead() {
  try {
    const input = JSON.parse(fs.readFileSync(0, 'utf8'))
    if (input.tool_name === 'Read' && typeof input.tool_input?.file_path === 'string') {
      const resolved = path.resolve(input.cwd || ROOT, input.tool_input.file_path)
      const actual = fs.realpathSync(resolved)
      const markdown = candidate => candidate.startsWith(path.join(ROOT, 'brain') + path.sep) &&
        candidate.endsWith('.md')
      if (fs.statSync(actual).isFile() &&
        (actual === path.join(ROOT, 'AGENTS.md') || (markdown(resolved) && markdown(actual)))) return
    }
  } catch {}
  console.error('Brain: o leitor da auditoria pode abrir AGENTS.md e arquivos Markdown dentro de brain/.')
  process.exitCode = 2
}

// Revisor nativo do Claude: Bash somente para Git e conferências do Brain em leitura.
// Recusa metacaracteres de shell e opções que escrevem arquivos ou executam programas.
const REVIEW_GIT = /^git (diff|log|show|status|ls-files|rev-parse|merge-base|blame|grep)(\s|$)/
const REVIEW_BRAIN = /^(\.\/brain\/brain\.sh|sh brain\/brain\.sh) (conferir|verificar|harness)(\s|$)/
// Prefixos de opções longas cobrem as abreviações aceitas pelo Git (--outp, --ext,
// --tex...); --ex é ambíguo no Git e --exclude-standard continua permitido.
const REVIEW_UNSAFE_LONG = /^--(ou|ext|exe|tex|op|up)/
// Opções curtas podem vir agrupadas (-nO, -nOcmd): qualquer O no grupo abre programa.
const REVIEW_UNSAFE_SHORT = /^-[^-]*O|^-c/

// Reconstrói as palavras como o shell as entrega ao programa: trechos entre aspas
// encostados em outro texto formam uma única palavra. Expansões já foram recusadas.
function shellWords(text) {
  const words = []
  let word = null
  let quote = null
  for (const char of text) {
    if (quote) {
      if (char === quote) quote = null
      else word += char
    } else if (char === '"' || char === "'") {
      quote = char
      word = word ?? ''
    } else if (/\s/.test(char)) {
      if (word !== null) words.push(word)
      word = null
    } else {
      word = (word ?? '') + char
    }
  }
  if (quote) return null
  if (word !== null) words.push(word)
  return words
}

function reviewerCommandAllowed(command) {
  if (typeof command !== 'string' || command.length > 600) return false
  const text = command.trim()
  if (!text || /[;&|<>$`\\(){}\n\r]/.test(text)) return false
  const words = shellWords(text)
  if (!words) return false
  const optionsEnd = words.indexOf('--')
  const options = optionsEnd < 0 ? words : words.slice(0, optionsEnd)
  if (options.some(word => REVIEW_UNSAFE_LONG.test(word) || REVIEW_UNSAFE_SHORT.test(word))) return false
  const normalized = words.join(' ')
  if (REVIEW_GIT.test(normalized) && words[0] === 'git') return true
  if (!REVIEW_BRAIN.test(normalized)) return false
  const ref = /^[\w./^~][\w./^~-]*$/
  return words.slice(words[0] === 'sh' ? 3 : 2).every((word, index, rest) => word === '--json' ||
    (word === '--base' && ref.test(rest[index + 1] || '')) ||
    (rest[index - 1] === '--base' && ref.test(word)))
}

function restrictClaudeReviewer() {
  try {
    const input = JSON.parse(fs.readFileSync(0, 'utf8'))
    if (input.tool_name !== 'Bash') return
    if (reviewerCommandAllowed(input.tool_input?.command)) return
  } catch {}
  console.error('Brain: o revisor executa apenas git diff/log/show/status/ls-files/rev-parse/merge-base/blame/grep ' +
    'e ./brain/brain.sh conferir|verificar|harness, sem redirecionamento ou encadeamento.')
  process.exitCode = 2
}

// Aprovação de modelo de subagente no Claude (Model Routing): antes de criar ou
// retomar subagente em modelo restrito, pede a confirmação nativa ("ask"). Não
// nega, não escolhe modelo e não autoriza delegação ou ferramentas.
const RESTRICTED_SUBAGENT_MODEL = /fable|mythos/i

function subagentState(session, agentId) {
  const hash = value => crypto.createHash('sha256').update(value).digest('hex').slice(0, 20)
  return typeof session === 'string' && session && typeof agentId === 'string' && agentId
    ? path.join(STATE, KEY + '.' + hash('claude:' + session) + '.subagente.' + hash(agentId) + '.json')
    : null
}

function frontmatterModel(type) {
  if (typeof type !== 'string' || !/^[\w.-]{1,80}$/.test(type)) return ''
  for (const dir of [path.join(ROOT, '.claude/agents'), path.join(os.homedir(), '.claude/agents')]) {
    let text
    try { text = fs.readFileSync(path.join(dir, type + '.md'), 'utf8') } catch { continue }
    const head = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)
    const model = head && head[1].match(/^model:\s*['"]?([^'"\s#]+)/m)
    return model ? model[1] : 'inherit'
  }
  return ''
}

// Modelo da principal: última resposta registrada no transcript da sessão.
function sessionModel(transcript) {
  if (typeof transcript !== 'string' || !transcript) return ''
  let fd
  try {
    fd = fs.openSync(transcript, 'r')
    const size = fs.fstatSync(fd).size
    const length = Math.min(size, 4 << 20)
    const buffer = Buffer.alloc(length)
    fs.readSync(fd, buffer, 0, length, size - length)
    const lines = buffer.toString('utf8').split('\n')
    for (let i = lines.length - 1; i >= 0; i--) {
      if (!lines[i].includes('"assistant"')) continue
      try {
        const entry = JSON.parse(lines[i])
        const model = entry.type === 'assistant' && !entry.isSidechain && entry.message?.model
        if (typeof model === 'string' && /^[\w.:/@[\]-]{1,200}$/.test(model)) return model
      } catch {}
    }
  } catch {} finally { if (fd !== undefined) fs.closeSync(fd) }
  return ''
}

// Precedência documentada: FORCE > parâmetro da chamada > frontmatter (inherit
// incluído) > CLAUDE_CODE_SUBAGENT_MODEL > modelo da principal. Fork herda.
function subagentModel(input) {
  const env = process.env
  const tool = input.tool_input || {}
  if (tool.subagent_type === 'fork') return sessionModel(input.transcript_path)
  if (env.CLAUDE_CODE_SUBAGENT_MODEL_FORCE === '1' && env.CLAUDE_CODE_SUBAGENT_MODEL) return env.CLAUDE_CODE_SUBAGENT_MODEL
  if (typeof tool.model === 'string' && tool.model && tool.model !== 'inherit') return tool.model
  const declared = frontmatterModel(tool.subagent_type)
  if (declared && declared !== 'inherit') return declared
  if (!declared && env.CLAUDE_CODE_SUBAGENT_MODEL) return env.CLAUDE_CODE_SUBAGENT_MODEL
  return sessionModel(input.transcript_path)
}

function approvedByEnvironment(model) {
  const tokens = model.toLowerCase().split(/[^a-z0-9]+/)
  return String(process.env.BRAIN_MODELOS_APROVADOS || '').split(',').map(item => item.trim().toLowerCase())
    .some(item => item && tokens.includes(item))
}

function gateClaudeSubagent() {
  if (!routingEnabled()) return console.log('{}')
  let model = ''
  let action = 'criar'
  try {
    const input = JSON.parse(fs.readFileSync(0, 'utf8'))
    if (input.tool_name === 'SendMessage') {
      action = 'retomar'
      const recorded = Object.values(input.tool_input || {})
        .map(value => readState(subagentState(input.session_id, value), null)?.model)
        .find(value => typeof value === 'string')
      if (!recorded) return console.log('{}')
      model = recorded
    } else if (input.tool_name === 'Agent' || input.tool_name === 'Task') {
      model = subagentModel(input)
    } else return console.log('{}')
    if (model && (!RESTRICTED_SUBAGENT_MODEL.test(model) || approvedByEnvironment(model))) return console.log('{}')
  } catch {}
  const subject = model ? 'no modelo ' + model.replace(/[^\w.[\]-]/g, '').slice(0, 80) : 'com modelo efetivo indeterminado'
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'ask',
    permissionDecisionReason: 'Brain Model Routing: ' + action + ' subagente ' + subject +
      ' exige sua aprovação. Alternativas pré-autorizadas: Opus high ou Sonnet high. Aprovar o modelo não autoriza delegação nem ferramentas.' } }))
}

// Registra o modelo resolvido de cada subagente restrito para reconhecer a retomada.
function recordClaudeSubagent() {
  try {
    const input = JSON.parse(fs.readFileSync(0, 'utf8'))
    const response = input.tool_response || {}
    const file = subagentState(input.session_id, response.agentId)
    const model = typeof response.resolvedModel === 'string' ? response.resolvedModel : subagentModel(input)
    if (!file || !model || !RESTRICTED_SUBAGENT_MODEL.test(model)) return
    fs.mkdirSync(STATE, { recursive: true, mode: 0o700 })
    assertPrivateState()
    atomicJson(file, { model })
  } catch {} finally { console.log('{}') }
}

function main() {
  const event = process.argv[2] || ''
  if (event === 'roteamento') {
    if (process.argv.length > 4) { console.error('Uso: ./brain/brain.sh roteamento [status|ligar|desligar]'); process.exitCode = 1; return }
    routingCommand(process.argv[3])
    return
  }
  if (event === 'PreToolUse' && process.argv[3] === 'claude') {
    if (process.argv[4] === 'revisor') restrictClaudeReviewer()
    else if (process.argv[4] === 'subagente') gateClaudeSubagent()
    else restrictClaudeRead()
    return
  }
  if (event === 'PostToolUse' && process.argv[3] === 'claude' && process.argv[4] === 'subagente') {
    recordClaudeSubagent()
    return
  }
  if (event === 'metricas') {
    const { gravarAvaliacao, lerAvaliacoes, resumirAvaliacoes, formatarAvaliacoes } = require('../lib/metricas-avaliacao.cjs')
    const options = process.argv.slice(3)
    if (options.length === 1 && ['status', 'ligar', 'desligar'].includes(options[0])) {
      metricsCommand(options[0])
      return
    }
    if (options[0] === 'limpar') {
      if (options.length !== 2 || options[1] !== '--confirmar') {
        console.error('Para apagar o histórico deste checkout, use ./brain/brain.sh metricas limpar --confirmar.')
        process.exitCode = 1
        return
      }
      try { clearMetrics() } catch (error) {
        console.error('Não foi possível concluir a limpeza das métricas: ' + error.message)
        process.exitCode = 1
      }
      return
    }
    if (options.length === 1 && options[0] === '--registrar-avaliacao') {
      try {
        const input = fs.readFileSync(0, 'utf8')
        if (Buffer.byteLength(input) > 8192) throw new Error('Use um registro de avaliação de até 8 KiB.')
        let payload
        try { payload = JSON.parse(input) } catch { throw new Error('Informe JSON válido.') }
        fs.mkdirSync(STATE, { recursive: true, mode: 0o700 })
        assertPrivateState()
        if (!cicloMetricas()) throw new Error('Métricas desligadas. Use ./brain/brain.sh metricas ligar.')
        const unlock = acquireLock(METRICS_FILE + '.lock')
        try {
          if (!cicloMetricas()) throw new Error('Métricas desligadas. Use ./brain/brain.sh metricas ligar.')
          const record = gravarAvaliacao(EVALUATION_LOG, payload)
          console.log('Avaliação registrada: ' + record.tipo + ' / ' + record.cenario)
        } finally { unlock() }
      } catch (error) {
        console.error('Avaliação inválida ou indisponível. ' + error.message)
        process.exitCode = 1
      }
      return
    }
    if (options.some(option => !['--resumo', '--json'].includes(option)) || new Set(options).size !== options.length) {
      console.error('Uso: ./brain/brain.sh metricas [status|ligar|desligar|--resumo|--json], metricas limpar --confirmar ou metricas --registrar-avaliacao < registro.json')
      process.exitCode = 1
      return
    }
    let snapshot
    try {
      const unlock = lockMetrics()
      try {
        snapshot = readMetrics(lerAvaliacoes)
        if (!options.includes('--json')) {
          const { salvar } = require('../lib/relatorio-metricas.cjs')
          console.error('Relatório visual atualizado: ' + salvar(ROOT, snapshot))
        }
      } finally { unlock() }
    } catch (error) {
      console.error('Não foi possível consultar as métricas: ' + error.message)
      process.exitCode = 1
      return
    }
    const { records, evaluation, invalid, ligadas } = snapshot
    const evaluationSummary = resumirAvaliacoes(evaluation.registros)
    const turnos = require('../lib/metricas-turnos.cjs').resumirTurnos(records)
    if (!options.includes('--json') || options.includes('--resumo')) {
      const groups = {}
      for (const record of records) {
        const key = `${record.event || 'desconhecido'}/${record.client || 'cliente-desconhecido'}`
        if (!groups[key]) groups[key] = []
        groups[key].push(record)
      }
      const summary = {}
      for (const [key, group] of Object.entries(groups)) {
        const measures = {}
        for (const field of ['duration_ms', 'lock_wait_ms', 'conferir_ms', 'harness_ms']) {
          const values = group.map(item => item[field]).filter(value => Number.isFinite(value) && value >= 0).sort((a, b) => a - b)
          if (values.length) measures[field] = { n: values.length, p50: values[Math.ceil(values.length * 0.5) - 1], p95: values[Math.ceil(values.length * 0.95) - 1], max: values[values.length - 1] }
        }
        const reasons = {}
        for (const item of group) {
          if (item.reason) reasons[item.reason] = (reasons[item.reason] || 0) + 1
        }
        summary[key] = { n: group.length, measures, continuations: group.filter(item => item.continued).length, failures_or_fallbacks: group.filter(item => item.failure_or_manual_fallback).length, reasons }
      }
      const timestamps = records.map(item => item.timestamp).filter(Number.isFinite)
      const window = timestamps.length ? { first: Math.min(...timestamps), last: Math.max(...timestamps) } : null
      if (options.includes('--json')) {
        console.log(JSON.stringify({ file: METRIC_LOG, retained_events: records.length, invalid_lines: invalid, window, events: summary, ligadas, turnos, avaliacoes: { invalidos: evaluation.invalidos, grupos: evaluationSummary } }, null, 2))
        return
      }
      console.log('Métricas do Brain\n')
      console.log('Coleta automática: ' + (ligadas ? 'ligada' : 'desligada'))
      if (turnos.concluidos) {
        console.log('Turnos do Codex concluídos: ' + turnos.concluidos + ' (' + turnos.com_consumo + ' com consumo informado)')
        if (turnos.uso) console.log('Tokens dos turnos medidos — entrada: ' + turnos.uso.input_tokens +
          ', em cache: ' + turnos.uso.cached_input_tokens + ', saída: ' + turnos.uso.output_tokens)
      }
      console.log(`Eventos registrados: ${records.length}`)
      if (window) {
        const formatDate = timestamp => new Date(timestamp * 1000).toLocaleString('pt-BR', { timeZoneName: 'short' })
        console.log(`Período dos registros: ${formatDate(window.first)} até ${formatDate(window.last)}`)
      }
      if (invalid) console.log(`Registros inválidos ignorados: ${invalid}`)
      if (!records.length) console.log('\nAinda não há eventos registrados neste arquivo.')
      if (records.length) {
        const sumField = field => records.reduce((total, item) => total + (Number.isFinite(item[field]) && item[field] >= 0 ? item[field] : 0), 0)
        const charsCount = records.filter(item => Number.isFinite(item.chars) && item.chars >= 0).length
        const tokensCount = records.filter(item => Number.isFinite(item.tokens_estimated_chars_div_4) && item.tokens_estimated_chars_div_4 >= 0).length
        const suggestionRecords = records.filter(item => Array.isArray(item.suggested_paths))
        const repeatCount = records.filter(item => Number.isFinite(item.repeated_suggestions_avoided) && item.repeated_suggestions_avoided >= 0).length
        const paths = new Map()
        for (const item of suggestionRecords) {
          for (const suggestedPath of item.suggested_paths) {
            if (typeof suggestedPath === 'string') paths.set(suggestedPath, (paths.get(suggestedPath) || 0) + 1)
          }
        }
        console.log('\nContexto e sugestões')
        if (charsCount) console.log(`  Caracteres de contexto enviados pelos hooks: ${sumField('chars')} (${charsCount} eventos com dados)`)
        if (tokensCount) console.log(`  Tokens aproximados do contexto: ${sumField('tokens_estimated_chars_div_4')} (${tokensCount} eventos com dados; estimativa de 1 token a cada 4 caracteres)`)
        if (suggestionRecords.length) {
          const suggestionCount = [...paths.values()].reduce((total, count) => total + count, 0)
          console.log(`  Sugestões de notas: ${suggestionCount} (${paths.size} caminhos diferentes, ${suggestionRecords.length} eventos com dados)`)
          for (const [suggestedPath, count] of paths) console.log(`    ${count} × ${suggestedPath.replace(/[\p{Cc}]/gu, ' ')}`)
        }
        if (repeatCount) console.log(`  Sugestões repetidas evitadas: ${sumField('repeated_suggestions_avoided')} (${repeatCount} eventos com dados)`)
        console.log('  Uma sugestão indica uma nota candidata; não confirma que ela foi lida.')
      }
      const labels = { SessionStart: 'Início de sessão', UserPromptSubmit: 'Envio de pedido', PreInvocation: 'Envio de pedido', Stop: 'Encerramento' }
      const measures = { duration_ms: 'Tempo total', lock_wait_ms: 'Espera pelo acesso ao Brain', conferir_ms: 'Conferência', harness_ms: 'Verificações do harness' }
      const reasons = { conferir_indisponivel: 'conferência indisponível', pendencias_documentais: 'pendências documentais', estado_git_indisponivel: 'estado do Git indisponível', harness_indisponivel_ou_falhou: 'harness indisponível ou com falha', classificacao_pendente: 'classificação pendente', verificacao_ou_finalizacao_pendente: 'verificação ou finalização pendente', excecao_no_hook: 'erro no hook' }
      const formatDuration = value => value >= 1000 ? `${(value / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} s` : `${value} ms`
      for (const [key, group] of Object.entries(summary)) {
        const [event, client] = key.split('/')
        console.log(`\n${labels[event] || event} — ${client === 'cliente-desconhecido' ? 'cliente não registrado' : client}`)
        console.log(`  Ocorrências: ${group.n}`)
        for (const [field, values] of Object.entries(group.measures)) {
          console.log(`  ${measures[field]}: mediana ${formatDuration(values.p50)}, 95% até ${formatDuration(values.p95)}, máximo ${formatDuration(values.max)} (${values.n} ${values.n === 1 ? 'medição' : 'medições'})`)
        }
        if (group.continuations) console.log(`  Solicitações de continuação: ${group.continuations}`)
        if (group.failures_or_fallbacks) console.log(`  Falhas ou necessidade de ação manual: ${group.failures_or_fallbacks}`)
        for (const [reason, count] of Object.entries(group.reasons)) console.log(`  Motivo — ${reasons[reason] || reason}: ${count}`)
      }
      if (records.length) console.log('\nMediana é o valor central. “95% até” indica o tempo em que 95% das medições terminaram.')
      if (records.length) console.log('A estimativa de tokens cobre o texto produzido pelos hooks, não o consumo total ou o custo da sessão.')
      if (evaluation.registros.length || evaluation.invalidos) console.log(formatarAvaliacoes(evaluation, evaluationSummary))
      console.log('Os dados cobrem somente os arquivos locais atuais. Eventos antigos podem não informar o cliente ou os tempos por etapa.')
      console.log('Para obter os dados completos em JSON: ./brain/brain.sh metricas --json')
      return
    }
    console.log(JSON.stringify({
      file: METRIC_LOG,
      retained_events: records.length,
      chars: records.reduce((acc, cur) => acc + (cur.chars || 0), 0),
      failures_or_fallbacks: records.reduce((acc, cur) => acc + (cur.failure_or_manual_fallback ? 1 : 0), 0),
      events: records,
      ligadas,
      turnos,
      avaliacoes: evaluation
    }))
    return
  }

  if (!EVENTS.has(event)) {
    console.log('{}')
    return
  }

  const clientArg = process.argv[3]
  // Devin importa settings do Claude por padrão; seu manifesto próprio trata o evento.
  if (clientArg === 'claude' && process.env.DEVIN_PROJECT_DIR) {
    console.log('{}')
    return
  }
  const started = process.hrtime.bigint()
  let output = {}
  let client = clientArg || 'codex'
  try {
    let raw = ''
    try {
      raw = fs.readFileSync(0, 'utf8')
    } catch {}
    let payload = {}
    if (raw.trim()) {
      payload = JSON.parse(raw)
    }
    if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
      throw new Error('Objeto esperado')
    }

    client = clientArg || (event === 'PreInvocation' || payload.conversationId ? 'gemini' : 'codex')
    fs.mkdirSync(STATE, { recursive: true, mode: 0o700 })
    assertPrivateState()

    const lockFile = path.join(STATE, `${KEY}.lock`)
    const lockStarted = process.hrtime.bigint()
    const release = acquireLock(lockFile, 5000)
    const ciclo = cicloMetricas()
    const timings = { client, lock_wait_ms: Math.round(Number(process.hrtime.bigint() - lockStarted) / 1e6) }
    try {
      let result
      try {
        result = handle(event, payload, client, timings)
      } catch {
        timings.reason = 'excecao_no_hook'
        const modelContext = ['SessionStart', 'UserPromptSubmit'].includes(event)
          ? entryRouting(event, payload, client)
          : ''
        result = fallback(event, client, 'Brain: falha na consulta. Confira o índice e use o ciclo manual.')
        if (modelContext) result[0].hookSpecificOutput = context(event, modelContext, client).hookSpecificOutput
      }
      const [response, selected, avoided, failed] = result
      output = response
      if (ciclo) {
        try {
          const desbloquearMetricas = acquireLock(METRICS_FILE + '.lock')
          try {
            if (cicloMetricas() === ciclo) {
              if (client === 'codex' && ['UserPromptSubmit', 'Stop'].includes(event)) {
                try {
                  const { observarTurno } = require('../lib/metricas-turnos.cjs')
                  const turno = observarTurno(STATE, KEY, ciclo, event, payload, selected, output.decision === 'block', atomicJson)
                  if (turno) timings.turno = turno
                } catch {}
              }
              metric(event, output, started, selected, avoided, failed, timings)
            }
          } finally { desbloquearMetricas() }
        } catch {}
      }
    } finally {
      release()
    }
  } catch (err) {
    output = fallback(event, client, 'Brain: hook indisponível ou entrada inválida. Consulte o índice e use o ciclo manual.')[0]
  }

  console.log(JSON.stringify(output))
}

if (require.main === module) {
  main()
}

module.exports = { handle, suggestions, tokens, normalize, EVENTS, reviewerCommandAllowed }
