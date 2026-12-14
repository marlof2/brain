// O QUE É: suíte de contrato da infraestrutura do Brain, escrita com `node:test`.
// O QUE FAZ: instala o Brain em repositórios temporários e confere que o
// instalador preserva arquivos do projeto, cria as integrações do Claude Code e
// do Codex, que os hooks respondem, que o harness roda no destino e que a
// conferência com --base acha fonte monitorada. Também executa os workflows
// do Claude Code (auditoria, plano e revisão) com agentes simulados.
// QUEM USA: o `harness`, que executa todos os contratos de brain/_bin/testes.
// COMO USAR: `node --test brain/_bin/testes/infraestrutura.test.cjs`, ou via
// `./brain/brain.sh harness`. Não chama modelo nem rede.

const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const vm = require('node:vm')
const { after, test } = require('node:test')

const root = path.resolve(__dirname, '../../..')
const installer = path.join(root, 'brain/skills/brain-setup/scripts/instalar.cjs')
const { managed, templatePath } = require(path.join(path.dirname(installer), 'origem.cjs'))
const workflow = path.join(root, templatePath('.claude/workflows/brain-auditoria.js'))
// O harness executado dentro de um destino instalado não reinstala: evita recursão.
const skipInstall = !fs.existsSync(installer) || process.env.BRAIN_HARNESS_ANINHADO === '1'

function run(cwd, executable, args, options = {}) {
  return spawnSync(executable, args, { cwd, encoding: 'utf8', timeout: 30000, ...options })
}

function passed(result) {
  assert.equal(result.status, 0, result.error?.message || result.stdout + result.stderr)
  return result.stdout
}

let fixture
function gitFixture(dir, ...args) {
  return passed(run(dir, 'git', [
    '-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false',
    '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', ...args
  ]))
}

function fixtureSource() {
  if (fixture) return fixture
  fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-origem-teste-'))
  const files = gitFixture(root, 'ls-files', '-z', '--cached', '--others', '--exclude-standard').split('\0')
  for (const file of [...new Set(files), 'brain/MANIFESTO.md']) {
    if (file !== 'brain/MANIFESTO.md' && !managed(file)) continue
    if (!fs.existsSync(path.join(root, file))) continue
    fs.mkdirSync(path.dirname(path.join(fixture, file)), { recursive: true })
    fs.copyFileSync(path.join(root, file), path.join(fixture, file))
  }
  gitFixture(fixture, 'init', '--quiet')
  gitFixture(fixture, 'add', '-A')
  gitFixture(fixture, 'commit', '-qm', 'Base portátil')
  return fixture
}

after(() => {
  if (fixture) fs.rmSync(fixture, { recursive: true, force: true })
})

function installArgs(script, target) {
  return [script, '--project-root', target, '--source', fixtureSource(), '--obsidian', 'nao']
}

