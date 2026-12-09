// O QUE É: harness de engenharia do Brain, a verificação determinística local.
// O QUE FAZ: confere whitespace do diff (staged, não staged, arquivos novos e,
// com --base, a branch inteira), a sintaxe do brain.sh, de todos os utilitários
// de brain/_bin e do instalador, a estrutura documental e os contratos de
// brain/_bin/testes e as avaliações locais do Projeto, quando presentes. Ao passar,
// grava um carimbo local que o hook Stop consulta.
// QUEM USA: o agente ao mudar a infraestrutura do Brain e o hook Stop.
// COMO USAR: `./brain/brain.sh harness [--base REF]`. O wrapper serializa com a
// manutenção. Sem rede e sem mutação deliberada; não executa testes da aplicação.
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const { readSnapshot, workState, writeStamp } = require('../lib/lib-brain.cjs')
const ROOT = path.resolve(__dirname, '../../..')
const BIN = path.join(__dirname, '..')
// Contratos aninhados acionam hooks em repositórios temporários; evita harness recursivo.
process.env.BRAIN_HARNESS = '1'
const args = process.argv.slice(2)
if (args.length && (args.length !== 2 || args[0] !== '--base' || !args[1] || args[1].startsWith('-'))) {
  console.error('Uso: ./brain/brain.sh harness [--base REF]')
  process.exit(1)
}
// Todos os utilitários da máquina, em qualquer pasta de brain/_bin.
const machine = fs.readdirSync(BIN, { recursive: true }).map(file => String(file).split(path.sep).join('/'))
  .filter(file => file.endsWith('.cjs')).sort()
const syntaxChecks = machine.map(file => ['sintaxe ' + file, process.execPath, ['--check', path.join(BIN, file)]])
const contracts = machine.filter(file => file.startsWith('testes/') && file.endsWith('.test.cjs'))
  .map(file => path.join(BIN, file))
for (const file of ['brain/Projeto/avaliar-recuperacao.test.cjs', 'brain/Projeto/Avaliacoes/avaliacoes.test.cjs']) {
  const projectContract = path.join(ROOT, file)
  if (fs.existsSync(projectContract)) contracts.push(projectContract)
}
for (const script of ['instalar.cjs', 'origem.cjs']) {
  const file = '.agents/skills/brain-setup/scripts/' + script
  if (fs.existsSync(path.join(ROOT, file))) syntaxChecks.push(['sintaxe ' + script, process.execPath, ['--check', file]])
}

const checks = [
  ['diff não staged', 'git', ['diff', '--check']],
  ['diff staged', 'git', ['diff', '--cached', '--check']],
  ['sintaxe do ponto de entrada', 'sh', ['-n', 'brain/brain.sh']],
  ...syntaxChecks,
  ['estrutura documental', process.execPath, [path.join(__dirname, 'verificar.cjs')]],
  ['contratos da infraestrutura', process.execPath, ['--test', ...contracts]]
]
if (args.length) {
  const ref = spawnSync('git', ['rev-parse', '--verify', args[1] + '^{commit}'], { cwd: ROOT, encoding: 'utf8', timeout: 30000 })
  if (ref.error || ref.status !== 0 || !/^[a-f0-9]{40,64}$/.test((ref.stdout || '').trim())) {
    console.error('Base inválida ou Git indisponível.')
    process.exit(1)
  }
  checks.unshift(['diff da branch', 'git', ['diff', '--check', ref.stdout.trim() + '...HEAD']])
}
// O diff normal ignora novos arquivos até serem adicionados ao índice.
const snapshot = fs.readFileSync(0)
const work = workState(ROOT, snapshot)
const { files } = readSnapshot(snapshot)
const infrastructure = /^(?:brain\/|(?:AGENTS|CLAUDE)\.md$|\.(?:agents|claude|codex|devin)\/)/
for (const [file, entries] of files) {
  if (!infrastructure.test(file) || !entries.some(entry => entry.metadata === '?')) continue
  if (!fs.lstatSync(path.join(ROOT, file)).isFile()) continue
  // --no-index acrescenta o código 1 para diferenças mesmo com --check.
  checks.push(['whitespace de ' + file, 'git', ['diff', '--no-index', '--check', '--', '/dev/null', file], [0, 1]])
}
let failed = false
for (const [label, executable, argv, expected = [0]] of checks) {
  console.log('\n[Brain harness] ' + label)
  const result = spawnSync(executable, argv, { cwd: ROOT, stdio: 'inherit', timeout: 120000 })
  const ok = !result.error && expected.includes(result.status)
  console.log(label + ': ' + (ok ? 'PASSOU' : result.error ? 'NÃO CONCLUÍDO: ' + result.error.code : 'FALHOU'))
  if (!ok) failed = true
}
console.log('Escopo: Brain e diff. Testes de produto, deriva e revisão semântica não incluídos; use finalizar e verificações apropriadas.')
if (!failed && !writeStamp(ROOT, 'harness', work.signature)) {
  console.error('Harness passou, mas o carimbo não pôde ser gravado.')
  failed = true
}
process.exitCode = failed ? 1 : 0
