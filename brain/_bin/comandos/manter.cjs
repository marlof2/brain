// O QUE É: coordenador da manutenção documental do Brain.
// O QUE FAZ: compara hashes de notas e fontes, identifica alterações relevantes
// no snapshot do Git e registra vínculos revisados pelo agente. Também aciona
// a geração do inventário, índice e pendências e roda a verificação estrutural.
// QUEM USA: `brain.sh` nas ações preparar, iniciar, sincronizar, finalizar,
// registrar e conferir. O adaptador aciona a manutenção pelo mesmo wrapper.
// COMO USAR: `./brain/brain.sh <ação>`. O wrapper fornece o lock e o estado do
// Git pelo stdin. `conferir` somente relata deriva. `finalizar` retorna 2 se
// a estrutura estiver válida e houver pendências, ou 1 se houver falha.

const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const { spawnSync } = require('node:child_process')
const { parseArgs } = require('node:util')
const { VAULT_DIR, changedPaths, loadNotes, parseFrontmatter, workState, writeIfChanged, writeStamp } = require('../lib/lib-brain.cjs')
const ROOT = path.resolve(VAULT_DIR, '..')
const DIR = path.join(VAULT_DIR, 'Projeto', 'Registros')
const REGISTRY = path.join(DIR, 'vinculos.json')
const action = process.argv[2]
const WATCH_CONFIG = path.join(VAULT_DIR, 'Projeto', 'fontes-monitoradas.json')

function watchedPaths() {
  if (!fs.existsSync(WATCH_CONFIG)) return () => false
  const { incluir, excluir } = JSON.parse(fs.readFileSync(WATCH_CONFIG, 'utf8'))
  if (typeof incluir !== 'string' || !incluir || typeof excluir !== 'string' || !excluir) {
    throw new Error('Configuração de fontes monitoradas inválida')
  }
  const include = new RegExp(incluir)
  const exclude = new RegExp(excluir, 'i')
  return file => include.test(file) && !exclude.test(file)
}

