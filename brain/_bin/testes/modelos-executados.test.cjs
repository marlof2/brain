const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const { randomUUID } = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { test } = require('node:test')

test('rodapé usa a saída do turno e conta uma vez cada subagente que executou', t => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-modelos-executados-'))
  t.after(() => fs.rmSync(home, { recursive: true, force: true }))
  const directory = path.join(home, 'sessions', '2026', '12', '07')
  const root = path.resolve(__dirname, '../../..')
  fs.mkdirSync(directory, { recursive: true })
  const mainId = randomUUID()
  const prior = randomUUID()
  const active = randomUUID()
  const events = (id, rootId = id) => [
    { type: 'event_msg', payload: { type: 'task_started', turn_id: id, root_turn_id: rootId } }
  ]
  const context = (id, model, cwd = root) => ({ type: 'turn_context', payload: { turn_id: id, model, cwd } })
  const assistant = (id) => ({ type: 'response_item', payload: { type: 'message', role: 'assistant',
    content: 'texto privado', internal_chat_message_metadata_passthrough: { turn_id: id } } })
  const complete = id => ({ type: 'event_msg', payload: { type: 'task_complete', turn_id: id } })
  const spawn = (name, model) => {
    const call_id = randomUUID()
    return [
      { type: 'response_item', payload: { type: 'function_call', name: 'spawn_agent', call_id,
        arguments: JSON.stringify({ model, message: 'tarefa privada' }) } },
      { type: 'response_item', payload: { type: 'function_call_output', call_id,
        output: JSON.stringify({ task_name: name }) } }
    ]
  }
  const write = (id, records, source) => {
    fs.writeFileSync(path.join(directory, 'rollout-teste-' + id + '.jsonl'),
      [{ type: 'session_meta', payload: { id, cwd: root, source } }, ...records]
        .map(record => JSON.stringify({ timestamp: new Date().toISOString(), ...record }))
        .join('\n') + '\n')
  }
  const child = agent_path => ({ subagent: { thread_spawn: { parent_thread_id: mainId, agent_path } } })
  const firstChild = randomUUID()
  const resumedChild = randomUUID()
  const unrelatedChild = randomUUID()
  write(mainId, [
    ...events(prior), context(prior, 'modelo-do-pedido-anterior'), assistant(prior), complete(prior),
    ...events(active), context(active, 'modelo-apenas-selecionado'), context(active, 'gpt-6.2-sol'), assistant(active),
    ...spawn('revisor', 'gpt-6.2-sol'), ...spawn('pendente', 'gpt-6.1-terra'),
    context(active, 'gpt-6.1-terra'), assistant(active)
  ])
  write(randomUUID(), [
    ...events(firstChild, active), context(firstChild, 'gpt-6.1-terra'), assistant(firstChild), complete(firstChild),
    ...events(resumedChild, active), context(resumedChild, 'gpt-6.2-sol'), assistant(resumedChild)
  ], child('/root/revisor'))
  write(randomUUID(), [
    ...events(unrelatedChild, prior), context(unrelatedChild, 'modelo-de-outro-turno'), assistant(unrelatedChild)
  ], child('/root/antigo'))
  const env = { ...process.env, CODEX_HOME: home, CODEX_THREAD_ID: mainId }
  const run = (args = [], override = {}) => spawnSync('sh', [path.join(root, 'brain/brain.sh'), 'modelos-executados', ...args],
    { env: { ...env, ...override }, encoding: 'utf8' })
  const result = run()
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /execução da principal:\*\* gpt-6\.2-sol → gpt-6\.1-terra/)
  assert.match(result.stdout, /Subagentes com execução observada:\*\* 1/)
  assert.match(result.stdout, /\/root\/revisor — gpt-6\.1-terra → gpt-6\.2-sol\. Solicitado: gpt-6\.2-sol/)
  assert.match(result.stdout, /\/root\/pendente — execução sem confirmação\. Solicitado: gpt-6\.1-terra/)
  assert.doesNotMatch(result.stdout, /modelo-apenas-selecionado|antigo|outro-turno|pedido-anterior|privad/)
  assert.match(run(['--turno', prior]).stdout, /modelo-do-pedido-anterior/)
  const both = run(['--turnos', '2']).stdout
  assert.match(both, /modelo-do-pedido-anterior → gpt-6\.2-sol → gpt-6\.1-terra/)
  assert.match(both, /Subagentes com execução observada:\*\* 2/)
  assert.match(run(['--turno', randomUUID()]).stdout, /indisponíveis/)
  assert.match(run([], { CODEX_THREAD_ID: randomUUID() }).stdout, /indisponíveis/)
})
