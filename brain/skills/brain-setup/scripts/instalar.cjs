#!/usr/bin/env node
'use strict'

// Instala, verifica ou atualiza os componentes portáteis a partir do Git oficial.
const childProcess = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { createInterface } = require('node:readline')
const { LOCK, MANIFESTS, OBSIDIAN, OBSIDIAN_FILES, CLIENTS, selected, SKILLS, LEGACY_SKILLS, VERSION, source, snapshot, hash, receipt, localFile, readReceipt } = require('./origem.cjs')

const VALUE_OPTIONS = new Set(['project-root', 'name', 'verificar-integracao', 'source', 'ref', 'base-ref', 'base-source', 'client', 'obsidian'])
const DEFAULT_SOURCE = 'git@gitlab.saude.ba.gov.br:ndia/brain.git'
const FLAGS = new Set(['atualizar', 'aplicar'])

function usage() {
  return [
    'Uso: node instalar.cjs --project-root CAMINHO [--source REPOSITORIO] [--ref REF] [--name NOME]',
    '',
    'Instala brain/ limpo; recusa um brain/ existente (use a skill brain-setup).',
    'Sem --client, instala a base. Use --client codex|claude|kiro para configurar um cliente.',
    'Na instalação, escolha se quer preparar brain/.obsidian/. Sem terminal interativo, passe --obsidian sim|nao.',
    'Use --verificar-integracao codex|claude|kiro para conferir um destino sem escrever.',
    '--atualizar prevê as mudanças. Some --aplicar para executar.',
    'Uma instalação legada requer --base-ref REF e, se necessário, --base-source REPOSITORIO.',
  ].join('\n')
}

function parseArgs(argv) {
  const options = {}
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index]
    if (argument === '--help' || argument === '-h') {
      process.stdout.write(usage() + '\n')
      process.exit(0)
    }
    if (!argument.startsWith('--')) throw new Error('Argumento inesperado: ' + argument)
    const key = argument.slice(2)
    if (FLAGS.has(key)) {
      options[key] = true
      continue
    }
    if (!VALUE_OPTIONS.has(key)) throw new Error('Opção desconhecida: ' + argument)
    const value = argv[index + 1]
    if (value === undefined || value.startsWith('--')) throw new Error('Valor ausente para ' + argument)
    index += 1
    options[key.replaceAll('-', '_')] = value
  }
  if (!options.project_root) throw new Error('--project-root é obrigatório')
  for (const option of ['client', 'verificar_integracao']) {
    if (options[option] !== undefined && !CLIENTS.includes(options[option])) {
      throw new Error('--' + option.replaceAll('_', '-') + ' aceita ' + CLIENTS.join(', '))
    }
  }
  if (options.obsidian !== undefined && !['sim', 'nao'].includes(options.obsidian)) {
    throw new Error('--obsidian aceita sim ou nao')
  }
  if (options.obsidian !== undefined && (options.atualizar || options.verificar_integracao)) {
    throw new Error('A opção --obsidian pertence ao setup.')
  }
  if ((options.aplicar || options.base_ref || options.base_source) && !options.atualizar ||
      options.base_source && !options.base_ref ||
      options.atualizar && options.verificar_integracao || options.client && (options.atualizar || options.verificar_integracao)) throw new Error('Opções incompatíveis.')
  return options
}

async function chooseObsidian(option) {
  if (option !== undefined) return option === 'sim'
  if (!process.stdin.isTTY) throw new Error('Escolha se quer usar Obsidian e passe --obsidian sim ou --obsidian nao.')
  const input = createInterface({ input: process.stdin, output: process.stderr })
  try {
    const prompt = 'Quer usar o Brain no Obsidian? [s/N] '
    process.stderr.write(prompt)
    for await (const line of input) {
      const choice = line.trim().toLowerCase()
      if (['s', 'sim'].includes(choice)) return true
      if (['', 'n', 'nao', 'não'].includes(choice)) return false
      process.stderr.write(prompt)
    }
  } finally {
    input.close()
  }
  throw new Error('Instalação cancelada antes da escolha do Obsidian.')
}

function obsidianPreferences(read) {
  const files = new Map()
  for (const file of OBSIDIAN_FILES) {
    const content = read(OBSIDIAN + file)
    if (!content) throw new Error('Modelos do Obsidian ausentes. Atualize o Brain para uma revisão com suporte ao Obsidian.')
    files.set('brain/.obsidian/' + file, content)
  }
  return files
}