function relative(file) {
  if (!file || path.isAbsolute(file) || file.includes('\\') || file.split('/').includes('..') ||
    /(^|\/)\.env(?:\.|$)|\.(pem|key)$/i.test(file)) throw new Error(`Caminho não permitido: ${file}`)
  const full = path.resolve(ROOT, file)
  // Não seguir links que escapam do repositório nem ler credenciais.
  if (fs.existsSync(full) && !fs.realpathSync(full).startsWith(ROOT + path.sep)) throw new Error('Link fora do projeto')
  return full
}
// Vínculo por trecho: `caminho#padrão` cobre só as linhas que casam com o padrão
// (expressão regular), para que uma fonte compartilhada, como o arquivo de rotas,
// não deixe pendentes todas as notas a cada mudança localizada.
function source(entry) {
  const index = entry.indexOf('#')
  if (index < 0) return { file: entry, pattern: null }
  const pattern = entry.slice(index + 1)
  try {
    return { file: entry.slice(0, index), pattern: new RegExp(pattern) }
  } catch {
    throw new Error(`Padrão inválido em arquivos: ${entry}`)
  }
}
const hash = (entry) => {
  const { file, pattern } = source(entry)
  const full = relative(file)
  if (!fs.existsSync(full)) return null
  const content = fs.readFileSync(full)
  if (!pattern) return crypto.createHash('sha256').update(content).digest('hex')
  return crypto.createHash('sha256').update(pattern.source + '\0' + fragment(content, pattern).join('\n')).digest('hex')
}
// Linhas do trecho. Encadeamentos em várias linhas (`->middleware(...)`) pertencem
// à instrução anterior, e cada linha leva os cabeçalhos dos grupos abertos que a
// envolvem (prefixo, middleware, ability, throttle): mudar o grupo muda o trecho.
function fragment(content, pattern) {
  const statements = []
  for (const line of content.toString('utf8').split(/\r?\n/)) {
    if (/^\s*->/.test(line) && statements.length) statements[statements.length - 1] += ' ' + line.trim()
    else statements.push(line)
  }
  const groups = []
  const lines = []
  for (const statement of statements) {
    if (pattern.test(statement)) lines.push(groups.map(group => group.trim()).join(' > ') + ' | ' + statement.trim())
    if (/->group\(\s*function|Route::group\(/.test(statement)) groups.push(statement)
    else if (/^\s*\}\s*\)\s*;/.test(statement) && groups.length) groups.pop()
  }
  return lines
}
function run(script) {
  const result = spawnSync(process.execPath, [path.join(__dirname, '..', script)], { stdio: 'inherit' })
  if (result.error || result.status !== 0) throw new Error(`Falha em ${script}`)
}
function includeBase(changed, base) {
  const commit = spawnSync('git', ['rev-parse', '--verify', '--end-of-options', base + '^{commit}'],
    { cwd: ROOT, encoding: 'utf8', timeout: 5000 })
  if (commit.status !== 0) throw new Error('Base inválida ou Git indisponível')
  const diff = spawnSync('git', ['diff', '--name-only', '-z', '--no-renames', commit.stdout.trim() + '...HEAD', '--'],
    { cwd: ROOT, encoding: 'utf8', timeout: 5000 })
  if (diff.status !== 0) throw new Error('Diff com a base indisponível. Confira o histórico do checkout.')
  for (const file of diff.stdout.split('\0').filter(Boolean)) changed.add(file)
}
function register(changed, registry) {
  const notes = process.argv.slice(3)
  if (!notes.length) throw new Error('Informe uma ou mais notas autorais de brain/Projeto/*.md')
  // Validar todas antes de persistir: um lote inválido não é registrado parcialmente.
  const records = {}
  for (const note of notes) {
    if (!/^brain\/Projeto\/.+\.md$/.test(note || '')) throw new Error('Informe uma nota autoral de brain/Projeto/*.md')
    const full = relative(note)
    const data = parseFrontmatter(fs.readFileSync(full, 'utf8')).data
    if (data.tipo === 'registro-gerado' || (note.startsWith('brain/Projeto/Registros/') && data.tipo !== 'registro-autoral')) {
      throw new Error('Somente registro-autoral pode ser vinculado em Registros; arquivos gerados são proibidos.')
    }
    const sources = data.arquivos
    if (!Array.isArray(sources) || !sources.length) throw new Error('A nota deve declarar arquivos: no frontmatter')
    const fingerprints = {}
    for (const entry of sources) {
      const { file } = source(entry)
      relative(file)
      if (!fs.existsSync(path.resolve(ROOT, file)) && !changed.has(file)) throw new Error(`Fonte inexistente e sem remoção no Git: ${file}`)
      fingerprints[entry] = hash(entry)
      const { pattern } = source(entry)
      if (pattern && fs.existsSync(path.resolve(ROOT, file)) && !fragment(fs.readFileSync(path.resolve(ROOT, file)), pattern).length) {
        console.log(`Aviso: o padrão de ${entry} não casa com nenhuma linha; confira se é intencional.`)
      }
    }
    records[note] = { nota: hash(note), arquivos: fingerprints }
  }
  Object.assign(registry.notas, records)
  registry.notas = Object.fromEntries(Object.entries(registry.notas).sort(([a], [b]) => a.localeCompare(b)))
  writeIfChanged(REGISTRY, JSON.stringify(registry, null, 2) + '\n')
  for (const note of notes) console.log(`Vínculo registrado: ${note}. O registro não é aprovação nem teste.`)
}
function pending(changed, registry) {
  const warnings = new Set(); const covered = new Set()
  const watch = watchedPaths()
  for (const [note, record] of Object.entries(registry.notas)) {
    if (hash(note) !== record.nota) {
      warnings.add(`${note}: nota alterada ou removida desde o registro; revisar e registrar novamente.`)
      continue
    }
    for (const [entry, fingerprint] of Object.entries(record.arquivos)) {
      // Só o vínculo ao arquivo inteiro cobre a alteração; o trecho não vê linhas novas.
      if (hash(entry) === fingerprint) { if (!source(entry).pattern) covered.add(entry) }
      else warnings.add(`${note}: fonte ${entry} mudou desde o registro; revisar a documentação.`)
    }
  }
  for (const file of changed) {
    if (watch(file) && !covered.has(file)) warnings.add(`${file}: alteração sem vínculo documental atualizado.`)
  }
  return [...warnings].sort()
}

function sealFinalization(snapshot) {
  const signature = fs.readFileSync(process.argv[3], 'utf8')
  if (workState(ROOT, snapshot).signature !== signature) {
    throw new Error('Conferência passou, mas o trabalho mudou durante a finalização. Execute finalizar novamente.')
  }
  const stampError = 'Conferência passou, mas o carimbo de finalização não pôde ser gravado.'
  let stamped
  try {
    stamped = writeStamp(ROOT, 'finalizado', signature)
  } catch (error) {
    throw new Error(stampError + ' ' + error.message, { cause: error })
  }
  if (!stamped) throw new Error(stampError)
}

