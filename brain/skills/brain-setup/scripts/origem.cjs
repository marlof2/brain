'use strict'

const { spawnSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const LOCK = 'brain/.distribuicao.json'
const CLIENTS = ['codex', 'claude', 'kiro']
const INTEGRATIONS = 'brain/integracoes/'
const OBSIDIAN = INTEGRATIONS + 'obsidian/'
const OBSIDIAN_FILES = ['app.json', 'templates.json', '.gitignore']
const MANIFESTS = ['.claude/settings.json', '.codex/hooks.json']
const SKILLS = 'brain/skills/'
const LEGACY_SKILLS = '.agents/skills/'
const OLD_FILES = new Set(['.agents/skills/brain-setup/assets/brain-base.json.gz',
  '.agents/skills/brain-setup/scripts/empacotar.cjs'])
const VERSION = /^(versao_nucleo:[ \t]*)"?([0-9]+\.[0-9]+\.[0-9]+)"?[ \t]*$/m

function nativeFile(file) {
  return MANIFESTS.includes(file) ||
    /^\.kiro\/(?:hooks\/brain\.json|steering\/brain\.md)$/.test(file) ||
    /^\.claude\/(agents|rules|workflows)\/brain-[\w-]+\.(md|js)$/.test(file) ||
    /^\.codex\/agents\/(executor|leitor|revisor)\.toml$/.test(file)
}

function templatePath(native) {
  return INTEGRATIONS + native.slice(1)
}

function managed(file, legacy = false) {
  if (file.split('/').some(part => !part || part === '.' || part === '..' || part.toLowerCase() === '.git') ||
      /[\\:\p{Cc}]/u.test(file)) return false
  if (OLD_FILES.has(file)) return legacy
  if (/^\.agents\/skills\/brain-[\w-]+\//.test(file)) return legacy
  if (file.startsWith(OBSIDIAN)) return OBSIDIAN_FILES.includes(file.slice(OBSIDIAN.length))
  if (file.startsWith(INTEGRATIONS)) return nativeFile('.' + file.slice(INTEGRATIONS.length))
  if (file.startsWith('.')) return legacy && (nativeFile(file) && !MANIFESTS.includes(file) ||
    /^\.kiro\/skills\/brain-[\w-]+\/SKILL\.md$/.test(file))
  return file === 'brain/brain.sh' || /^brain\/Nucleo\//.test(file) ||
    /^brain\/_bin\/.*\.cjs$/.test(file) || /^brain\/skills\/brain-[\w-]+\//.test(file)
}

function source(value) {
  if (!value) throw new Error('Informe --source com o repositório Git oficial do Brain.')
  if (value.includes('://')) {
    const url = new URL(value)
    if (!['https:', 'ssh:', 'file:'].includes(url.protocol) || url.password ||
        (url.protocol === 'https:' && url.username) || url.search || url.hash) {
      throw new Error('Use HTTPS, SSH ou um caminho local, sem credenciais na URL.')
    }
    return value
  }
  if (/^[\w.-]+@[\w.-]+:[^\r\n]+$/.test(value) && !value.includes('::')) return value
  return fs.realpathSync(value)
}

function runGit(root, args, input) {
  const result = spawnSync('git', args, {
    cwd: root, input, encoding: 'buffer', timeout: 120000, maxBuffer: 16 * 1024 * 1024,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(result.stderr.toString().trim() || 'Falha ao consultar o Git.')
  return result.stdout
}

function snapshot(repository, ref, { legacy = false } = {}) {
  if (!/^[\w][\w./-]*$/.test(ref)) throw new Error('Informe um branch, tag ou commit válido.')
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-origem-'))
  try {
    runGit(temporary, ['init', '--quiet'])
    runGit(temporary, ['fetch', '--quiet', '--no-tags', '--depth=1', '--', repository, ref])
    const commit = runGit(temporary, ['rev-parse', 'FETCH_HEAD^{commit}']).toString().trim()
    const manifest = runGit(temporary, ['show', commit + ':brain/MANIFESTO.md']).toString()
    const version = manifest.match(VERSION)?.[2]
    if (!version) throw new Error('A origem não informa versao_nucleo em brain/MANIFESTO.md.')
    const tree = runGit(temporary, ['ls-tree', '-rz', commit]).toString().split('\0').filter(Boolean)
    const setup = 'brain-setup/SKILL.md'
    const oldLayout = legacy && !tree.some(entry => entry.endsWith('\t' + SKILLS + setup))
    const oldIntegration = legacy && !tree.some(entry => MANIFESTS.some(file => entry.endsWith('\t' + templatePath(file))))
    const skillRoot = oldLayout ? LEGACY_SKILLS : SKILLS
    const paths = []
    for (const entry of tree) {
      const tab = entry.indexOf('\t')
      const file = entry.slice(tab + 1)
      if (!(nativeFile(file) ? oldIntegration : managed(file, oldLayout))) continue
      if (!/^100(?:644|755) blob /.test(entry)) throw new Error('Esperado arquivo regular na origem: ' + file)
      paths.push(file)
    }
    const kiro = ['.kiro/hooks/brain.json', '.kiro/steering/brain.md']
    const configPaths = oldIntegration ? MANIFESTS : [...MANIFESTS, ...(legacy ? [] : kiro)].map(templatePath)
    for (const file of [...configPaths, 'brain/brain.sh', 'brain/_bin/comandos/manter.cjs',
      skillRoot + setup, skillRoot + 'brain-setup/references/entrada-agentes.md',
      ...(legacy ? [] : [SKILLS + 'brain-setup/scripts/instalar.cjs', SKILLS + 'brain-setup/scripts/origem.cjs',
        SKILLS + 'brain-update/SKILL.md'])]) {
      if (!paths.includes(file)) throw new Error('Origem incompleta: falta ' + file)
    }
    if (!paths.some(file => file.startsWith('brain/Nucleo/'))) throw new Error('Núcleo ausente na origem.')
    runGit(temporary, ['read-tree', commit])
    runGit(temporary, ['checkout-index', '-z', '--stdin'], Buffer.from(paths.join('\0') + '\0'))
    const files = new Map(paths.map(file => [file, fs.readFileSync(path.join(temporary, file))]))
    if (!oldIntegration) {
      for (const file of paths.filter(file => file.startsWith(INTEGRATIONS) && !file.startsWith(OBSIDIAN))) {
        files.set('.' + file.slice(INTEGRATIONS.length), files.get(file))
      }
    }
    return { version, commit, files }
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true })
  }
}

function hash(content) {
  return createHash('sha256').update(content).digest('hex')
}

function selected(snapshot, clients) {
  const files = new Map([...snapshot.files].filter(([file]) =>
    !file.startsWith('.') || clients.some(client => file.startsWith('.' + client + '/'))))
  if (clients.includes('kiro')) {
    for (const [file, content] of [...files]) {
      const skill = file.match(/^brain\/skills\/(brain-[\w-]+)\/SKILL\.md$/)?.[1]
      if (!skill) continue
      const header = content.toString().match(/^---\r?\n[\s\S]*?\r?\n---\r?\n/)?.[0]
      if (!header) throw new Error('Metadados ausentes na skill ' + file)
      files.set('.kiro/skills/' + skill + '/SKILL.md', Buffer.from(header +
        '\nLeia o procedimento oficial em `' + file + '` e siga as instruções de lá.\n'))
    }
  }
  return { ...snapshot, files, clients }
}

function receipt(origin, ref, { commit, version, files, clients }) {
  return { formato: 1, origem: origin, ref, commit, versao: version, ...(clients ? { clientes: clients } : {}),
    arquivos: Object.fromEntries([...files].filter(([file]) => !MANIFESTS.includes(file))
      .map(([file, content]) => [file, hash(content)])) }
}

function localFile(root, file) {
  let current = root
  const parts = file.split('/')
  for (const [index, part] of parts.entries()) {
    current = path.join(current, part)
    const stat = fs.lstatSync(current, { throwIfNoEntry: false })
    if (!stat) return undefined
    if (index === parts.length - 1 ? !stat.isFile() : !stat.isDirectory()) {
      throw new Error('Caminho local exige revisão manual: ' + file)
    }
  }
  return fs.readFileSync(current)
}

function readReceipt(root) {
  const raw = localFile(root, LOCK)
  if (!raw) return undefined
  const record = JSON.parse(raw.toString())
  if (record?.formato !== 1 || !/^[a-f0-9]{40,64}$/.test(record.commit) ||
      !/^\d+\.\d+\.\d+$/.test(record.versao) ||
      typeof record.origem !== 'string' || typeof record.ref !== 'string' ||
      (record.clientes !== undefined && (!Array.isArray(record.clientes) ||
        record.clientes.some(client => !CLIENTS.includes(client)))) ||
      !record.arquivos || Array.isArray(record.arquivos) || typeof record.arquivos !== 'object' ||
      Object.entries(record.arquivos).some(([file, digest]) => !managed(file, true) || !/^[a-f0-9]{64}$/.test(digest))) {
    throw new Error('Registro de distribuição inválido: ' + LOCK)
  }
  return record
}

module.exports = { LOCK, MANIFESTS, OBSIDIAN, OBSIDIAN_FILES, CLIENTS, selected, SKILLS, LEGACY_SKILLS, VERSION, managed, templatePath, source, snapshot, hash, receipt, localFile, readReceipt }
