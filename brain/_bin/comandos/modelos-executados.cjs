// Lê somente os registros nativos do Codex. A saída contém apenas nomes,
// modelos e contagens e a consulta não grava estado no Brain.
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
const modelId = /^[a-z0-9][a-z0-9._-]{0,99}$/i
const agentPath = /^\/root(?:\/[a-z0-9_.-]{1,64})+$/i
const maxBytes = 32 * 1024 * 1024

function parse(line) {
  try { return JSON.parse(line) } catch { return null }
}

function model(value) {
  return typeof value === 'string' && modelId.test(value) ? value : undefined
}

function observe(file) {
  const fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK)
  try {
    const info = fs.fstatSync(fd)
    if (!info.isFile() || info.size > maxBytes) throw new Error('Registro local indisponível')
    const buffer = Buffer.alloc(info.size)
    const bytes = fs.readSync(fd, buffer, 0, buffer.length, 0)
    const turns = new Map()
    let session
    let active
    for (const line of buffer.toString('utf8', 0, bytes).split('\n')) {
      const item = parse(line)
      const data = item?.payload
      if (!data) continue
      if (item.type === 'session_meta') {
        session ||= { id: data.id, cwd: data.cwd, agent: data.source?.subagent?.thread_spawn }
      } else if (item.type === 'event_msg' && data.type === 'task_started' && uuid.test(data.turn_id)) {
        active = {
          id: data.turn_id, root: data.root_turn_id || data.turn_attribution?.root_turn_id || data.turn_id,
          started: Date.parse(item.timestamp), models: [], observed: false, unknown: false,
          queued: new Map(), spawns: new Map()
        }
        turns.set(active.id, active)
      } else if (item.type === 'turn_context' && active?.id === data.turn_id) {
        active.model = model(data.model)
        active.cwd = data.cwd
      } else if (item.type === 'event_msg' && ['task_complete', 'turn_aborted'].includes(data.type) &&
        active?.id === data.turn_id) {
        active = undefined
      } else if (item.type === 'response_item' && active) {
        const turnId = data.internal_chat_message_metadata_passthrough?.turn_id
        if (turnId && turnId !== active.id) continue
        if (['function_call', 'custom_tool_call', 'reasoning'].includes(data.type) ||
          (data.type === 'message' && data.role === 'assistant')) {
          active.observed = true
          if (!active.model) active.unknown = true
          else if (active.models.at(-1) !== active.model) active.models.push(active.model)
        }
        if (data.type === 'function_call' && data.name === 'spawn_agent' && typeof data.call_id === 'string') {
          active.queued.set(data.call_id, model(parse(data.arguments)?.model))
        } else if (data.type === 'function_call_output' && active.queued.has(data.call_id) && typeof data.output === 'string') {
          const name = parse(data.output)?.task_name
          const parent = session?.agent?.agent_path || '/root'
          const label = typeof name === 'string' && name.startsWith('/') ? name : parent + '/' + name
          if (typeof name === 'string' && agentPath.test(label)) active.spawns.set(label, active.queued.get(data.call_id))
        }
      }
    }
    return { session, turns }
  } finally { fs.closeSync(fd) }
}

function inside(root, cwd) {
  if (typeof cwd !== 'string' || !path.isAbsolute(cwd)) return false
  const relative = path.relative(root, cwd)
  return relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative)
}

function modelSequence(turns) {
  return turns.flatMap(turn => turn.models).filter((model, i, all) => i === 0 || model !== all[i - 1])
}

function inspect(root, history, id, turnId, count) {
  const files = fs.readdirSync(history, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && /^rollout-.*\.jsonl$/.test(entry.name))
    .map(entry => path.join(entry.parentPath || entry.path, entry.name))
  const current = files.find(file => file.endsWith('-' + id + '.jsonl'))
  if (!current) return
  const { session, turns } = observe(current)
  const selected = turnId ? [turns.get(turnId)] : [...turns.values()].filter(turn => turn.root === turn.id).slice(-count)
  if (session?.id !== id || selected.length !== count || selected.some(turn => !turn || turn.root !== turn.id ||
    !Number.isFinite(turn.started) || !inside(root, turn.cwd || session.cwd))) return
  const rootIds = new Set(selected.map(turn => turn.id))
  const earliest = Math.min(...selected.map(turn => turn.started))
  const principal = {
    models: modelSequence(selected),
    unknown: selected.some(turn => turn.unknown || !turn.observed)
  }

  const agents = new Map()
  const requested = new Map(selected.flatMap(turn => [...turn.spawns]))
  let partial = false
  for (const file of files) {
    if (file === current) continue
    try {
      if (fs.lstatSync(file).mtimeMs + 60000 < earliest) continue
      const child = observe(file)
      const { agent, id: childId } = child.session || {}
      if (!agent || typeof childId !== 'string' || !uuid.test(childId) || agents.has(childId)) continue
      const sameWork = [...child.turns.values()].filter(run => rootIds.has(run.root) && run.id !== run.root)
      if (!sameWork.length) continue
      for (const run of sameWork) {
        for (const [name, model] of run.spawns) requested.set(name, model)
      }
      const outputs = sameWork.filter(run => run.observed)
      if (outputs.length) agents.set(childId, {
        name: typeof agent.agent_path === 'string' && agentPath.test(agent.agent_path)
          ? agent.agent_path : 'Subagente ' + (agents.size + 1),
        models: modelSequence(outputs),
        unknown: outputs.some(run => run.unknown)
      })
    } catch { partial = true }
  }
  const executed = [...agents.values()].map(agent => ({ ...agent, requested: requested.get(agent.name) }))
  const missing = [...requested].filter(([name]) => !executed.some(agent => agent.name === name))
  return { principal, executed, missing, partial }
}

function format(result) {
  const principal = '**Modelos observados na execução da principal:** '
  if (!result) return principal + 'indisponíveis.'
  const models = (sequence, unknown) => sequence.length
    ? sequence.join(' → ') + (unknown ? ' (há trechos sem modelo identificado)' : '')
    : 'indisponíveis'
  const { principal: leader, executed, missing, partial } = result
  const count = '**Subagentes com execução observada:** ' + executed.length + (partial ? ' (contagem parcial)' : '')
  const lines = [principal + models(leader.models, leader.unknown), count]
  for (const agent of executed) {
    lines.push('- ' + agent.name + ' — ' + models(agent.models, agent.unknown) +
      (agent.requested ? '. Solicitado: ' + agent.requested : ''))
  }
  for (const [name, requested] of missing) {
    lines.push('- ' + name + ' — execução sem confirmação' + (requested ? '. Solicitado: ' + requested : ''))
  }
  return lines.join('\n')
}

const args = process.argv.slice(2)
const turnId = args[0] === '--turno' && uuid.test(args[1]) ? args[1] : undefined
const count = args[0] === '--turnos' && /^(?:[1-9]|1[0-9]|20)$/.test(args[1]) ? Number(args[1]) : undefined
if (args.length && (args.length !== 2 || (!turnId && !count))) {
  console.error('Uso: ./brain/brain.sh modelos-executados [--turno ID | --turnos N]')
  process.exitCode = 1
} else {
  const id = process.env.CODEX_THREAD_ID || process.env.CODEX_SESSION_ID
  const history = path.join(process.env.CODEX_HOME || path.join(os.homedir(), '.codex'), 'sessions')
  let result
  if (uuid.test(id)) {
    try { result = inspect(path.resolve(__dirname, '../../..'), history, id, turnId, count || 1) } catch {}
  }
  console.log(format(result))
}