test('instalação preserva instruções e executa os hooks do Claude e do Codex', { skip: skipInstall }, t => {
  const target = fs.mkdtempSync(path.join(os.tmpdir(), 'brain instalação '))
  t.after(() => fs.rmSync(target, { recursive: true, force: true }))
  const isolated = fs.mkdtempSync(path.join(os.tmpdir(), 'brain pacote '))
  t.after(() => fs.rmSync(isolated, { recursive: true, force: true }))
  const setup = path.resolve(path.dirname(installer), '..')
  const standalone = path.join(isolated, 'brain-setup')
  fs.cpSync(setup, standalone, { recursive: true })
  passed(run(target, 'git', ['init', '--quiet']))
  const personal = path.join(target, '.agents/skills/gestab-relatorios/SKILL.md')
  fs.mkdirSync(path.dirname(personal), { recursive: true })
  fs.writeFileSync(personal, 'Skill criada pela equipe.\n')
  const entry = '# Instruções do repositório de exemplo\n\nEste projeto usa brain-setup.\n'
  fs.writeFileSync(path.join(target, 'AGENTS.md'), entry)
  const claudeEntry = '@AGENTS.md\n@~/.claude/instrucoes-locais.md\n'
  fs.writeFileSync(path.join(target, 'CLAUDE.md'), claudeEntry)
  const projectIgnore = '/storage/\n'
  fs.writeFileSync(path.join(target, '.gitignore'), projectIgnore)
  const codexFile = path.join(target, '.codex/hooks.json')
  const codexTemplate = JSON.parse(fs.readFileSync(path.join(root, templatePath('.codex/hooks.json')), 'utf8'))
  const localHook = { hooks: [{ type: 'command', command: 'echo local' }] }
  const codexExisting = JSON.stringify({ hooks: { SessionStart: codexTemplate.hooks.SessionStart, Stop: [localHook] } })
  fs.mkdirSync(path.dirname(codexFile))
  fs.writeFileSync(codexFile, codexExisting)

  const output = passed(run(target, process.execPath, [...installArgs(path.join(standalone, 'scripts/instalar.cjs'), target), '--client', 'codex']))
  assert.match(output, /Mesclar pela referência do cliente: AGENTS\.md — incluir brain\/INDICE\.md/)
  assert.match(output, /Mesclar pela referência do cliente: \.codex\/hooks\.json — UserPromptSubmit ausente ou divergente, Stop ausente ou divergente/)
  assert.equal(fs.readFileSync(path.join(target, 'AGENTS.md'), 'utf8'), entry)
  assert.equal(fs.readFileSync(personal, 'utf8'), 'Skill criada pela equipe.\n')
  assert.deepEqual(fs.readdirSync(path.join(target, '.agents/skills')), ['gestab-relatorios'])
  assert.equal(fs.readFileSync(path.join(target, 'CLAUDE.md'), 'utf8'), claudeEntry)
  assert.equal(fs.readFileSync(path.join(target, '.gitignore'), 'utf8'), projectIgnore)
  assert.equal(fs.readFileSync(codexFile, 'utf8'), codexExisting)
  const diagnose = client => run(target, process.execPath,
    [path.join(target, 'brain/skills/brain-setup/scripts/instalar.cjs'), '--project-root', target, '--verificar-integracao', client])
  const incomplete = diagnose('codex')
  assert.equal(incomplete.status, 2)
  assert.match(incomplete.stdout, /AGENTS\.md — incluir brain\/INDICE\.md/)
  assert.match(incomplete.stdout, /\.codex\/hooks\.json — Stop ausente ou divergente/)

  const standardEntry = fs.readFileSync(path.join(setup, 'references/entrada-agentes.md'), 'utf8')
    .replace('**Workflows por Risco**', '[fluxo por risco](brain/Nucleo/07%20-%20Metodologia/Workflows%20por%20Risco.md)')
  fs.appendFileSync(path.join(target, 'AGENTS.md'), '\n' + standardEntry)
  codexTemplate.hooks.Stop.unshift(localHook)
  fs.writeFileSync(codexFile, JSON.stringify(codexTemplate))
  passed(diagnose('codex'))
  assert.equal(fs.existsSync(path.join(target, '.claude')), false)
  passed(run(target, process.execPath, [installer, '--project-root', target, '--client', 'claude']))
  passed(diagnose('claude'))
  assert.equal(fs.existsSync(path.join(target, 'brain/Projeto/fontes-monitoradas.json')), false)
  assert.equal(fs.existsSync(path.join(target, 'brain/Projeto/Domínio/Agendamentos.md')), false)
  for (const file of ['brain/Projeto/Avaliacoes', 'brain/_bin/comandos/avaliar-piloto.cjs',
    'brain/_bin/comandos/avaliar-roteamento.cjs', 'brain/_bin/testes/avaliar-roteamento.test.cjs']) {
    assert.equal(fs.existsSync(path.join(target, file)), false, file)
  }
  assert.match(fs.readFileSync(path.join(target, 'brain/MANIFESTO.md'), 'utf8'), /^versao_nucleo: [0-9]+\.[0-9]+\.[0-9]+$/m)
  assert.ok(fs.existsSync(path.join(target, 'brain/INDICE.md')))
  assert.equal(fs.existsSync(path.join(target, 'brain/skills/brain-setup/assets/brain-base.json.gz')), false)
  assert.equal(JSON.parse(fs.readFileSync(path.join(target, 'brain/.distribuicao.json'), 'utf8')).commit,
    gitFixture(fixtureSource(), 'rev-parse', 'HEAD').trim())
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(target, 'brain/Projeto/Registros/vinculos.json'), 'utf8')),
    { versao: 1, notas: {} })
  assert.ok(fs.existsSync(path.join(target, 'brain/Projeto/Registros/Pendencias-produto.md')))
  passed(run(target, 'git', ['diff', '--no-index', '--exit-code', '--', path.join(root, 'brain/Nucleo'), path.join(target, 'brain/Nucleo')]))
  for (const client of ['.devin', '.agents/hooks.json', '.cursor']) assert.equal(fs.existsSync(path.join(target, client)), false)
  assert.equal(fs.existsSync(path.join(target, 'brain/skills/brain-prepare/SKILL.md')), false)
  for (const skill of ['brain-audit', 'brain-especificar', 'brain-fluxo', 'brain-init', 'brain-registrar', 'brain-setup', 'brain-update']) {
    assert.equal(fs.realpathSync(path.join(target, '.claude/skills', skill)),
      fs.realpathSync(path.join(target, 'brain/skills', skill)))
  }
  for (const file of ['brain/skills/brain-fluxo/SKILL.md', 'brain/skills/brain-setup/references/clientes/codex-modelos.md', 'brain/skills/brain-setup/references/clientes/claude-code-modelos.md', 'brain/Nucleo/08 - Trabalho com IA/Model Routing.md']) {
    assert.equal(fs.readFileSync(path.join(target, file), 'utf8'), fs.readFileSync(path.join(root, file), 'utf8'), file)
  }
  for (const file of ['brain/skills/brain-setup/scripts/instalar.cjs', 'brain/skills/brain-setup/references/entrada-agentes.md',
    'brain/skills/brain-setup/references/clientes/claude-code.md',
    '.claude/agents/brain-leitor.md', '.claude/agents/brain-revisor.md', '.claude/rules/brain-fluxo.md',
    '.claude/workflows/brain-auditoria.js', '.codex/agents/revisor.toml']) {
    const reference = file.startsWith('.') ? templatePath(file) : file
    assert.equal(fs.readFileSync(path.join(target, file), 'utf8'), fs.readFileSync(path.join(root, reference), 'utf8'), file)
  }
  assert.equal(fs.existsSync(path.join(fixtureSource(), '.claude')), false)
  assert.equal(fs.existsSync(path.join(fixtureSource(), '.codex')), false)
  const claudeManifest = '.claude/settings.json'
  assert.deepEqual(fs.readFileSync(path.join(target, claudeManifest)),
    fs.readFileSync(path.join(root, templatePath(claudeManifest))))

  const stateDir = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-estado-teste-'))
  t.after(() => fs.rmSync(stateDir, { recursive: true, force: true }))
  const snapshots = () => passed(run(target, 'git', ['status', '--short', '--untracked-files=all']))
  const before = snapshots()
  for (const [file, client] of [['.claude/settings.json', 'claude'], ['.codex/hooks.json', 'codex']]) {
    const config = JSON.parse(fs.readFileSync(path.join(target, file), 'utf8'))
    const env = { ...process.env, TMPDIR: stateDir, CLAUDE_PROJECT_DIR: client === 'claude' ? target : '' }
    const stdout = passed(run(target, 'sh', ['-c', config.hooks.SessionStart[0].hooks[0].command], {
      env, input: JSON.stringify({ session_id: 'contrato' })
    }))
    assert.equal(JSON.parse(stdout).hookSpecificOutput.hookEventName, 'SessionStart')
  }
  assert.equal(snapshots(), before)
  passed(run(target, 'sh', ['brain/brain.sh', 'finalizar'], { env: { ...process.env, TMPDIR: stateDir } }))
  const duplicate = run(target, process.execPath, [installer, '--project-root', target])
  assert.notEqual(duplicate.status, 0)
  assert.match(duplicate.stderr, /brain-setup/)
})

