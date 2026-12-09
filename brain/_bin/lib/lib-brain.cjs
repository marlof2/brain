// O QUE É: biblioteca CommonJS compartilhada pelos utilitários do Brain.
// O QUE FAZ: descobre notas Markdown e interpreta o subconjunto YAML usado
// no frontmatter. Também oferece leitura opcional, escrita atômica, normalização
// de texto e identificação de tags genéricas para a busca e a verificação.
// Também calcula o estado do trabalho aberto e os carimbos locais do harness
// e do finalizar.
// QUEM USA: adaptador de hooks, manutenção, geradores, verificador e harness.
// COMO USAR: importe as funções necessárias com `require('../lib/lib-brain.cjs')`.
// A biblioteca depende apenas da biblioteca padrão do Node.

const fs = require('fs')
const path = require('path')

const VAULT_DIR = path.join(__dirname, '../..')
const INDICE_PATH = path.join(VAULT_DIR, 'INDICE.md')

const IGNORED_DIRS = new Set(['_bin', '.obsidian', '.git', 'node_modules'])
const MAX_FILE_SIZE_BYTES = 512 * 1024
const MAX_HEADER_BYTES = 16 * 1024
const FRONTMATTER = /^---\r?\n([\s\S]*?)^---[ \t]*(?:\r?\n|$)/m

function readHeader(filePath) {
  let descriptor
  try {
    descriptor = fs.openSync(filePath, 'r')
    const buffer = Buffer.alloc(MAX_HEADER_BYTES)
    let offset = 0
    while (offset < buffer.length) {
      const bytes = fs.readSync(descriptor, buffer, offset, Math.min(2048, buffer.length - offset))
      if (!bytes) break
      offset += bytes
      const text = buffer.toString('utf8', 0, offset)
      if (!text.startsWith('---')) break
      const match = FRONTMATTER.exec(text)
      if (match?.index === 0) return match[0]
    }
    return ''
  } catch {
    return null
  } finally {
    if (descriptor !== undefined) fs.closeSync(descriptor)
  }
}

function domainPath(relative) {
  return typeof relative === 'string' && relative.startsWith('brain/Projeto/Domínio/') &&
    relative.endsWith('.md') && relative.split('/').every(part => part && part !== '.' && part !== '..') &&
    !/[\\\p{Cc}]/u.test(relative)
}

// ---------------------------------------------------------------- utilitários

function readFileSafe(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8')
  } catch {
    return null
  }
}

/** Escrita atômica sem alterar mtime quando o conteúdo permanece igual. */
function writeIfChanged(file, content) {
  if (readFileSafe(file) === content) return false
  const temp = `${file}.${process.pid}.tmp`
  try {
    fs.writeFileSync(temp, content)
    fs.renameSync(temp, file)
  } finally {
    if (fs.existsSync(temp)) fs.unlinkSync(temp)
  }
  return true
}

/** Minúsculas sem acento — para comparar texto em português de forma estável. */
function normalize(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

// -------------------------------------------------------------- frontmatter

/**
 * Interpreta o subconjunto de YAML que o brain usa: pares chave/valor e
 * listas com hífen. Suficiente para o frontmatter das notas e sem dependência.
 */
function parseFrontmatter(content) {
  const header = FRONTMATTER.exec(content)
  if (!header || header.index !== 0) return { data: {}, body: content }

  const raw = header[1]
  const body = content.slice(header[0].length)
  const data = Object.create(null)
  let currentListKey = null

  for (const line of raw.split(/\r?\n/)) {
    const listItem = line.match(/^\s+-\s+(.*)$/)
    if (listItem && currentListKey) {
      data[currentListKey].push(unquote(listItem[1]))
      continue
    }

    const pair = line.match(/^([A-Za-zÀ-ÿ_][\w-]*):\s*(.*)$/)
    if (!pair) continue

    const [, key, value] = pair
    if (value.trim() === '') {
      currentListKey = key
      data[key] = []
    } else {
      currentListKey = null
      data[key] = unquote(value)
    }
  }

  return { data, body }
}

function unquote(value) {
  const trimmed = String(value).trim()
  return trimmed.replace(/^["'](.*)["']$/, '$1')
}

// ------------------------------------------------------------------- notas

function walkMarkdown(dir, out) {
  let entries
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch {
    return
  }

  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name) || (dir === VAULT_DIR && ['skills', 'integracoes'].includes(entry.name))) continue
    const full = path.join(dir, entry.name)

    if (entry.isDirectory()) {
      walkMarkdown(full, out)
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
      out.push(full)
    }
  }
}

/**
 * Carrega as notas do brain com frontmatter interpretado.
 * `INDICE.md` é gerado. `skills/` e `integracoes/` são infraestrutura do agente.
 */