function configureObsidian(root, files) {
  const preserved = new Set()
  for (const [file, content] of files) writeAdapterIfMissing(root, file, content, preserved)
  for (const file of preserved) console.log('Preferência do Obsidian preservada: ' + file)
  if (preserved.has(path.join(root, 'brain/.obsidian'))) {
    throw new Error('Confira o caminho local brain/.obsidian antes de abrir o vault.')
  }
  console.log('Obsidian: abra a pasta brain/ como vault.')
}

function writeNew(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  let descriptor
  try {
    descriptor = fs.openSync(file, 'wx')
    fs.writeFileSync(descriptor, content, 'utf8')
  } catch (error) {
    if (error && error.code === 'EEXIST') throw new Error('Recusado sobrescrever: ' + file)
    throw error
  } finally {
    if (descriptor !== undefined) fs.closeSync(descriptor)
  }
}

function canCreateAdapter(root, file, preserved) {
  let current = root
  for (const part of path.relative(root, file).split(path.sep)) {
    current = path.join(current, part)
    const stat = fs.lstatSync(current, { throwIfNoEntry: false })
    if (stat && (current === file || !stat.isDirectory())) {
      preserved.add(current)
      return false
    }
  }
  return true
}

function writeAdapterIfMissing(root, relative, content, preserved) {
  const file = path.join(root, relative)
  if (canCreateAdapter(root, file, preserved)) writeNew(file, content)
}

function expandHome(input) {
  if (input === '~') return os.homedir()
  if (input.startsWith('~' + path.sep) || input.startsWith('~/') || input.startsWith('~\\')) {
    return path.join(os.homedir(), input.slice(2))
  }
  return input
}

function git(root, args) {
  return childProcess.spawnSync('git', args, { cwd: root, encoding: 'utf8' })
}

function agentEntry(name, files) {
  const section = files.get(SKILLS + 'brain-setup/references/entrada-agentes.md').toString('utf8')
  return '# ' + name + ' — trabalho assistido por IA\n\n' + section
}

const RESOURCE_ANCHORS = ['brain/INDICE.md', 'brain/skills/', 'brain-fluxo', 'brain-setup', 'brain-init', 'brain-audit', 'brain-update',
  'Workflows por Risco', 'brain.sh harness', 'brain.sh finalizar', 'brain.sh modelos-executados']

function manifestIssues(content, reference) {
  let config
  try { config = JSON.parse(content) } catch { return ['JSON inválido'] }
  if (!config || typeof config !== 'object' || Array.isArray(config)) return ['esperado um objeto JSON']
  const expected = JSON.parse(reference)
  const issues = []
  for (const [event, groups] of Object.entries(expected.hooks)) {
    const actual = config.hooks?.[event]
    for (const group of groups) {
      const matchingHooks = Array.isArray(actual) ? actual.flatMap(entry =>
        entry && (entry.matcher ?? '') === (group.matcher ?? '') && Array.isArray(entry.hooks) ? entry.hooks : []) : []
      for (const hook of group.hooks) {
        const matches = matchingHooks.filter(item => item?.type === hook.type &&
          typeof item.command === 'string' && item.command.trim() === hook.command)
        const label = group.matcher ? event + ' (' + group.matcher + ')' : event
        if (matches.length !== 1) issues.push(label + (matches.length ? ' duplicado' : ' ausente ou divergente'))
      }
    }
  }
  for (const [kind, rules] of Object.entries(expected.permissions ?? {})) {
    for (const rule of rules) {
      const configured = config.permissions?.[kind]
      if (!Array.isArray(configured) || !configured.includes(rule)) issues.push('revisar regra ' + kind + ' ' + rule)
    }
  }
  return issues
}