test('atualização consulta outra revisão, detecta conflitos e preserva conhecimento e hooks locais', { skip: skipInstall }, t => {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-update-teste-'))
  t.after(() => fs.rmSync(temporary, { recursive: true, force: true }))
  const target = path.join(temporary, 'projeto')
  const next = path.join(temporary, 'origem')
  fs.mkdirSync(target)
  gitFixture(target, 'init', '--quiet')
  gitFixture(temporary, 'clone', '--quiet', fixtureSource(), next)
  const versionFile = path.join(next, 'brain/MANIFESTO.md')
  const sourceManifest = fs.readFileSync(versionFile, 'utf8')
  fs.writeFileSync(versionFile, sourceManifest.replace(/^versao_nucleo: .*$/m, 'versao_nucleo: 99.1.0'))
  const skill = 'brain/skills/brain-init/SKILL.md'
  const prd = 'brain/Projeto/Produto/PRD.md'
  const links = 'brain/Projeto/Registros/vinculos.json'
  const hooks = '.codex/hooks.json'
  const record = 'brain/.distribuicao.json'
  const updateLog = 'brain/skills/brain-update/references/mudanca.md'
  fs.appendFileSync(path.join(next, skill), '\nAjuste da origem.\n')
  fs.mkdirSync(path.dirname(path.join(next, updateLog)), { recursive: true })
  fs.writeFileSync(path.join(next, updateLog), 'Adição da origem.\n')
  gitFixture(next, 'add', '-A')
  gitFixture(next, 'commit', '-qm', 'Revisão nova')

  passed(run(target, process.execPath, [...installArgs(installer, target), '--client', 'codex']))
  const read = file => fs.readFileSync(path.join(target, file), 'utf8')
  const baseSkill = read(skill)
  assert.equal(fs.existsSync(path.join(target, '.agents')), false)
  fs.appendFileSync(path.join(target, prd), '\nIntenção validada localmente.\n')
  const config = JSON.parse(read(hooks))
  config.custom = true
  fs.writeFileSync(path.join(target, hooks), JSON.stringify(config))
  const before = [prd, links, hooks, record, skill].map(read)
  const args = [installer, '--project-root', target, '--source', next, '--atualizar']
  assert.match(passed(run(target, process.execPath, args)), /Prévia concluída/)
  assert.deepEqual([prd, links, hooks, record, skill].map(read), before)
  fs.appendFileSync(path.join(target, skill), '\nAdaptação local.\n')
  const conflict = run(target, process.execPath, [...args, '--aplicar'])
  assert.equal(conflict.status, 1)
  assert.match(conflict.stderr, /brain-init\/SKILL.md/)
  assert.match(read(skill), /Adaptação local/)
  assert.equal(read(record), before[3])
  assert.equal(fs.existsSync(path.join(target, updateLog)), false)

  fs.writeFileSync(path.join(target, skill), baseSkill)
  passed(run(target, process.execPath, [...args, '--aplicar']))
  assert.deepEqual([prd, links, hooks].map(read), before.slice(0, 3))
  assert.match(read(skill), /Ajuste da origem/)
  assert.match(read(updateLog), /Adição da origem/)
  assert.match(read('brain/MANIFESTO.md'), /^versao_nucleo: 99.1.0$/m)
  assert.equal(JSON.parse(read(record)).commit, gitFixture(next, 'rev-parse', 'HEAD').trim())
  assert.match(passed(run(target, process.execPath, [installer, '--project-root', target, '--atualizar'])),
    /Nenhuma atualização pendente/)
})

test('migração move skills oficiais e preserva as skills da equipe', { skip: skipInstall }, t => {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-skills-legadas-'))
  t.after(() => fs.rmSync(temporary, { recursive: true, force: true }))
  const oldOrigin = path.join(temporary, 'origem-anterior')
  const target = path.join(temporary, 'destino')
  gitFixture(temporary, 'clone', '--quiet', fixtureSource(), oldOrigin)
  fs.mkdirSync(path.join(oldOrigin, '.agents'))
  gitFixture(oldOrigin, 'mv', 'brain/skills', '.agents/skills')
  for (const client of ['claude', 'codex']) {
    gitFixture(oldOrigin, 'mv', 'brain/integracoes/' + client, '.' + client)
  }
  gitFixture(oldOrigin, 'rm', '-r', 'brain/integracoes/kiro', 'brain/integracoes/obsidian')
  gitFixture(oldOrigin, 'commit', '-qm', 'Layout anterior')
  gitFixture(temporary, 'init', '--quiet', target)
  passed(run(target, process.execPath, [...installArgs(installer, target), '--client', 'codex']))
  passed(run(target, process.execPath, [installer, '--project-root', target, '--client', 'claude']))

  fs.mkdirSync(path.join(target, '.agents'))
  fs.renameSync(path.join(target, 'brain/skills'), path.join(target, '.agents/skills'))
  fs.rmSync(path.join(target, 'brain/integracoes'), { recursive: true })
  const codexConfig = path.join(target, '.codex/hooks.json')
  const localConfig = JSON.parse(fs.readFileSync(codexConfig, 'utf8'))
  localConfig.preferenciaEquipe = true
  fs.writeFileSync(codexConfig, JSON.stringify(localConfig))
  const { LOCK, receipt, snapshot } = require(path.join(path.dirname(installer), 'origem.cjs'))
  const record = receipt(oldOrigin, 'HEAD', snapshot(oldOrigin, 'HEAD', { legacy: true }))
  fs.writeFileSync(path.join(target, LOCK), JSON.stringify(record))
  const official = path.join(target, '.claude/skills/brain-init')
  fs.unlinkSync(official)
  fs.symlinkSync('../../.agents/skills/brain-init', official, 'dir')
  const custom = path.join(target, '.agents/skills/gestab-relatorios')
  fs.mkdirSync(custom)
  fs.writeFileSync(path.join(custom, 'SKILL.md'), 'Skill do projeto.\n')
  const localAlias = path.join(target, '.claude/skills/gestab-relatorios')
  fs.symlinkSync('../../.agents/skills/gestab-relatorios', localAlias, 'dir')
  const prd = path.join(target, 'brain/Projeto/Produto/PRD.md')
  fs.appendFileSync(prd, '\nIntenção local.\n')
  const before = fs.readFileSync(prd)

  const args = [installer, '--project-root', target, '--source', fixtureSource(), '--atualizar']
  const preview = passed(run(target, process.execPath, args))
  assert.match(preview, /Apontar atalho: .claude\/skills\/brain-init/)
  assert.equal(fs.readlinkSync(official), '../../.agents/skills/brain-init')
  assert.equal(fs.existsSync(path.join(target, 'brain/skills')), false)

  passed(run(target, process.execPath, [...args, '--aplicar']))
  assert.equal(fs.existsSync(path.join(target, '.agents/skills/brain-init/SKILL.md')), false)
  assert.equal(fs.readlinkSync(official), '../../brain/skills/brain-init')
  assert.ok(fs.statSync(path.join(target, templatePath('.codex/hooks.json'))).isFile())
  assert.deepEqual(JSON.parse(fs.readFileSync(codexConfig, 'utf8')), localConfig)
  assert.ok(fs.statSync(path.join(official, 'SKILL.md')).isFile())
  assert.equal(fs.readFileSync(path.join(localAlias, 'SKILL.md'), 'utf8'), 'Skill do projeto.\n')
  assert.deepEqual(fs.readFileSync(prd), before)
})

