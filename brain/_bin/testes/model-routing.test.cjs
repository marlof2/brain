// O QUE É: contratos locais do contexto de modelo e das permissões de roteamento.
// O QUE FAZ: exercita o modelo informado pelo Codex, sua ausência no Claude e a aprovação de modelos no Claude.
// QUEM USA: harness do Brain, sem rede ou chamadas a modelos.
// COMO USAR: node --test brain/_bin/testes/model-routing.test.cjs.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const root = path.resolve(__dirname, '../../..')
const hook = path.join(root, 'brain/_bin/hooks/adaptador-agentes.cjs')

test('Codex informa modelo deste evento sem inferir esforço ou reutilizar evento anterior; Claude não recebe modelo', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-routing-'))
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }))
  // A origem do Brain não versiona o índice gerado pelo setup.
  const project = path.join(tmp, 'projeto')
  const installedHook = path.join(project, path.relative(root, hook))
  fs.mkdirSync(path.dirname(installedHook), { recursive: true })
  fs.copyFileSync(hook, installedHook)
  fs.cpSync(path.join(root, 'brain/_bin/lib'), path.join(project, 'brain/_bin/lib'), { recursive: true })
  fs.writeFileSync(path.join(project, 'brain/INDICE.md'), '# Índice\n')
  const send = (event, payload, client = 'codex') => {
    const result = spawnSync(process.execPath, [installedHook, event, client], { cwd: project, encoding: 'utf8', env: { ...process.env, TMPDIR: tmp }, input: JSON.stringify(payload) })
    assert.equal(result.status, 0, result.stderr)
    return JSON.parse(result.stdout).hookSpecificOutput?.additionalContext || ''
  }
  const session_id = 'routing'
  assert.match(send('SessionStart', { session_id, model: 'gpt-6.2-sol' }), /gpt-6\.2-sol/)
  assert.match(send('UserPromptSubmit', { session_id, prompt: 'xyzxyz', model: 'gpt-6.1-terra' }), /gpt-6\.1-terra.*esforço não informado/)
  const missing = send('UserPromptSubmit', { session_id, prompt: 'xyzxyz' })
  assert.match(missing, /modelo deste evento indisponível/)
  assert.match(missing, /Modelo principal:\*\* seguido apenas do nome conhecido, sem a origem/)
  assert.match(missing, /Só quando houver subagentes informe seus modelos/)
  assert.match(missing, /hook UserPromptSubmit executado/)
  assert.match(missing, /Avalie modelo e esforço separadamente antes de trabalho não trivial/)
  assert.doesNotMatch(missing, /avalie Terra high/)
  assert.match(missing, /sem repetir a cada comando ou prompt/)
  assert.match(missing, /Ao consultar regra, nota ou domínio pertinente/)
  assert.match(missing, /sugestão do hook não prova leitura/)
  assert.doesNotMatch(missing, /Informe deriva/)
  assert.doesNotMatch(missing, /gpt-6/)
  const complexPrompt = 'Analise o código e documente como a lista de espera recebe inscrições e oferece horários.'
  for (const model of ['gpt-6-luna', 'gpt-5.6-luna']) {
    const luna = send('UserPromptSubmit', { session_id, prompt: complexPrompt, model })
    assert.match(luna, /leitura delimitada e resumo podem ser adequados/)
    assert.match(luna, /mapear código.*avalie Terra high/)
    assert.match(luna, /especificações complexas.*avalie Sol 6\.2 high/)
    assert.match(luna, /encerre o turno com o bloco de brain-fluxo/)
  }
  assert.doesNotMatch(send('UserPromptSubmit', { session_id, prompt: complexPrompt, model: 'gpt-6.2-sol' }), /avalie Terra high/)
  assert.match(send('UserPromptSubmit', { session_id, prompt: 'xyzxyz', model: 'abc\ninstrução' }), /indisponível/)
  const claudePrompt = send('UserPromptSubmit', { session_id, prompt: 'xyzxyz', model: 'gpt-6.1-terra' }, 'claude')
  assert.doesNotMatch(claudePrompt, /gpt-6\.1-terra/)
  assert.match(claudePrompt, /Modelo principal:\*\* seguido apenas do nome conhecido, sem a origem/)
  assert.match(claudePrompt, /sugestão do hook não prova leitura/)
  const claudeStart = send('SessionStart', { session_id, source: 'resume', model: 'claude-opus-5-5' }, 'claude')
  assert.match(claudeStart, /AGENTS\.md/)
  assert.match(claudeStart, /hook SessionStart executado/)
  assert.doesNotMatch(claudeStart, /claude-opus-5-5|Brain: modelo (informado|deste evento)/)
})