function entryIssues(root, file, reference) {
  const target = path.join(root, file)
  if (!fs.existsSync(target)) return ['arquivo ausente ou inacessível']
  if (!fs.realpathSync(target).startsWith(root + path.sep) || !fs.statSync(target).isFile()) {
    return ['esperado arquivo regular dentro do repositório']
  }
  const content = fs.readFileSync(target, 'utf8')
  if (file === '.kiro/hooks/brain.json') {
    let config
    try { config = JSON.parse(content) } catch { return ['JSON inválido'] }
    if (config?.version !== 'v1' || !Array.isArray(config.hooks)) return ['esperado manifesto de hooks v1']
    return JSON.parse(reference).hooks.filter(expected => !config.hooks.some(hook =>
      hook?.trigger === expected.trigger && hook.enabled !== false &&
      hook.action?.type === 'command' && hook.action.command === expected.action.command))
      .map(hook => hook.trigger + ' ausente, desativado ou divergente')
  }
  if (file.endsWith('.json')) return manifestIssues(content, reference)
  const prose = content.replace(/<!--[\s\S]*?-->/g, '').replace(/%20/gi, ' ')
  if (file === 'CLAUDE.md') return /^\s*@(?:\.\/)?AGENTS\.md[ \t]*$/m.test(prose) ? [] : ['importar @AGENTS.md']
  return RESOURCE_ANCHORS.filter(anchor => !prose.includes(anchor)).map(anchor => 'incluir ' + anchor)
}

function findSkills(files, prefix) {
  return [...files].filter(file => file.startsWith(prefix))
    .map(file => file.slice(prefix.length).match(/^(brain-[\w-]+)\/SKILL\.md$/)?.[1]).filter(Boolean)
}

function verifyIntegration(root, client, files) {
  const manifests = client === 'kiro' ? ['.kiro/hooks/brain.json']
    : MANIFESTS.filter(file => file.startsWith('.' + client + '/'))
  const entries = ['AGENTS.md', ...(client === 'claude' ? ['CLAUDE.md'] : []), ...manifests]
  const issues = entries.flatMap(file => entryIssues(root, file, files.get(file))
    .map(issue => file + ' — ' + issue))
  const required = ['brain/brain.sh', ...[...files.keys()].filter(file =>
    file.startsWith(SKILLS) || file.startsWith('.' + client + '/') && !manifests.includes(file))]
  for (const file of required) {
    const target = path.join(root, file)
    if (!fs.existsSync(target) || !fs.statSync(target).isFile()) issues.push(file + ' — ausente ou inacessível')
  }
  if (client === 'claude') {
    for (const name of findSkills(files.keys(), SKILLS)) {
      const alias = path.join(root, '.claude/skills', name, 'SKILL.md')
      if (!fs.existsSync(alias)) console.log('Leitura direta no Claude Code: ' + SKILLS + name + '/SKILL.md')
    }
  }
  if (issues.length) {
    for (const issue of issues) console.log('Pendência de integração: ' + issue)
    process.exitCode = 2
  } else console.log('Integração ' + client + ': entrada, manifesto e arquivos nativos conferidos.')
}

function claudeLinkPlan(root, files, baseFiles = []) {
  const directory = path.join(root, '.claude/skills')
  for (const parent of [path.dirname(directory), directory]) {
    const stat = fs.lstatSync(parent, { throwIfNoEntry: false })
    if (stat && !stat.isDirectory()) return []
  }
  const next = new Set(findSkills(files.keys(), SKILLS))
  const old = new Set(findSkills(baseFiles, LEGACY_SKILLS))
  const previous = new Set([...old, ...findSkills(baseFiles, SKILLS)])
  const plan = []
  for (const name of new Set([...next, ...previous])) {
    const file = path.join(directory, name)
    const stat = fs.lstatSync(file, { throwIfNoEntry: false })
    if (stat && !stat.isSymbolicLink()) continue
    const current = stat && fs.readlinkSync(file)
    const official = '../../' + SKILLS + name
    const target = next.has(name) ? official : undefined
    if (current === target) continue
    if (current && !(previous.has(name) && current === official) &&
        !(old.has(name) && current === '../../' + LEGACY_SKILLS + name)) continue
    plan.push({ file, current, target })
  }
  return plan
}

function setClaudeLink(file, from, to) {
  if (!to) {
    fs.unlinkSync(file)
    return
  }
  const parent = path.dirname(file)
  fs.mkdirSync(parent, { recursive: true })
  if (!from) {
    fs.symlinkSync(to, file, 'dir')
    return
  }
  const temporary = fs.mkdtempSync(path.join(parent, '.brain-link-'))
  try {
    // O destino é relativo ao local final do link.
    const link = path.join(temporary, 'link')
    fs.symlinkSync(to, link, 'dir')
    fs.renameSync(link, file)
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true })
  }
}