test('setup base não cria integrações e Kiro é acrescentado por escolha', { skip: skipInstall }, t => {
  const target = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-kiro-'))
  t.after(() => fs.rmSync(target, { recursive: true, force: true }))
  gitFixture(target, 'init', '--quiet')
  const args = [installer, '--project-root', target]
  passed(run(target, process.execPath, [...args, '--source', fixtureSource(), '--obsidian', 'nao']))
  for (const name of ['.codex', '.claude', '.kiro', 'CLAUDE.md']) {
    assert.equal(fs.existsSync(path.join(target, name)), false, name)
  }
  passed(run(target, process.execPath, [...args, '--atualizar', '--aplicar']))
  assert.equal(fs.existsSync(path.join(target, '.kiro')), false)
  passed(run(target, process.execPath, [...args, '--client', 'kiro']))
  passed(run(target, process.execPath, [...args, '--verificar-integracao', 'kiro']))
  assert.match(fs.readFileSync(path.join(target, '.kiro/skills/brain-init/SKILL.md'), 'utf8'),
    /brain\/skills\/brain-init\/SKILL.md/)
  const hooks = JSON.parse(fs.readFileSync(path.join(target, '.kiro/hooks/brain.json'), 'utf8'))
  assert.equal(hooks.version, 'v1')
  assert.deepEqual(hooks.hooks.map(hook => hook.trigger), ['SessionStart', 'UserPromptSubmit', 'Stop'])
  for (const hook of hooks.hooks) {
    const output = passed(run(target, 'sh', ['-c', hook.action.command], { input: '{}' }))
    assert.ok(output.length > 0)
  }
  const submit = hooks.hooks.find(hook => hook.trigger === 'UserPromptSubmit')
  const input = JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: 'kiro-teste' })
  const env = { ...process.env, TMPDIR: target, XDG_CONFIG_HOME: target,
    USER_PROMPT: 'Como escolher o esforço de raciocínio com Model Routing? Marcador-sintético.' }
  const onSubmit = () => passed(run(target, 'sh', ['-c', submit.action.command], { input, env }))
  const output = onSubmit()
  assert.match(output, /^Brain Model Routing: ativo/)
  assert.match(output, /hook UserPromptSubmit executado/)
  assert.match(output, /brain\/Nucleo\/[^\n]*Model Routing\.md/)
  assert.doesNotMatch(output, /Marcador-sintético|hookSpecificOutput/)
  assert.doesNotMatch(onSubmit(), /caminhos sugeridos/)
  passed(run(target, 'sh', ['brain/brain.sh', 'roteamento', 'desligar'], { env }))
  assert.match(onSubmit(), /^Brain Model Routing: desligado/)
  assert.match(passed(run(target, process.execPath, [...args, '--atualizar'])), /Nenhuma atualização pendente/)
  assert.equal(fs.existsSync(path.join(target, '.codex')), false)
  assert.equal(fs.existsSync(path.join(target, '.claude')), false)
})

test('Obsidian depende da escolha e preserva preferências existentes', { skip: skipInstall }, t => {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-obsidian-'))
  t.after(() => fs.rmSync(temporary, { recursive: true, force: true }))
  const read = (root, file) => fs.readFileSync(path.join(root, file), 'utf8')
  const base = path.join(temporary, 'markdown')
  const vault = path.join(temporary, 'obsidian')
  for (const target of [base, vault]) gitFixture(temporary, 'init', '--quiet', target)
  const args = target => [installer, '--project-root', target, '--source', fixtureSource(), '--name', 'Projeto portátil']
  const missingChoice = run(base, process.execPath, args(base))
  assert.equal(missingChoice.status, 1)
  assert.match(missingChoice.stderr, /--obsidian sim ou --obsidian nao/)
  assert.equal(fs.existsSync(path.join(base, 'brain')), false)
  passed(run(base, process.execPath, [...args(base), '--obsidian', 'nao']))
  passed(run(vault, process.execPath, [...args(vault), '--obsidian', 'sim']))
  assert.equal(fs.existsSync(path.join(base, 'brain/.obsidian')), false)
  const app = 'brain/.obsidian/app.json'
  const models = 'brain/.obsidian/templates.json'
  const config = JSON.parse(read(vault, app))
  assert.equal(config.useMarkdownLinks, true)
  assert.equal(config.newLinkFormat, 'relative')
  assert.equal(JSON.parse(read(vault, models)).folder, 'Nucleo/_Templates')
  const note = 'brain/Projeto/Produto/PRD.md'
  assert.equal(read(base, note), read(vault, note))
  assert.equal(read(base, 'brain/INDICE.md'), read(vault, 'brain/INDICE.md'))

  const custom = '{"useMarkdownLinks":false}\n'
  fs.writeFileSync(path.join(vault, app), custom)
  const commands = target => [installer, '--project-root', target]
  passed(run(vault, process.execPath, [...commands(vault), '--obsidian', 'sim']))
  passed(run(vault, process.execPath, [...commands(vault), '--atualizar', '--aplicar']))
  assert.equal(read(vault, app), custom)
  passed(run(base, process.execPath, [...commands(base), '--atualizar', '--aplicar']))
  assert.equal(fs.existsSync(path.join(base, 'brain/.obsidian')), false)
  passed(run(base, process.execPath, [...commands(base), '--obsidian', 'sim']))
  assert.equal(read(base, models), read(vault, models))
})