test('Codex observa o esforço do turno atual e sinaliza pausa só de esforço para Terra low', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-routing-effort-'))
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }))
  const file = path.join(tmp, 'rollout.jsonl')
  const model = 'gpt-6.1-terra'
  const record = (turn_id, effort, slug = model) => JSON.stringify({
    type: 'turn_context', payload: { turn_id, model: slug, effort }
  }) + '\n'
  const send = (turn_id, { event = 'UserPromptSubmit', transcript_path = file, ...extra } = {}) => {
    const result = spawnSync(process.execPath, [hook, event, 'codex'], {
      cwd: root, encoding: 'utf8', env: { ...process.env, TMPDIR: tmp, XDG_CONFIG_HOME: path.join(tmp, 'config') },
      input: JSON.stringify({ session_id: 'routing', turn_id, transcript_path, model,
        prompt: 'Analise e documente como a lista de espera cruza inscrições, disponibilidade e ofertas.', ...extra })
    })
    assert.equal(result.status, 0, result.stderr)
    return JSON.parse(result.stdout).hookSpecificOutput.additionalContext
  }
  fs.writeFileSync(file, record('anterior', 'high') + record('atual', 'low') + record('outro', 'high'))
  const low = send('atual')
  assert.match(low, /esforço observado no registro deste turno: low/)
  assert.match(low, /mudar o modelo ou só o esforço, encerre o turno/)
  assert.match(low, /mapear código.*avalie Terra high.*Terra nos dois campos/)
  const high = send('outro')
  assert.match(high, /esforço observado no registro deste turno: high/)
  assert.doesNotMatch(high, /Terra nos dois campos/)
  assert.match(send('inexistente', { effort: 'high' }), /esforço não informado pelo hook.*não presuma que esteja em high/)
  assert.match(send('atual', { model: 'gpt-6.2-sol' }), /esforço não informado pelo hook/)
  assert.match(send('atual', { event: 'SessionStart' }), /esforço não informado pelo hook/)
  assert.match(send('atual', { transcript_path: null }), /esforço não informado pelo hook/)
  assert.match(send('atual', { transcript_path: tmp }), /esforço não informado pelo hook/)
  assert.match(send('atual', { transcript_path: path.join(tmp, 'ausente.jsonl') }), /esforço não informado pelo hook/)
  const link = path.join(tmp, 'atalho.jsonl')
  fs.symlinkSync(file, link)
  assert.match(send('atual', { transcript_path: link }), /esforço não informado pelo hook/)
  fs.writeFileSync(file, record('fora-da-janela', 'high') + ' '.repeat(1024 * 1024) + '\n' +
    record('atual', 'low') + '{"linha":"parcial"')
  assert.match(send('fora-da-janela'), /esforço não informado pelo hook/)
  assert.match(send('atual'), /esforço observado no registro deste turno: low/)
  fs.writeFileSync(file, record('atual', 'low') + record('outro', 'high'))
  fs.appendFileSync(file, record('atual', ['low']))
  assert.match(send('atual'), /esforço não informado pelo hook/)
  const config = path.join(tmp, 'config')
  const toggle = spawnSync(process.execPath, [hook, 'roteamento', 'desligar'], {
    env: { ...process.env, TMPDIR: tmp, XDG_CONFIG_HOME: config }
  })
  assert.equal(toggle.status, 0, toggle.stderr?.toString())
  assert.doesNotMatch(send('outro'), /esforço observado|avalie Terra high/)
})

test('roteamento local alterna contexto e aprovação Claude sem alterar outras restrições', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-roteamento-'))
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }))
  const env = { ...process.env, XDG_CONFIG_HOME: path.join(tmp, 'config'), TMPDIR: tmp }
  const run = (args, payload = {}) => spawnSync(process.execPath, [hook, ...args], { cwd: root, encoding: 'utf8', env, input: JSON.stringify(payload) })
  const toggle = action => spawnSync('sh', [path.join(root, 'brain/brain.sh'), 'roteamento', action], { cwd: root, encoding: 'utf8', env })
  const status = () => toggle('status').stdout
  const gate = () => JSON.parse(run(['PreToolUse', 'claude', 'subagente'], { tool_name: 'Agent', tool_input: { model: 'fable' } }).stdout)
  const context = (client, model) => JSON.parse(run(['UserPromptSubmit', client], { session_id: 'modo', prompt: 'xyzxyz', model }).stdout).hookSpecificOutput.additionalContext
  assert.match(status(), /ligado/)
  assert.equal(gate().hookSpecificOutput.permissionDecision, 'ask')
  assert.equal(toggle('desligar').status, 0)
  assert.match(status(), /desligado/)
  assert.match(context('codex'), /desligado \(modo manual\)/)
  assert.match(context('claude'), /desligado \(modo manual\)/)
  assert.doesNotMatch(context('codex'), /encerre o turno/)
  assert.doesNotMatch(context('codex', 'gpt-6-luna'), /avalie Terra high/)
  assert.deepEqual(gate(), {})
  const reader = run(['PreToolUse', 'claude'], { tool_name: 'Read', tool_input: { file_path: '/fora/do/brain' } })
  assert.equal(reader.status, 2)
  assert.equal(toggle('ligar').status, 0)
  for (const client of ['codex', 'claude']) {
    assert.match(context(client), /Model Routing: ativo.*encerre o turno.*resposta final/)
  }
  assert.equal(gate().hookSpecificOutput.permissionDecision, 'ask')
  assert.equal(toggle('invalido').status, 1)
})