try {
  const snapshot = fs.readFileSync(0)
  if (action === 'confirmar-finalizacao') {
    sealFinalization(snapshot)
    process.exit(0)
  }
  if (!['preparar', 'iniciar', 'sincronizar', 'finalizar', 'registrar', 'conferir'].includes(action)) throw new Error('Ação inválida')
  const changed = changedPaths(snapshot)
  const before = action === 'finalizar' ? workState(ROOT, snapshot) : null
  if (action === 'preparar') {
    const { values } = parseArgs({ args: process.argv.slice(3), options: {
      name: { type: 'string' }, 'versao-nucleo': { type: 'string' }
    } })
    const { prepararProjeto } = require('../lib/preparar-projeto.cjs')
    prepararProjeto(VAULT_DIR, values.name, values['versao-nucleo'])
  }
  if (action !== 'conferir') fs.mkdirSync(DIR, { recursive: true })
  const hasRegistry = fs.existsSync(REGISTRY)
  const registry = hasRegistry ? JSON.parse(fs.readFileSync(REGISTRY, 'utf8')) : { versao: 1, notas: {} }
  if (registry.versao !== 1 || !registry.notas || Array.isArray(registry.notas)) throw new Error('Registro de vínculos inválido')
  if (action === 'preparar' && !hasRegistry) {
    fs.writeFileSync(REGISTRY, JSON.stringify(registry, null, 2) + '\n', { encoding: 'utf8', flag: 'wx' })
  }
  if (action === 'conferir') {
    const { values } = parseArgs({ args: process.argv.slice(3), options: {
      json: { type: 'boolean' }, base: { type: 'string' }, estado: { type: 'boolean' }
    } })
    if (values.estado && !values.json) throw new Error('--estado exige --json.')
    if (values.base !== undefined) includeBase(changed, values.base)
    const issues = pending(changed, registry)
    const registered = Object.keys(registry.notas).length
    if (values.json) {
      const status = { registradas: registered, pendencias: issues }
      if (values.estado) status.estado = workState(ROOT, snapshot)
      console.log(JSON.stringify(status))
    } else {
      console.log(`${registered} nota(s) registrada(s); ${issues.length} pendência(s) por hash.`)
      for (const issue of issues) console.log(`- ${issue}`)
    }
    process.exit(issues.length ? 1 : 0)
  }
  if (action === 'registrar') register(changed, registry)
  run('geradores/inventariar.cjs')
  const issues = pending(changed, registry)
  const notes = loadNotes()
  const unvalidated = notes.filter((n) => n.status === 'a-validar').map((n) => n.relative)
  const body = `---\ntitle: "Pendências de Autoalimentação"\ntipo: registro-gerado\nstatus: ativo\nquando: "Ao retomar ou encerrar trabalho, localizar registros documentais pendentes."\ntags:\n  - pendencias-documentais\natualizado: ${new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bahia' }).format(new Date())}\n---\n\n# Pendências de autoalimentação\n\n` +
    '> Arquivo gerado por manter.cjs. Não editar à mão. Vínculos usam hashes de conteúdo, não a data da nota.\n\n' +
    '## Código e notas vinculadas\n\n' + (issues.length ? issues.map((x) => `- ${x}`).join('\n') : 'Nenhuma pendência detectada no escopo monitorado.') +
    '\n\n## Conteúdo ainda não validado como requisito\n\n' +
    (unvalidated.length ? unvalidated.map((x) => `- ${x}`).join('\n') : 'Nenhum conteúdo pendente de validação.') +
    '\n\nA ausência de pendências não prova correção semântica, revisão ou testes. Fontes sem vínculo e mudanças fora do escopo monitorado precisam de inspeção dos agentes.\n\n' +
    '[Política de autoalimentação](../Especificações/Autoalimentacao.md) · [Guia SDD](../Especificações/Guia.md)\n'
  writeIfChanged(path.join(DIR, 'Pendencias.md'), body)
  run('geradores/indexar.cjs')
  run('comandos/verificar.cjs')
  console.log(`${issues.length} pendência(s) documental(is). Consulte brain/Projeto/Registros/Pendencias.md.`)
  if (action === 'finalizar' && issues.length) process.exitCode = 2
  // O wrapper recaptura o Git sob o lock e confirma a assinatura antes do carimbo.
  else if (action === 'finalizar') fs.writeFileSync(3, before.signature)
} catch (error) {
  console.error(`Autoalimentação: ${error.message}`)
  process.exitCode = 1
}
