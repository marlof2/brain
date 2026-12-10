'use strict'
// Testes do gerador: node --test brain/_bin/testes/gerar-mcp.test.cjs (sem dependências).
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { spawnSync } = require('child_process')
const SETUP = path.resolve(__dirname, '../../skills/brain-setup')
const SCRIPT = path.join(SETUP, 'scripts', 'gerar-mcp.cjs')
const MODELO = path.join(SETUP, 'assets', 'mcp-modelo')
const { gerar, ErroUso } = require(SCRIPT)

const ESPERADOS = [
  '.env.example',
  '.gitignore',
  'README.md',
  'package.json',
  'smoke-test.mjs',
  'src/config.ts',
  'src/contract-tools.ts',
  'src/data-tools.ts',
  'src/index.ts',
  'src/spec.ts',
  'src/tools.ts',
  'tsconfig.json',
]

function projetoTemporario() {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'gerar-mcp-'))
  fs.mkdirSync(path.join(raiz, 'docs'))
  fs.writeFileSync(path.join(raiz, 'docs', 'openapi.json'), '{"openapi":"3.0.0","paths":{}}')
  return raiz
}

function limpar(dir) {
  fs.rmSync(dir, { recursive: true, force: true })
}

function arquivosDe(dir, base = '') {
  const out = []
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${e.name}` : e.name
    if (e.isDirectory()) out.push(...arquivosDe(path.join(dir, e.name), rel))
    else out.push(rel)
  }
  return out.sort()
}

test('gera os arquivos esperados, sem .env, dist ou node_modules', (t) => {
  const raiz = projetoTemporario()
  t.after(() => limpar(raiz))
  const r = gerar({ raiz, destino: 'mcp', nome: 'meu-mcp', regras: 'docs/regras.md', auth: 'docs/auth.md' })
  const arquivos = arquivosDe(path.join(raiz, 'mcp'))
  assert.deepEqual(arquivos, [...ESPERADOS].sort())
  assert.deepEqual([...r.arquivos].sort(), [...ESPERADOS].sort())
  assert.ok(!arquivos.includes('.env'))
  assert.ok(!fs.existsSync(path.join(raiz, 'mcp', 'dist')))
  assert.ok(!fs.existsSync(path.join(raiz, 'mcp', 'node_modules')))
})

test('substitui todos os placeholders e grava os valores informados', (t) => {
  const raiz = projetoTemporario()
  t.after(() => limpar(raiz))
  gerar({ raiz, destino: 'tools/mcp', nome: 'meu-mcp', openapi: 'docs/openapi.json', regras: 'docs/regras.md', auth: 'docs/auth.md' })
  const dir = path.join(raiz, 'tools', 'mcp')
  for (const rel of arquivosDe(dir)) {
    assert.ok(!/\{\{[A-Z_]+\}\}/.test(fs.readFileSync(path.join(dir, rel), 'utf8')), `placeholder sobrando em ${rel}`)
  }
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'))
  assert.equal(pkg.name, 'meu-mcp')
  assert.equal(pkg.bin['meu-mcp'], 'dist/index.js')
  assert.deepEqual(Object.keys(pkg.dependencies).sort(), ['@modelcontextprotocol/sdk', 'dotenv', 'yaml'])
  for (const v of Object.values({ ...pkg.dependencies, ...pkg.devDependencies })) assert.match(v, /^\d+\.\d+\.\d+$/, 'versão deve ser fixa')

  const envEx = fs.readFileSync(path.join(dir, '.env.example'), 'utf8')
  assert.match(envEx, /^OPENAPI_FILE=docs\/openapi\.json$/m)
  assert.match(envEx, /^BUSINESS_RULES_FILE=docs\/regras\.md$/m)
  assert.match(envEx, /^AUTH_CONTRACT_FILE=docs\/auth\.md$/m)

  const config = fs.readFileSync(path.join(dir, 'src', 'config.ts'), 'utf8')
  assert.ok(config.includes('resolve(__dirname, "..", "../..")'), 'raiz relativa a tools/mcp deve ser ../..')
  const readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8')
  assert.ok(readme.includes('tools/mcp') && readme.includes('meu-mcp') && readme.includes('`docs/regras.md`'))
  assert.equal(fs.readFileSync(path.join(dir, '.gitignore'), 'utf8').split('\n').filter(Boolean).slice(0, 3).join(','), 'node_modules/,dist/,.env')
})

test('ponto de extensão de dados existe e não registra ferramenta', (t) => {
  const raiz = projetoTemporario()
  t.after(() => limpar(raiz))
  gerar({ raiz, destino: 'mcp', nome: 'x-mcp' })
  const dados = fs.readFileSync(path.join(raiz, 'mcp', 'src', 'data-tools.ts'), 'utf8')
  assert.ok(dados.includes('export function registerDataTools'))
  assert.ok(!dados.includes('registry.add({\n'))
  const index = fs.readFileSync(path.join(raiz, 'mcp', 'src', 'index.ts'), 'utf8')
  assert.ok(!/express|ngrok|StreamableHTTP/.test(index), 'somente stdio')
})

test('recusa destino que já existe e não altera nada', (t) => {
  const raiz = projetoTemporario()
  t.after(() => limpar(raiz))
  fs.mkdirSync(path.join(raiz, 'mcp'))
  fs.writeFileSync(path.join(raiz, 'mcp', 'meu.txt'), 'original')
  assert.throws(() => gerar({ raiz, destino: 'mcp' }), (e) => e instanceof ErroUso && /já existe/.test(e.message))
  assert.deepEqual(arquivosDe(path.join(raiz, 'mcp')), ['meu.txt'])
  assert.equal(fs.readFileSync(path.join(raiz, 'mcp', 'meu.txt'), 'utf8'), 'original')

  // pasta vazia também é recusada (não há opção de sobrescrever)
  fs.mkdirSync(path.join(raiz, 'vazio'))
  assert.throws(() => gerar({ raiz, destino: 'vazio' }), /já existe/)
  // segunda geração no mesmo destino
  gerar({ raiz, destino: 'novo' })
  assert.throws(() => gerar({ raiz, destino: 'novo' }), /já existe/)
})

test('recusa destino fora da raiz, a própria raiz, brain/ e .git/', (t) => {
  const raiz = projetoTemporario()
  t.after(() => limpar(raiz))
  const fora = path.join(path.dirname(raiz), `${path.basename(raiz)}-fora`)
  t.after(() => limpar(fora))
  for (const destino of ['../fora', fora, '.', '', 'a/../../x', 'brain/mcp', '.git/mcp']) {
    assert.throws(() => gerar({ raiz, destino }), ErroUso, `deveria recusar: "${destino}"`)
  }
  assert.ok(!fs.existsSync(fora))
  assert.ok(!fs.existsSync(path.join(path.dirname(raiz), 'fora')))
})

test('recusa destino que passa por link simbólico para fora da raiz', (t) => {
  const raiz = projetoTemporario()
  const alvo = fs.mkdtempSync(path.join(os.tmpdir(), 'gerar-mcp-alvo-'))
  t.after(() => { limpar(raiz); limpar(alvo) })
  fs.symlinkSync(alvo, path.join(raiz, 'link'))
  assert.throws(() => gerar({ raiz, destino: 'link/mcp' }), /link simbólico/)
  assert.deepEqual(fs.readdirSync(alvo), [])
})

test('valida nome e caminhos de documentos', (t) => {
  const raiz = projetoTemporario()
  t.after(() => limpar(raiz))
  for (const nome of ['Nome com espaço', '../x', '-ruim', 'a"b', '']) {
    assert.throws(() => gerar({ raiz, destino: 'm1', nome }), ErroUso, `nome: ${nome}`)
  }
  assert.throws(() => gerar({ raiz, destino: 'm2', openapi: '../fora.json' }), /fora da raiz/)
  assert.throws(() => gerar({ raiz, destino: 'm3', regras: '.env' }), /\.env/)
  assert.throws(() => gerar({ raiz, destino: 'm4', auth: 'docs/x".md' }), /caracteres não permitidos/)
  assert.throws(() => gerar({ raiz, destino: 'm5', openapi: 'docs/{{NOME}}.json' }), /caracteres não permitidos/)
  assert.ok(!fs.existsSync(path.join(raiz, 'm1')) && !fs.existsSync(path.join(raiz, 'm5')))
})

test('CLI: gera, imprime próximos passos e recusa segunda execução e destino fora da raiz', (t) => {
  const raiz = projetoTemporario()
  t.after(() => limpar(raiz))
  const setup = path.join(raiz, 'brain', 'skills', 'brain-setup')
  const script = path.join(setup, 'scripts', 'gerar-mcp.cjs')
  fs.cpSync(MODELO, path.join(setup, 'assets', 'mcp-modelo'), { recursive: true })
  fs.mkdirSync(path.dirname(script), { recursive: true })
  fs.copyFileSync(SCRIPT, script)
  const rodar = (...args) => spawnSync(process.execPath, [script, ...args], { cwd: raiz, encoding: 'utf8' })

  const ok = rodar('--destino', 'mcp', '--nome', 'cli-mcp', '--regras', 'docs/business-rules.md')
  assert.equal(ok.status, 0, ok.stderr)
  assert.match(ok.stdout, /Próximos passos/)
  assert.match(ok.stdout, /npm install/)
  assert.ok(fs.existsSync(path.join(raiz, 'mcp', 'package.json')))
  assert.ok(!fs.existsSync(path.join(raiz, 'mcp', '.env')))
  assert.match(ok.stderr, /ainda não existe/) // aviso: regras ainda ausente

  const dup = rodar('--destino', 'mcp')
  assert.notEqual(dup.status, 0)
  assert.match(dup.stderr, /já existe/)

  const fora = rodar('--destino', '../escapou')
  assert.notEqual(fora.status, 0)
  assert.match(fora.stderr, /fora da raiz/)
  assert.ok(!fs.existsSync(path.join(path.dirname(raiz), 'escapou')))

  const desconhecida = rodar('--forcar')
  assert.notEqual(desconhecida.status, 0)
  assert.match(desconhecida.stderr, /Opção desconhecida/)
})

test('modelo e gerador não carregam termos específicos de um projeto', () => {
  const proibido = /hge|sanctum|laravel|cpf/i
  const arquivos = [SCRIPT]
  const pilha = [MODELO]
  while (pilha.length) {
    const d = pilha.pop()
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name)
      if (e.isDirectory()) pilha.push(p)
      else arquivos.push(p)
    }
  }
  for (const a of arquivos) assert.ok(!proibido.test(fs.readFileSync(a, 'utf8')), `termo proibido em ${a}`)
})

test('smoke gerado contém os casos negativos dos limites do servidor', (t) => {
  const raiz = projetoTemporario()
  t.after(() => limpar(raiz))
  gerar({ raiz, destino: 'tools/mcp', nome: 'x-mcp' })
  const smoke = fs.readFileSync(path.join(raiz, 'tools', 'mcp', 'smoke-test.mjs'), 'utf8')
  const casos = [
    'BUSINESS_RULES_FILE=.env recusado',
    'caminho com ../ que sai da raiz recusado',
    'caminho absoluto fora da raiz recusado',
    'symlink para fora da raiz recusado',
    '$ref circular marcado x-circular',
    '$ref inexistente marcado x-unresolved',
    'cadeia profunda de $ref marcada x-truncated',
    'resposta grande truncada no limite',
  ]
  for (const c of casos) assert.ok(smoke.includes(c), `caso ausente no smoke: ${c}`)
  assert.ok(smoke.includes('resolve(serverDir, "../..")'), 'raiz do projeto deve refletir o destino')
  assert.ok(!/\{\{[A-Z_]+\}\}/.test(smoke))
  assert.match(fs.readFileSync(path.join(raiz, 'tools', 'mcp', '.gitignore'), 'utf8'), /^\.smoke-\*\/$/m)
  const pkg = JSON.parse(fs.readFileSync(path.join(raiz, 'tools', 'mcp', 'package.json'), 'utf8'))
  assert.equal(pkg.scripts.smoke, 'node smoke-test.mjs')
})

test('aceita caminhos com letras e números Unicode e recusa caracteres perigosos', (t) => {
  const raiz = projetoTemporario()
  t.after(() => limpar(raiz))
  gerar({ raiz, destino: 'mcp', nome: 'u-mcp', auth: 'brain/Projeto/Especificações/Auth.md', regras: 'docs/regras-ação 2.md' })
  const dir = path.join(raiz, 'mcp')
  assert.match(fs.readFileSync(path.join(dir, '.env.example'), 'utf8'), /^AUTH_CONTRACT_FILE=brain\/Projeto\/Especificações\/Auth\.md$/m)
  const ts = fs.readFileSync(path.join(dir, 'src', 'config.ts'), 'utf8')
  assert.ok(ts.includes('env("AUTH_CONTRACT_FILE", "brain/Projeto/Especificações/Auth.md")'))
  JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'))
  const nfd = 'docs/Especificac\u0327o\u0303es.md' // acento decomposto
  gerar({ raiz, destino: 'mcp2', openapi: nfd })
  for (const ruim of ['docs/a$b.md', 'docs/a{b.md', 'docs/a}b.md', 'docs/a`b.md', "docs/a'b.md", 'docs/a\\b.md', 'docs/a\nb.md']) {
    assert.throws(() => gerar({ raiz, destino: 'mcp3', auth: ruim }), ErroUso, `deveria recusar ${JSON.stringify(ruim)}`)
  }
})