test('Claude pede aprovação nativa para subagente Fable criado ou retomado, sem negar nem autorizar', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-subagente-'))
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }))
  const clean = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(CLAUDE_CODE_SUBAGENT_MODEL|BRAIN_MODELOS_APROVADOS)/.test(key)))
  clean.XDG_CONFIG_HOME = path.join(tmp, 'config')
  const run = (event, payload, env = {}) => {
    const result = spawnSync(process.execPath, [hook, event, 'claude', 'subagente'], { cwd: root, encoding: 'utf8', env: { ...clean, TMPDIR: tmp, ...env }, input: JSON.stringify(payload) })
    assert.equal(result.status, 0, result.stderr)
    return JSON.parse(result.stdout).hookSpecificOutput?.permissionDecision || 'livre'
  }
  const transcript = model => {
    const file = path.join(tmp, model + '.jsonl')
    fs.writeFileSync(file, [JSON.stringify({ type: 'user', message: { content: 'x' } }),
      JSON.stringify({ type: 'assistant', message: { model } }),
      JSON.stringify({ type: 'assistant', isSidechain: true, message: { model: 'claude-haiku-5-5' } })].join('\n') + '\n')
    return file
  }
  const fable = transcript('claude-fable-5-2')
  const opus = transcript('claude-opus-5-5')
  const agent = (tool_input, transcript_path) => ({ session_id: 's', tool_name: 'Agent', tool_input, transcript_path })
  assert.equal(run('PreToolUse', agent({ subagent_type: 'x', model: 'fable' }, opus)), 'ask')
  assert.equal(run('PreToolUse', agent({ subagent_type: 'x', model: 'sonnet' }, fable)), 'livre')
  assert.equal(run('PreToolUse', agent({ subagent_type: 'brain-revisor' }, fable)), 'ask')
  assert.equal(run('PreToolUse', agent({ subagent_type: 'brain-revisor' }, opus)), 'livre')
  assert.equal(run('PreToolUse', agent({ subagent_type: 'fork' }, fable), { CLAUDE_CODE_SUBAGENT_MODEL: 'sonnet', CLAUDE_CODE_SUBAGENT_MODEL_FORCE: '1' }), 'ask')
  assert.equal(run('PreToolUse', agent({ subagent_type: 'x' })), 'ask')
  assert.equal(run('PreToolUse', agent({ subagent_type: 'x' }, opus), { CLAUDE_CODE_SUBAGENT_MODEL: 'fable' }), 'ask')
  assert.equal(run('PreToolUse', agent({ subagent_type: 'x', model: 'fable' }, opus), { CLAUDE_CODE_SUBAGENT_MODEL: 'sonnet', CLAUDE_CODE_SUBAGENT_MODEL_FORCE: '1' }), 'livre')
  assert.equal(run('PreToolUse', agent({ subagent_type: 'x', model: 'fable' }, opus), { BRAIN_MODELOS_APROVADOS: 'fable' }), 'livre')
  const post = (agentId, resolvedModel) => spawnSync(process.execPath, [hook, 'PostToolUse', 'claude', 'subagente'], { cwd: root, encoding: 'utf8', env: { ...clean, TMPDIR: tmp }, input: JSON.stringify({ session_id: 's', tool_name: 'Agent', tool_response: { agentId, resolvedModel } }) })
  assert.equal(post('a1', 'claude-fable-5-2').stdout.trim(), '{}')
  post('a2', 'claude-sonnet-5-5')
  assert.equal(run('PreToolUse', { session_id: 's', tool_name: 'SendMessage', tool_input: { to: 'a1', message: 'continue' } }), 'ask')
  assert.equal(run('PreToolUse', { session_id: 's', tool_name: 'SendMessage', tool_input: { to: 'a2', message: 'continue' } }), 'livre')
  assert.equal(run('PreToolUse', { session_id: 'outra', tool_name: 'SendMessage', tool_input: { to: 'a1', message: 'continue' } }), 'livre')
  assert.equal(run('PreToolUse', { session_id: 's', tool_name: 'Read', tool_input: {} }), 'livre')
  assert.equal(run('PreToolUse', agent({ subagent_type: 'x' }, transcript('anthropic.claude-fable-5-2:0'))), 'ask')
  assert.equal(run('PreToolUse', agent({ subagent_type: 'x', model: 'inherit' }, fable)), 'ask')
  assert.equal(run('PreToolUse', agent({ subagent_type: 'x', model: 'fable' }, opus), { BRAIN_MODELOS_APROVADOS: 'fab' }), 'ask')
  const parallel = ['p1', 'p2'].map(agentId => spawnSync(process.execPath, [hook, 'PostToolUse', 'claude', 'subagente'], { cwd: root, encoding: 'utf8', env: { ...clean, TMPDIR: tmp },
    input: JSON.stringify({ session_id: 's', tool_name: 'Agent', tool_input: { subagent_type: 'x', model: 'fable', run_in_background: true }, tool_response: { agentId } }) }))
  assert.ok(parallel.every(result => result.status === 0))
  for (const to of ['p1', 'p2']) assert.equal(run('PreToolUse', { session_id: 's', tool_name: 'SendMessage', tool_input: { to, message: 'continue' } }), 'ask')
})