function loadNotes({ metadataOnly = false } = {}) {
  const files = []
  if (!fs.lstatSync(VAULT_DIR).isDirectory()) throw new Error('Diretório do Brain inválido')
  walkMarkdown(VAULT_DIR, files)

  const notes = []
  for (const file of files) {
    if (path.resolve(file) === path.resolve(INDICE_PATH)) continue

    let stat
    try {
      stat = fs.statSync(file)
    } catch {
      continue
    }
    if (stat.size > MAX_FILE_SIZE_BYTES) continue

    const content = metadataOnly ? readHeader(file) : readFileSafe(file)
    if (content === null) continue

    const { data, body } = parseFrontmatter(content)
    const relative = path.relative(VAULT_DIR, file).split(path.sep).join('/')
    const basename = path.basename(file, '.md')

    notes.push({
      file,
      relative,
      basename,
      title: data.title || basename,
      tipo: data.tipo || '',
      status: data.status || '',
      quando: data.quando || '',
      atualizado: data.atualizado || '',
      origem: data.origem || '',
      tags: Array.isArray(data.tags) ? data.tags : [],
      dominios: Array.isArray(data.dominios) ? data.dominios : [],
      dominiosDeclarados: data.dominios,
      camada: relative.startsWith('Nucleo/') ? 'Nucleo' : relative.startsWith('Projeto/') ? 'Projeto' : 'Raiz',
      area: areaOf(relative),
      body,
    })
  }

  return notes.sort((a, b) => a.relative.localeCompare(b.relative, 'pt-BR'))
}

/** Pasta imediatamente abaixo da camada — "04 - Segurança", "Especificações"… */
function areaOf(relative) {
  const parts = relative.split('/')
  return parts.length >= 3 ? parts[1] : parts.length === 2 ? parts[0] : ''
}

function tagsGenericas(notes) {
  const frequency = new Map()
  for (const note of notes) {
    for (const tag of new Set(note.tags.map(normalize))) {
      frequency.set(tag, (frequency.get(tag) || 0) + 1)
    }
  }
  const limit = Math.max(3, Math.ceil(notes.length * 0.2))
  return new Set([...frequency].filter(([, count]) => count > limit).map(([tag]) => tag))
}

// Estado do trabalho aberto que exige ação dos agentes antes de encerrar.
// A assinatura cobre caminhos e conteúdo do Brain, da infraestrutura nativa e
// das fontes monitoradas; derivados regenerados por `finalizar` ficam de fora.
const INFRA_PATH = /^(brain\/(?:_bin|skills|integracoes)\/|brain\/brain\.sh$|brain\/Projeto\/[^/]+\.test\.cjs$|\.claude\/|\.codex\/|\.kiro\/|\.devin\/|\.agents\/|AGENTS\.md$|CLAUDE\.md$)/
const DERIVED_PATHS = new Set(['brain/INDICE.md', 'brain/Projeto/Registros/Pendencias.md', 'brain/Projeto/_Inventário do Projeto.md'])
const SECRET_PATH = /(^|\/)\.env(?:\.|$)|\.(pem|key)$/i

function readSnapshot(snapshot) {
  const text = typeof snapshot === 'string' ? snapshot : new TextDecoder('utf-8', { fatal: true }).decode(snapshot)
  const records = text.split('\0')
  const files = new Map()
  const prefixes = { '1': 8, '2': 9, u: 10 }
  let base
  const track = (file, metadata, present) => {
    if (!file || path.isAbsolute(file) || file.split('/').includes('..')) {
      throw new Error('Caminho inválido no snapshot do Git.')
    }
    files.set(file, [...(files.get(file) || []), { metadata, present }])
  }
  for (let i = 0; i < records.length; i++) {
    const entry = records[i]
    if (!entry) continue
    if (entry.startsWith('# ')) {
      if (entry.startsWith('# branch.oid ')) base = entry.slice('# branch.oid '.length)
    } else if (entry.startsWith('? ')) {
      track(entry.slice(2), '?', true)
    } else {
      const fieldCount = prefixes[entry[0]]
      if (!fieldCount) throw new Error('Registro inválido no snapshot do Git.')
      let end = -1
      for (let field = 0; field < fieldCount; field++) {
        end = entry.indexOf(' ', end + 1)
        if (end < 0) throw new Error('Registro incompleto no snapshot do Git.')
      }
      const metadata = entry.slice(0, end)
      const file = entry.slice(end + 1)
      const fields = metadata.split(' ')
      const present = fields[entry[0] === 'u' ? 6 : 5] !== '000000'
      if (entry[0] === '2') {
        const previous = records[++i]
        track(file, JSON.stringify([metadata, previous]), present)
        track(previous, JSON.stringify([metadata, file]), fields[8].startsWith('C'))
      } else {
        track(file, metadata, present)
      }
    }
  }
  if (!base || !/^(?:[a-f0-9]{40,64}|\(initial\))$/.test(base)) throw new Error('Base ausente no snapshot do Git.')
  return { base, files }
}
function changedPaths(snapshot) {
  return new Set(readSnapshot(snapshot).files.keys())
}

