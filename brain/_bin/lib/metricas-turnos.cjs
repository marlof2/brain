// Lê apenas contadores do turno no registro nativo do Codex. Formatos desconhecidos
// deixam o consumo ausente. O Brain não grava o caminho nem o texto da transcrição.
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')

const CAMPOS = ['input_tokens', 'cached_input_tokens', 'output_tokens']
const LIMITE = 4 * 1024 * 1024
const eContador = value => Number.isSafeInteger(value) && value >= 0

function consumoCodex(file, turnId) {
  if (typeof file !== 'string' || !path.isAbsolute(file)) return
  const fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK)
  try {
    const info = fs.fstatSync(fd)
    if (!info.isFile()) return
    const start = Math.max(0, info.size - LIMITE)
    const buffer = Buffer.alloc(info.size - start)
    const bytes = fs.readSync(fd, buffer, 0, buffer.length, start)
    const linhas = buffer.toString('utf8', 0, bytes).split('\n')
    if (start) linhas.shift()
    let anterior = start ? undefined : Object.fromEntries(CAMPOS.map(campo => [campo, 0]))
    let inicio
    let atual
    let direto
    let noTurno = false
    for (const linha of linhas) {
      let registro
      try { registro = JSON.parse(linha) } catch { continue }
      const evento = registro?.payload
      if (registro?.type === 'token_usage_record' && evento?.turn_id === turnId) {
        const uso = evento.turn_token_usage
        if (uso && CAMPOS.every(campo => eContador(uso[campo])) && uso.cached_input_tokens <= uso.input_tokens) {
          direto = Object.fromEntries(CAMPOS.map(campo => [campo, uso[campo]]))
        }
      }
      if (registro?.type !== 'event_msg') continue
      if (evento?.type === 'task_started') {
        if (evento.turn_id === turnId && !noTurno) {
          noTurno = true
          inicio = anterior
        } else if (noTurno && evento.turn_id !== turnId) {
          return
        }
      }
      const total = evento?.type === 'token_count' && evento.info?.total_token_usage
      if (!total || !CAMPOS.every(campo => eContador(total[campo]))) continue
      if (noTurno) atual = total
      else anterior = total
    }
    if (direto) return direto
    if (!inicio || !atual) return
    const diferenca = Object.fromEntries(CAMPOS.map(campo => [campo, atual[campo] - inicio[campo]]))
    if (Object.values(diferenca).every(eContador) && diferenca.cached_input_tokens <= diferenca.input_tokens) return diferenca
  } finally { fs.closeSync(fd) }
}

function observarTurno(state, prefix, ciclo, event, payload, paths, continued, atomicJson) {
  const { session_id: session, turn_id: turn } = payload
  if (typeof session !== 'string' || !session || typeof turn !== 'string' || !turn) return
  const id = crypto.createHash('sha256').update(JSON.stringify([session, turn])).digest('hex').slice(0, 24)
  const file = path.join(state, prefix + '.' + id + '.turno.json')
  let pending
  try { pending = JSON.parse(fs.readFileSync(file, 'utf8')) } catch {}
  if (event === 'UserPromptSubmit') {
    if (pending?.ciclo !== ciclo) atomicJson(file, { ciclo, inicio: Date.now(), paths })
    return
  }
  if (event !== 'Stop' || continued || pending?.ciclo !== ciclo) return
  fs.unlinkSync(file)
  const result = {
    duracao_ms: Math.max(0, Date.now() - pending.inicio),
    notas_sugeridas: pending.paths.length
  }
  if (typeof payload.model === 'string' && /^[a-z0-9._-]{1,100}$/i.test(payload.model)) result.modelo = payload.model
  if (typeof payload.last_assistant_message === 'string') {
    result.notas_mencionadas = pending.paths.filter(nota => payload.last_assistant_message.includes(nota) ||
      payload.last_assistant_message.includes(encodeURI(nota))).length
  }
  try {
    const uso = consumoCodex(payload.transcript_path, turn)
    if (uso) result.uso = uso
  } catch {}
  return result
}

function resumirTurnos(records) {
  const turnos = records.flatMap(record => record.turno ? [record.turno] : [])
  const medidos = turnos.filter(turno => turno.uso)
  const tempos = turnos.map(turno => turno.duracao_ms).filter(value => Number.isSafeInteger(value) && value >= 0).sort((a, b) => a - b)
  const resumo = {
    concluidos: turnos.length,
    com_consumo: medidos.length,
    com_resposta_observavel: turnos.filter(turno => Number.isInteger(turno.notas_mencionadas)).length,
    notas_sugeridas: turnos.reduce((total, turno) => total + turno.notas_sugeridas, 0),
    notas_mencionadas: turnos.reduce((total, turno) => total + (turno.notas_mencionadas || 0), 0)
  }
  if (tempos.length) resumo.tempo_mediano_ms = tempos[Math.ceil(tempos.length / 2) - 1]
  if (medidos.length) resumo.uso = Object.fromEntries(CAMPOS.map(campo =>
    [campo, medidos.reduce((total, turno) => total + turno.uso[campo], 0)]))
  return resumo
}

module.exports = { observarTurno, resumirTurnos, CAMPOS }