function applyClaudeLinks(plan) {
  const applied = []
  try {
    for (const { file, current, target } of plan) {
      const stat = fs.lstatSync(file, { throwIfNoEntry: false })
      if (stat && (!stat.isSymbolicLink() || fs.readlinkSync(file) !== current) || !stat && current) {
        throw new Error('Atalho mudou durante a atualização: ' + file)
      }
      try {
        setClaudeLink(file, current, target)
        applied.push({ file, current, target })
      } catch (error) {
        if (process.platform !== 'win32' || !['EPERM', 'EACCES'].includes(error.code)) throw error
        console.log('Claude Code: leia ' + SKILLS + path.basename(file) + '/SKILL.md diretamente.')
      }
    }
  } catch (error) {
    for (const { file, current, target } of applied.reverse()) setClaudeLink(file, target, current)
    throw error
  }
}

// Entrada e manifestos existentes são preservados. O diagnóstico lista o que mesclar.
function integrate(root, name, files, preserved, toMerge) {
  const checks = [
    ['AGENTS.md', agentEntry(name, files)],
    ...(files.has('.claude/settings.json') ? [['CLAUDE.md', '@AGENTS.md\n']] : []),
    ...[...MANIFESTS, '.kiro/hooks/brain.json'].filter(file => files.has(file))
      .map(file => [file, files.get(file)]),
  ]
  for (const [file, content] of checks) {
    const target = path.join(root, file)
    if (canCreateAdapter(root, target, preserved)) writeNew(target, content)
    else {
      const issues = entryIssues(root, file, content)
      if (issues.length) toMerge.push(file + ' — ' + issues.join(', '))
    }
  }
}

function report(preserved, toMerge) {
  for (const file of preserved) process.stdout.write('Preservado por já existir: ' + file + '\n')
  for (const file of toMerge) process.stdout.write('Mesclar pela referência do cliente: ' + file + '\n')
  process.stdout.write('Execute: ./brain/brain.sh verificar e ./brain/brain.sh harness\n')
}

function install(root, vault, name, { files, version }, record, preferences) {
  fs.mkdirSync(vault)
  try {
    for (const [file, content] of files) {
      if (file.startsWith('brain/')) writeNew(path.join(root, file), content)
    }
    if (process.platform !== 'win32') fs.chmodSync(path.join(vault, 'brain.sh'), 0o755)
    const prepare = childProcess.spawnSync('sh', [path.join(vault, 'brain.sh'), 'preparar',
      '--name=' + name, '--versao-nucleo=' + version], { cwd: root, stdio: 'inherit' })
    if (prepare.error) throw prepare.error
    if (prepare.status !== 0) throw new Error('Falha ao criar a camada Projeto.')
    if (preferences) configureObsidian(root, preferences)
  } catch (error) {
    fs.rmSync(vault, { recursive: true, force: true })
    throw error
  }

  configure(root, name, files)
  writeNew(path.join(root, LOCK), record)
  process.stdout.write('Brain instalado em: ' + vault + ' (Núcleo ' + version + ')\n')
}

function configure(root, name, files) {
  const preserved = new Set()
  const toMerge = []
  integrate(root, name, files, preserved, toMerge)
  for (const [file, content] of files) {
    if (file.startsWith('.') && !MANIFESTS.includes(file) && file !== '.kiro/hooks/brain.json') writeAdapterIfMissing(root, file, content, preserved)
  }
  if (files.has('.claude/settings.json')) applyClaudeLinks(claudeLinkPlan(root, files))
  report(preserved, toMerge)
}

function configuredClients(record) {
  return record?.clientes ?? CLIENTS.filter(client => Object.keys(record?.arquivos ?? {})
    .some(file => file.startsWith('.' + client + '/')))
}

function legacyReceipt(origin, options) {
  if (!options.base_ref) throw new Error('Instalação legada: identifique a origem anterior com --base-ref e, se necessário, --base-source.')
  const previous = options.base_source ? source(options.base_source) : origin
  return receipt(previous, options.base_ref, snapshot(previous, options.base_ref, { legacy: true }))
}