function workState(root, snapshot) {
  const crypto = require('crypto')
  const sha = data => crypto.createHash('sha256').update(data).digest('hex')
  if (snapshot === undefined) {
    const { spawnSync } = require('child_process')
    const status = spawnSync('git', ['status', '--porcelain=v2', '--branch', '-z', '--untracked-files=all'],
      { cwd: root, timeout: 5000, env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' } })
    if (status.error || status.status !== 0) return null
    snapshot = status.stdout
  }
  const { base, files } = readSnapshot(snapshot)
  let watch = () => false
  let sensitive = () => false
  let policy
  try {
    const config = JSON.parse(fs.readFileSync(path.join(root, 'brain/Projeto/fontes-monitoradas.json'), 'utf8'))
    const include = new RegExp(config.incluir)
    const exclude = new RegExp(config.excluir, 'i')
    watch = file => include.test(file) && !exclude.test(file)
    if (typeof config.criticos === 'string' && config.criticos) {
      const critical = new RegExp(config.criticos)
      sensitive = file => critical.test(file) && !exclude.test(file)
      policy = [config.criticos, config.excluir]
    }
  } catch {}
  const relevant = [...files.keys()].filter(file => !DERIVED_PATHS.has(file) &&
    (file.startsWith('brain/') || INFRA_PATH.test(file) || watch(file))).sort()
  const critical = [...files.keys()].filter(sensitive).sort()
  const states = new Map()
  const canonicalRoot = fs.realpathSync(root)

  for (const file of new Set([...relevant, ...critical])) {
    const full = path.join(root, file)
    let fingerprint
    let exact = false
    let present = false
    const expected = files.get(file).some(entry => entry.present)
    try {
      const stat = fs.lstatSync(full)
      present = true
      const readable = stat.isFile() && !SECRET_PATH.test(file) && stat.size <= 2 * 1024 * 1024 &&
        fs.realpathSync(full).startsWith(canonicalRoot + path.sep)
      fingerprint = readable ? 'bytes:' + stat.mode + ':' + sha(fs.readFileSync(full))
        : 'meta:' + [stat.mode, stat.size, stat.mtimeMs, stat.ctimeMs].join(':')
      exact = readable && expected
    } catch (error) {
      exact = !expected && !present && error.code === 'ENOENT'
      fingerprint = exact ? 'ausente' : 'indisponível:' + error.code
    }
    states.set(file, { evidence: [file, files.get(file), fingerprint], exact })
  }

  const evidence = paths => paths.map(file => states.get(file).evidence)
  const criticalKey = sha(JSON.stringify([base, policy, evidence(critical)]))
  return {
    relevant,
    infra: relevant.some(file => INFRA_PATH.test(file)),
    critical,
    criticalKey,
    criticalSignature: critical.every(file => states.get(file).exact && !files.get(file).some(item => item.metadata.startsWith('u ')))
      ? criticalKey
      : null,
    signature: sha(JSON.stringify([base, evidence(relevant)]))
  }
}

// Carimbos locais e privados por repositório: provam que harness/finalizar
// passaram para a assinatura atual. Não são versionados nem substituem revisão.
function stampPath(root, name) {
  const os = require('os')
  const crypto = require('crypto')
  const state = path.join(os.tmpdir(), `brain-hooks-${process.getuid ? process.getuid() : 'default'}`)
  const key = crypto.createHash('sha256').update(root).digest('hex').slice(0, 20)
  return { state, file: path.join(state, `${key}.${name}.json`) }
}

function readStamp(root, name) {
  try { return JSON.parse(fs.readFileSync(stampPath(root, name).file, 'utf8')) } catch { return null }
}

function writeStamp(root, name, value) {
  const current = value === undefined ? workState(root) : null
  if (value === undefined && !current) return
  const { state, file } = stampPath(root, name)
  fs.mkdirSync(state, { recursive: true, mode: 0o700 })
  const stat = fs.lstatSync(state)
  if (!stat.isDirectory() || (process.getuid && (stat.uid !== process.getuid() || (stat.mode & 0o077)))) return false
  const temporary = file + '.' + process.pid + '.tmp'
  fs.writeFileSync(temporary, JSON.stringify(value === undefined ? current.signature : value), { mode: 0o600 })
  fs.renameSync(temporary, file)
  return true
}

module.exports = {
  readSnapshot,
  changedPaths,
  workState,
  readStamp,
  writeStamp,
  VAULT_DIR,
  domainPath,
  INDICE_PATH,
  readFileSafe,
  writeIfChanged,
  normalize,
  tagsGenericas,
  parseFrontmatter,
  loadNotes,
}