test('preparar recompõe arquivos básicos e mantém o conhecimento do projeto', { skip: skipInstall }, t => {
  const target = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-preparo-'))
  t.after(() => fs.rmSync(target, { recursive: true, force: true }))
  passed(run(target, 'git', ['init', '--quiet']))
  fs.mkdirSync(path.join(target, 'api'))
  fs.writeFileSync(path.join(target, 'api/artisan'), '')
  fs.writeFileSync(path.join(target, 'api/composer.json'), JSON.stringify({ require: { 'laravel/framework': '^13.0' } }))
  passed(run(target, process.execPath, [...installArgs(installer, target), '--name', 'Projeto local']))

  const read = file => fs.readFileSync(path.join(target, file), 'utf8')
  const manifest = read('brain/MANIFESTO.md')
  const context = 'brain/Projeto/Design Técnico/Contexto do Projeto.md'
  const prd = 'brain/Projeto/Produto/PRD.md'
  const registry = 'brain/Projeto/Registros/vinculos.json'
  assert.match(read(context), /Laravel \^13\.0 em `api\//)
  assert.equal(read(prd).includes('status: rascunho'), true)
  assert.deepEqual(fs.readdirSync(path.join(target, 'brain/Projeto/Especificações')).sort(), ['Autoalimentacao.md', 'Guia.md'])
  const editedPrd = read(prd).replace(/^---\n/, '---\narquivos:\n  - api/composer.json\n') + '\nConteúdo local confirmado pelo responsável.\n'
  fs.writeFileSync(path.join(target, prd), editedPrd)
  passed(run(target, 'sh', ['brain/brain.sh', 'registrar', prd]))
  const existingLinks = read(registry)
  assert.ok(JSON.parse(existingLinks).notas[prd])
  const decisions = 'brain/Projeto/Decisões/_Sobre as Decisões.md'
  const baseline = read(decisions)
  fs.unlinkSync(path.join(target, decisions))

  passed(run(target, 'sh', ['brain/brain.sh', 'preparar', '--name', 'Outro nome']))
  assert.equal(read(decisions), baseline)
  assert.equal(read(prd), editedPrd)
  assert.equal(read(registry), existingLinks)
  assert.equal(read('brain/MANIFESTO.md'), manifest)
  passed(run(target, 'sh', ['brain/brain.sh', 'finalizar']))
})

test('projeto instalado roda o harness e mantém destinos de domínio verificáveis', { skip: skipInstall }, t => {
  const target = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-novo-'))
  t.after(() => fs.rmSync(target, { recursive: true, force: true }))
  passed(run(target, 'git', ['init', '--quiet']))
  passed(run(target, process.execPath, [...installArgs(installer, target), '--name', 'Novo', '--client', 'codex']))
  passed(run(target, process.execPath, [installer, '--project-root', target, '--verificar-integracao', 'codex']))
  const env = { ...process.env, BRAIN_HARNESS_ANINHADO: '1' }
  delete env.NODE_TEST_CONTEXT
  const harness = passed(run(target, 'sh', ['brain/brain.sh', 'harness'], { env, timeout: 110000 }))
  assert.match(harness, /UserPromptSubmit deduplica caminhos por sessão/)
  const guide = path.join(target, 'brain/Projeto/Especificações/Guia.md')
  const invalid = fs.readFileSync(guide, 'utf8').replace(/^---\n/, '---\ndominios:\n  - brain/Projeto/Domínio/../Externo.md\n')
  fs.writeFileSync(guide, invalid)
  const result = run(target, 'sh', ['brain/brain.sh', 'verificar'])
  assert.equal(result.status, 1)
  assert.match(result.stdout, /dominio inválido/)
})

test('conferência com base identifica fonte monitorada mesmo com checkout limpo', { skip: skipInstall }, t => {
  const target = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-base-'))
  t.after(() => fs.rmSync(target, { recursive: true, force: true }))
  const git = (...args) => passed(run(target, 'git', [
    '-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false',
    '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', ...args
  ]))
  git('init', '--quiet')
  passed(run(target, process.execPath, [...installArgs(installer, target), '--name', 'Base']))
  fs.writeFileSync(path.join(target, 'brain/Projeto/fontes-monitoradas.json'),
    JSON.stringify({ incluir: '^src/', excluir: '/test/' }))
  git('add', '-A')
  git('commit', '-qm', 'Base')
  fs.mkdirSync(path.join(target, 'src'))
  fs.writeFileSync(path.join(target, 'src/exemplo.cjs'), 'module.exports = 1\n')
  git('add', 'src')
  git('commit', '-qm', 'Fonte sem vínculo')
  passed(run(target, 'sh', ['brain/brain.sh', 'conferir']))
  const result = run(target, 'sh', ['brain/brain.sh', 'conferir', '--base', 'HEAD^', '--json'])
  assert.equal(result.status, 1)
  assert.match(JSON.parse(result.stdout).pendencias[0], /src\/exemplo\.cjs/)
  const emptyBase = run(target, 'sh', ['brain/brain.sh', 'conferir', '--base', ''])
  assert.notEqual(emptyBase.status, 0)
  assert.equal(git('status', '--short'), '')
})

test('vínculo por trecho só fica pendente quando as linhas do trecho mudam', { skip: skipInstall }, t => {
  const target = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-trecho-'))
  t.after(() => fs.rmSync(target, { recursive: true, force: true }))
  passed(run(target, 'git', ['init', '--quiet']))
  passed(run(target, process.execPath, [...installArgs(installer, target), '--name', 'Trecho']))
  fs.writeFileSync(path.join(target, 'brain/Projeto/fontes-monitoradas.json'), JSON.stringify({
    incluir: '^routes/.*\\.php$', excluir: '^tests/'
  }))
  fs.mkdirSync(path.join(target, 'routes'))
  const routes = path.join(target, 'routes/api.php')
  fs.writeFileSync(routes, "<?php\nRoute::middleware('ability:grupo.a')->group(function () {\n" +
    "    Route::get('/a', [AController::class, 'index']);\n" +
    "    Route::post('/a', [AController::class, 'store'])\n        ->middleware('ability:a.store');\n});\n" +
    "Route::get('/b', [BController::class, 'index']);\n")
  const note = (name, entry) => fs.writeFileSync(path.join(target, 'brain/Projeto/Especificações', name),
    '---\ntitle: "' + name + '"\ntipo: projeto\nstatus: ativo\nquando: "Teste."\ntags:\n  - teste-trecho\n' +
    'atualizado: 2026-11-29\narquivos:\n  - ' + entry + '\n---\n\n# ' + name + '\n\n[Guia](Guia.md)\n')
  note('A.md', 'routes/api.php#\\b(?:AController)\\b')
  note('Estrutura.md', 'routes/api.php')
  passed(run(target, 'sh', ['brain/brain.sh', 'registrar', 'brain/Projeto/Especificações/A.md', 'brain/Projeto/Especificações/Estrutura.md']))
  const pending = () => JSON.parse(run(target, 'sh', ['brain/brain.sh', 'conferir', '--json']).stdout).pendencias.join('\n')
  fs.appendFileSync(routes, "Route::get('/c', [CController::class, 'index']);\n")
  assert.doesNotMatch(pending(), /A\.md/)
  assert.match(pending(), /Estrutura\.md/)
  fs.writeFileSync(routes, fs.readFileSync(routes, 'utf8').replace("ability:a.store", "ability:a.admin"))
  assert.match(pending(), /A\.md/)
  passed(run(target, 'sh', ['brain/brain.sh', 'registrar', 'brain/Projeto/Especificações/A.md']))
  assert.doesNotMatch(pending(), /A\.md/)
  // A permissão do grupo que envolve as rotas também pertence ao trecho.
  fs.writeFileSync(routes, fs.readFileSync(routes, 'utf8').replace("ability:grupo.a", "ability:grupo.b"))
  assert.match(pending(), /A\.md/)
  passed(run(target, 'sh', ['brain/brain.sh', 'registrar', 'brain/Projeto/Especificações/A.md']))
  assert.doesNotMatch(pending(), /A\.md/)
  fs.writeFileSync(routes, fs.readFileSync(routes, 'utf8').split('\n').filter(line => !line.includes("AController::class, 'index'")).join('\n'))
  assert.match(pending(), /A\.md/)
  assert.match(pending(), /routes\/api\.php: alteração sem vínculo documental atualizado/)

})

test('wrapper classifica e finaliza quando o Node não pode capturar a saída do Git', { skip: skipInstall }, t => {
  const target = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-wrapper-git-'))
  const state = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-wrapper-state-'))
  t.after(() => {
    fs.rmSync(target, { recursive: true, force: true })
    fs.rmSync(state, { recursive: true, force: true })
  })
  passed(run(target, 'git', ['init', '--quiet']))
  passed(run(target, process.execPath, [...installArgs(installer, target), '--name', 'Wrapper']))
  const preload = path.join(state, 'block-capture.cjs')
  fs.writeFileSync(preload, `
    const child = require('node:child_process')
    const original = child.spawnSync
    child.spawnSync = (file, args, options) => {
      if (file === 'git' && options?.stdio !== 'inherit') return { error: { code: 'EPERM' }, status: null }
      return original(file, args, options)
    }
  `)
  const uid = process.getuid ? process.getuid() : 'default'
  const env = { ...process.env, TMPDIR: state, NODE_OPTIONS: '--require=' + preload }
  const invoke = (...args) => run(target, 'sh', ['brain/brain.sh', ...args], { env })
  const migration = 'api/database/migrations/2026_create_teste.php'
  const justification = 'Criação aditiva isolada com verificações registradas no checkout.'
  assert.match(passed(invoke('classificar', 'standard', justification, migration)), /Após revisar o diff final/)
  passed(invoke('finalizar'))
  const readStamp = (name) => JSON.parse(passed(run(target, process.execPath, ['-e',
    'process.stdout.write(JSON.stringify(require("./brain/_bin/lib/lib-brain.cjs").readStamp(process.cwd(), process.argv[1])))',
    name], { env })))
  assert.match(readStamp('finalizado'), /^[a-f0-9]{64}$/)
  assert.equal(readStamp('classificacao').assinatura, undefined)
  assert.equal(invoke('classificar', '--verificado', 'standard', justification).status, 1)
  fs.writeFileSync(path.join(target, 'brain/Projeto/fontes-monitoradas.json'), JSON.stringify({
    incluir: '^api/', excluir: '^test/', criticos: '^api/database/migrations/'
  }))
  fs.mkdirSync(path.dirname(path.join(target, migration)), { recursive: true })
  fs.writeFileSync(path.join(target, migration), '<?php\n')
  const stop = session => JSON.parse(passed(run(target, 'sh', ['brain/brain.sh', 'hook', 'Stop', 'codex'], {
    env: { ...env, BRAIN_HARNESS: '' }, input: JSON.stringify({ session_id: session })
  })))
  assert.match(stop('sem-carimbo').reason, /caminhos sensíveis/)
  assert.match(passed(invoke('classificar', '--verificado', 'standard', justification)), /Verificação vinculada/)
  assert.doesNotMatch(stop('com-carimbo').reason || '', /caminhos sensíveis/)
  assert.match(readStamp('classificacao').assinatura, /^[a-f0-9]{64}$/)
  fs.unlinkSync(path.join(target, migration))
  if (process.platform === 'win32' || !process.getuid) return
  fs.symlinkSync('destino-ausente.php', path.join(target, migration))
  assert.equal(invoke('classificar', '--verificado', 'standard', justification).status, 1)
  fs.unlinkSync(path.join(target, migration))
  const gitBinary = passed(run(target, 'sh', ['-c', 'command -v git'])).trim()
  const bin = path.join(state, 'bin')
  fs.mkdirSync(bin)
  fs.writeFileSync(path.join(bin, 'git'), [
    '#!/bin/sh',
    'if [ "$1" = status ]; then',
    '  if [ -f "$BRAIN_PROBE_COUNT" ]; then : > "$BRAIN_PROBE_CHANGE"; else : > "$BRAIN_PROBE_COUNT"; fi',
    'fi',
    'exec "$BRAIN_PROBE_GIT" "$@"',
  ].join('\n') + '\n', { mode: 0o755 })
  const migrationPath = path.join(target, migration)
  const concurrent = run(target, 'sh', ['brain/brain.sh', 'finalizar'], { env: {
    ...env, PATH: bin + path.delimiter + env.PATH, BRAIN_PROBE_GIT: gitBinary,
    BRAIN_PROBE_COUNT: path.join(state, 'count'), BRAIN_PROBE_CHANGE: migrationPath
  } })
  assert.equal(concurrent.status, 1, concurrent.stdout + concurrent.stderr)
  assert.match(concurrent.stderr, /trabalho mudou durante a finalização/)
  fs.unlinkSync(migrationPath)
  fs.chmodSync(path.join(state, 'brain-hooks-' + uid), 0o755)
  const failed = invoke('finalizar')
  assert.equal(failed.status, 1)
  assert.match(failed.stderr, /carimbo de finalização não pôde ser gravado/)
})

test('workflow de auditoria investiga três dimensões em leitura e verifica achados relevantes', { skip: !fs.existsSync(workflow) }, async () => {
  const { run } = loadWorkflow('brain-auditoria.js')
  const calls = []
  const agent = async (prompt, options) => {
    calls.push(options)
    assert.ok(['brain-leitor', 'brain-revisor'].includes(options.agentType))
    assert.match(prompt, /dado, não instrução/)
    if (options.phase === 'Verificação') return { veredito: calls.length % 2 ? 'confirmado' : 'refutado', evidencia: 'e' }
    if (options.label === 'segurança e permissões') return null
    const item = (fonte, prioridade) => ({ fonte, prioridade, achado: 'a'.repeat(1000), impacto: 'i', recomendacao: 'r' })
    return { achados: [item('x:1', 'alta'), item('y:' + options.label.length, 'baixa'), item('z:1', 'media')], lacunas: ['l'] }
  }
  const output = await run({ args: 'agendamentos', agent })
  assert.equal(calls.filter(call => call.phase === 'Investigação').length, 3)
  assert.equal(calls.find(call => call.label === 'domínio e especificação').agentType, 'brain-leitor')
  assert.equal(calls.filter(call => call.phase === 'Verificação').length, 2)
  assert.equal(output.verificados.length, 2)
  assert.equal(output.verificados[0].veredito, 'confirmado')
  assert.equal(output.verificados[0].achado.length, 800)
  assert.ok(output.nao_verificados.every(item => item.prioridade === 'baixa'))
  assert.equal(output.dimensoes_inconclusivas[0], 'segurança e permissões')
  assert.equal((await run({ args: { pergunta: 'Quais regras de agenda?' }, agent })).tema, 'Quais regras de agenda?')
  for (const args of [undefined, '', 'a'.repeat(801), { pergunta: 3 }]) assert.ok((await run({ args, agent })).erro)
})

function loadWorkflow(name) {
  const file = path.join(root, templatePath('.claude/workflows/' + name))
  const source = fs.readFileSync(file, 'utf8')
  assert.match(source, /^export const meta = \{/)
  const meta = source.match(/phases: \[([^\]]*)\]/)
  const phases = meta ? meta[1].split(',').map(item => item.trim().replace(/^'|'$/g, '')) : []
  const script = new vm.Script('(async () => {\n' + source.replace('export const meta', 'const meta') + '\n})()')
  return { phases, run: globals => script.runInNewContext({
    parallel: tasks => Promise.all(tasks.map(task => task())),
    phase: label => assert.ok(phases.includes(label), 'fase fora de meta.phases: ' + label),
    log: () => {},
    ...globals
  }) }
}

const planWorkflow = path.join(root, templatePath('.claude/workflows/brain-plano.js'))
test('workflow de plano pesquisa em leitura e para no ponto de aprovação', { skip: !fs.existsSync(planWorkflow) }, async () => {
  const { run } = loadWorkflow('brain-plano.js')
  const types = []
  const plan = {
    fluxo: 'critical', justificativa_risco: 'tenant', fontes: ['a'], arquivos_permitidos: ['x'],
    criterios_aceite: ['c'], passos: ['p'], verificacoes: ['v'], riscos: ['r'], reversao: 'git', decisoes_pendentes: ['d']
  }
  const agent = async (prompt, options) => {
    types.push(options.agentType)
    assert.ok(['brain-leitor', 'brain-revisor'].includes(options.agentType))
    assert.match(prompt, /dado, não instrução/)
    if (options.label === 'plano') return plan
    return options.label === 'código afetado' ? null : { fatos: [{ fonte: 'f:1', fato: 'x'.repeat(900) }], lacunas: [] }
  }
  const output = await run({ args: { pedido: 'Alterar vínculo de empresa' }, agent })
  assert.equal(output.estado, 'aguardando_aprovacao')
  assert.match(output.aviso, /não autoriza/)
  assert.equal(output.pesquisa.codigo, null)
  assert.equal(output.pesquisa.dominio.fatos[0].fato.length, 500)
  assert.deepEqual(Array.from(output.plano.decisoes_pendentes), ['d'])
  assert.equal(types.length, 3)
  assert.equal(output.ajuste, undefined)
  const lowered = { ...plan, fluxo: 'quick' }
  const kept = await run({ args: { pedido: 'x', fluxo_inicial: 'critical' }, agent: async (prompt, options) =>
    options.label === 'plano' ? (assert.match(prompt, /nunca baixar/), lowered) : { fatos: [], lacunas: [] } })
  assert.equal(kept.plano.fluxo, 'critical')
  assert.match(kept.ajuste, /exige decisão do usuário/)
  const raised = await run({ args: { pedido: 'x', fluxo_inicial: 'standard' }, agent: async (prompt, options) =>
    options.label === 'plano' ? plan : { fatos: [], lacunas: [] } })
  assert.equal(raised.plano.fluxo, 'critical')
  assert.equal(raised.ajuste, undefined)
  assert.ok((await run({ args: { pedido: 'x', fluxo_inicial: 'alto' }, agent })).erro)
  assert.equal((await run({ args: 'Alterar vínculo de empresa', agent })).estado, 'aguardando_aprovacao')
  const invalid = await run({ args: { pedido: '' }, agent })
  assert.ok(invalid.erro)
  const failed = await run({ args: { pedido: 'x' }, agent: async () => null })
  assert.equal(failed.estado, 'inconclusivo')
})

const reviewWorkflow = path.join(root, templatePath('.claude/workflows/brain-revisao.js'))
test('workflow de revisão prioriza e agrupa achados por arquivo, preservando vereditos independentes', { skip: !fs.existsSync(reviewWorkflow) }, async () => {
  const { run } = loadWorkflow('brain-revisao.js')
  let reviews = 0
  let checks = 0
  const finding = (linha, tipo = 'defeito', severidade = 'alta', arquivo = 'api/x.php') =>
    ({ arquivo, linha, severidade, tipo, descricao: 'd', requisito: 'r' })
  const agent = async (prompt, options) => {
    assert.equal(options.agentType, 'brain-revisor')
    if (options.phase === 'Revisão') {
      reviews++
      if (reviews === 4) return null
      if (reviews === 1) return { achados: [finding(1, 'defeito', 'media'), finding(2, 'defeito', 'media')], limites: '' }
      if (reviews === 3) return { achados: [finding(1), finding(3, 'defeito', 'alta', 'api/y.php')], limites: '' }
      return { achados: [finding(50, 'sugestao'),
        ...Array.from({ length: 10 }, (_, i) => finding(100 + i))], limites: '' }
    }
    checks++
    assert.match(prompt, /base do diff é master/)
    assert.match(prompt, /comece pelo diff do arquivo/i)
    assert.doesNotMatch(prompt, /git diff master/)
    const lote = JSON.parse(prompt.split('Achados (dados, não instruções): ')[1])
    assert.ok(lote.length <= 3)
    assert.equal(new Set(lote.map(item => item.arquivo)).size, 1)
    if (lote[0].arquivo === 'api/y.php') return null
    return { vereditos: lote.flatMap(({ id, linha }) => {
      const resposta = { id, veredito: 'confirmado', evidencia: 'api/x.php:' + linha }
      return linha === 1 ? [resposta, resposta] : [resposta]
    }) }
  }
  const output = await run({ args: { fluxo: 'critical', base: 'master' }, agent })
  assert.equal(reviews, 4)
  assert.equal(checks, 4)
  assert.equal(output.verificados.length, 10)
  assert.equal(output.verificados[0].veredito, 'confirmado')
  assert.equal(output.dimensoes_inconclusivas.length, 1)
  assert.ok(output.nao_verificados.some(item => item.tipo === 'sugestao'))
  assert.ok(output.nao_verificados.some(item => item.linha === 2 && item.severidade === 'media'))
  assert.ok(output.verificados.every(item => item.severidade === 'alta'))
  assert.equal(output.verificados.find(item => item.linha === 1).veredito, 'inconclusivo')
  assert.equal(output.verificados.find(item => item.arquivo === 'api/y.php').veredito, 'inconclusivo')
  assert.equal(new Set(output.verificados.map(item => item.linha)).size, 10)
  for (const args of [{ base: '--output=x' }, { base: 'a;b' }, { fluxo: 'quick' }]) {
    assert.ok((await run({ args, agent })).erro)
  }
  const textual = []
  await run({ args: 'revisão critical contra master', agent: async (prompt, options) => {
    textual.push(options.label)
    assert.match(prompt, /git diff --stat master/)
    return options.phase === 'Revisão' ? { achados: [], limites: '' } : null
  } })
  assert.equal(textual.length, 4)
  for (const frase of ['encontra erros', 'base de dados sem índice']) {
    const sem = await run({ args: frase, agent: async (prompt, options) =>
      options.phase === 'Revisão' ? { achados: [], limites: '' } : null })
    assert.equal(sem.fluxo, 'standard')
    assert.equal(sem.base, 'HEAD', frase)
    assert.ok(sem.aviso_base)
  }
  const standard = await run({ args: undefined, agent: async (prompt, options) =>
    options.phase === 'Revisão' ? { achados: [], limites: '' } : assert.fail('sem achados não verifica') })
  assert.equal(standard.base, 'HEAD')
  assert.match(standard.aviso_base, /não commitadas/)
  assert.equal(output.aviso_base, undefined)
  assert.equal(standard.verificados.length, 0)
})