function replaceFile(root, file, content, mode) {
  const target = path.join(root, file)
  if (!content) {
    fs.unlinkSync(target)
    return
  }
  const parent = path.dirname(target)
  fs.mkdirSync(parent, { recursive: true })
  const directory = fs.mkdtempSync(path.join(parent, '.brain-atualizar-'))
  try {
    const temporary = path.join(directory, 'arquivo')
    fs.writeFileSync(temporary, content, { mode })
    fs.renameSync(temporary, target)
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
}

function update(root, next, base, expected, json, apply) {
  const changes = []
  const conflicts = []
  const files = new Set([...Object.keys(base.arquivos), ...Object.keys(expected.arquivos)])
  for (const file of files) {
    const previous = base.arquivos[file]
    const incoming = expected.arquivos[file]
    if (previous === incoming) continue
    const local = localFile(root, file)
    const actual = local && hash(local)
    if (actual === incoming) continue
    if (actual !== previous) {
      conflicts.push(file)
      continue
    }
    const content = incoming ? next.files.get(file) : undefined
    changes.push({ file, local, content })
    console.log((!local ? 'Adicionar' : !content ? 'Remover' : 'Atualizar') + ': ' + file)
  }

  const manifest = 'brain/MANIFESTO.md'
  const local = localFile(root, manifest)
  const localVersion = local?.toString().match(VERSION)?.[2]
  if (localVersion !== base.versao && localVersion !== next.version) conflicts.push(manifest)
  else if (localVersion !== next.version) {
    const content = local.toString().replace(VERSION, (_, key) => key + next.version)
    changes.push({ file: manifest, local, content })
    console.log('Atualizar versão do Núcleo: ' + localVersion + ' → ' + next.version)
  }
  const saved = localFile(root, LOCK)
  if (saved?.toString() !== json) changes.push({ file: LOCK, local: saved, content: json })
  if (conflicts.length) throw new Error('Alterações locais exigem mesclagem antes de atualizar:\n' + conflicts.join('\n'))

  const links = next.clients.includes('claude') ? claudeLinkPlan(root, next.files, Object.keys(base.arquivos)) : []
  for (const { file, target } of links) {
    console.log((target ? 'Apontar atalho: ' : 'Remover atalho: ') + path.relative(root, file))
  }
  for (const file of [...MANIFESTS, '.kiro/hooks/brain.json'].filter(file => next.files.has(file))) {
    const issues = entryIssues(root, file, next.files.get(file))
    if (issues.length) console.log('Revisar integração: ' + file + ' — ' + issues.join(', '))
  }
  const entry = entryIssues(root, 'AGENTS.md')
  if (entry.length) console.log('Revisar integração: AGENTS.md — ' + entry.join(', '))
  console.log('Origem: ' + expected.origem + ' (' + expected.ref + ', ' + expected.commit + ')')
  if (!apply) {
    console.log((changes.length || links.length) ? 'Prévia concluída. Use --aplicar para executar.' : 'Nenhuma atualização pendente.')
    return
  }

  const written = []
  try {
    for (const change of changes) {
      const { file, local, content } = change
      const current = localFile(root, file)
      if ((current && hash(current)) !== (local && hash(local))) throw new Error('Arquivo mudou durante a atualização: ' + file)
      change.mode = local ? fs.statSync(path.join(root, file)).mode & 0o777 : file === 'brain/brain.sh' ? 0o755 : 0o644
      replaceFile(root, file, content, change.mode)
      written.push(change)
    }
    applyClaudeLinks(links)
  } catch (error) {
    for (const { file, local, mode } of written.reverse()) replaceFile(root, file, local, mode)
    throw error
  }
  console.log((changes.length || links.length) ? 'Brain atualizado. Revise o diff e execute ./brain/brain.sh finalizar.' : 'Nenhuma atualização pendente.')
}

async function main() {
  let options
  try {
    options = parseArgs(process.argv.slice(2))
  } catch (error) {
    process.stderr.write(error.message + '\n\n' + usage() + '\n')
    process.exitCode = 1
    return
  }
  const destination = path.resolve(expandHome(options.project_root))
  if (!fs.existsSync(destination) || !fs.statSync(destination).isDirectory()) {
    process.stderr.write('project-root inexistente ou inválido\n')
    process.exitCode = 1
    return
  }
  const root = fs.realpathSync(destination)
  const top = git(root, ['rev-parse', '--show-toplevel'])
  if (top.status !== 0 || fs.realpathSync(top.stdout.trim()) !== root) {
    throw new Error('Aponte --project-root para a raiz de um repositório Git inicializado.')
  }
  const vault = path.join(root, 'brain')
  const existing = fs.lstatSync(vault, { throwIfNoEntry: false })
  if (!options.atualizar && !options.verificar_integracao && !options.client && options.obsidian === undefined && existing) {
    throw new Error('Já existe brain/. Use brain-setup para diagnóstico e brain-update para atualizar.')
  }
  if (existing && !existing.isDirectory()) throw new Error('A pasta brain/ deve ser um diretório regular.')
  const firstInstall = !existing && !options.atualizar && !options.verificar_integracao
  const useObsidian = firstInstall ? await chooseObsidian(options.obsidian) : options.obsidian === 'sim'
  const existingPreferences = existing && useObsidian ? obsidianPreferences(file => localFile(root, file)) : undefined
  if (existing && !options.client && options.obsidian !== undefined) {
    if (options.source || options.ref) throw new Error('Para preparar o Obsidian, use os modelos da base local. Atualize a base separadamente.')
    if (existingPreferences) configureObsidian(root, existingPreferences)
    else console.log('Obsidian: as preferências existentes foram preservadas.')
    return
  }
  const current = readReceipt(root)
  const origin = source(options.source || current?.origem || DEFAULT_SOURCE)
  const ref = options.ref || current?.ref || 'HEAD'
  const name = options.name || path.basename(root)
  if (options.verificar_integracao) {
    const checkedRef = !options.source && !options.ref && current ? current.commit : ref
    const { files } = selected(snapshot(origin, checkedRef, { legacy: true }), [options.verificar_integracao])
    if (!files.has('.' + options.verificar_integracao + (options.verificar_integracao === 'kiro' ? '/hooks/brain.json' :
      options.verificar_integracao === 'codex' ? '/hooks.json' : '/settings.json'))) {
      throw new Error('A revisão selecionada não inclui a integração solicitada.')
    }
    verifyIntegration(root, options.verificar_integracao, files)
    return
  }
  if (options.atualizar && !existing?.isDirectory()) throw new Error('Brain ausente. Use brain-setup.')
  const adding = existing && options.client
  if (adding && (!current || options.source || options.ref)) {
    throw new Error('Para configurar um cliente, use a base registrada. Atualize instalações antigas antes.')
  }
  const base = options.atualizar ? current || legacyReceipt(origin, options) : current
  const previousClients = configuredClients(base)
  const clients = adding ? CLIENTS.filter(client => previousClients.includes(client) || client === options.client)
    : options.atualizar ? previousClients : options.client ? [options.client] : []
  const upstream = snapshot(origin, adding ? current.commit : ref)
  const next = selected(upstream, clients)
  const nextReceipt = receipt(origin, ref, next)
  const json = JSON.stringify(nextReceipt, null, 2) + '\n'
  const lockDir = path.join(git(root, ['rev-parse', '--absolute-git-dir']).stdout.trim(), 'brain-distribuicao.lock')
  const apply = !options.atualizar || options.aplicar
  if (apply) fs.mkdirSync(lockDir)
  try {
    if (JSON.stringify(readReceipt(root)) !== JSON.stringify(current)) throw new Error('O Brain mudou durante a consulta. Repita.')
    if (options.atualizar) {
      if (current && options.base_ref) throw new Error('--base-ref só se aplica a instalações legadas.')
      update(root, next, base, nextReceipt, json, options.aplicar)
    } else if (adding) {
      configure(root, name, selected(upstream, [options.client]).files)
      if (existingPreferences) configureObsidian(root, existingPreferences)
      if (JSON.stringify(nextReceipt) !== JSON.stringify(current)) replaceFile(root, LOCK, json, 0o644)
    } else {
      const preferences = useObsidian ? obsidianPreferences(file => next.files.get(file)) : undefined
      install(root, vault, name, next, json, preferences)
    }
  } finally {
    if (apply) fs.rmdirSync(lockDir)
  }
}

if (require.main === module) {
  main().catch(error => {
    process.stderr.write((error && error.message ? error.message : String(error)) + '\n')
    process.exitCode = 1
  })
}
