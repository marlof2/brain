#!/usr/bin/env node
// Gerador do servidor MCP de contrato da API.
//
// Cria, na raiz do projeto que contém o Brain, uma pasta (padrão: mcp/) com um servidor
// MCP stdio em Node/TypeScript a partir dos modelos em brain-setup/assets/mcp-modelo/.
// Sem dependências. Recusa escrever se o destino já existir.
//
// Uso: node brain/skills/brain-setup/scripts/gerar-mcp.cjs [--destino mcp] [--nome <nome>]
//        [--openapi docs/openapi.json] [--regras docs/business-rules.md] [--auth <arquivo.md>]
'use strict'

const fs = require('fs')
const path = require('path')

const RAIZ_PADRAO = path.resolve(__dirname, '../../../..')
const MODELO_DIR = path.resolve(__dirname, '../assets/mcp-modelo')
const EXT_MODELO = '.modelo'
// Arquivos cujo nome gerado difere do nome no modelo (sem o .modelo).
const RENOMEAR = { 'env.example': '.env.example', gitignore: '.gitignore' }

class ErroUso extends Error {}

const ENV_RE = /^\.env(\.|$)/i
const NOME_RE = /^[a-z0-9][a-z0-9._-]*$/i
// Valores são inseridos em TypeScript, .env.example, JSON e markdown: só caracteres seguros.
// Letras, marcas combinantes (acento decomposto) e números Unicode são aceitos; ficam de fora aspas,
// $, {, }, \, crase e quebras de linha.
const CAMINHO_RE = /^[\p{L}\p{M}\p{N}_@%+=,.\-/ ]+$/u

function ajuda() {
  return [
    'Uso: node brain/skills/brain-setup/scripts/gerar-mcp.cjs [opções]',
    '',
    '  --destino <pasta>    pasta a criar, relativa à raiz do projeto (padrão: mcp)',
    '  --nome <nome>        nome do servidor/pacote (padrão: <pasta-do-projeto>-mcp)',
    '  --openapi <arquivo>  spec OpenAPI .json/.yaml (padrão: docs/openapi.json)',
    '  --regras <arquivo>   markdown de regras de negócio (opcional)',
    '  --auth <arquivo>     markdown do contrato de autenticação (opcional)',
    '',
    'Recusa destino que já existe ou que fica fora da raiz do projeto.',
  ].join('\n')
}

function lerArgs(argv) {
  const permitidas = ['destino', 'nome', 'openapi', 'regras', 'auth']
  const out = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--ajuda' || a === '-h' || a === '--help') {
      out.ajuda = true
      continue
    }
    const m = /^--([a-z]+)(?:=(.*))?$/.exec(a)
    if (!m || !permitidas.includes(m[1])) throw new ErroUso(`Opção desconhecida: ${a}`)
    let valor = m[2]
    if (valor === undefined) {
      valor = argv[++i]
      if (valor === undefined || valor.startsWith('--')) throw new ErroUso(`A opção --${m[1]} exige um valor.`)
    }
    out[m[1]] = valor
  }
  return out
}

function dentro(raiz, alvo) {
  const rel = path.relative(raiz, alvo)
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))
}

const posix = (p) => p.split(path.sep).join('/')

/** Normaliza um caminho de arquivo (spec/regras/auth) relativo à raiz; recusa fora da raiz e .env*. */
function caminhoRelativo(raiz, valor, rotulo) {
  const abs = path.resolve(raiz, valor)
  if (!dentro(raiz, abs) || abs === raiz) throw new ErroUso(`--${rotulo}: caminho fora da raiz do projeto: ${valor}`)
  const rel = posix(path.relative(raiz, abs))
  if (ENV_RE.test(path.basename(rel))) throw new ErroUso(`--${rotulo}: arquivos .env não podem ser documento.`)
  if (!CAMINHO_RE.test(rel) || rel.includes('{{')) throw new ErroUso(`--${rotulo}: o caminho tem caracteres não permitidos: ${valor}`)
  return rel
}

function nomePadrao(raiz) {
  const base = path.basename(raiz).toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^[^a-z0-9]+/, '').replace(/-+$/, '')
  return `${base || 'projeto'}-mcp`
}

/** Menor ancestral existente de `alvo` (para validar links simbólicos no caminho). */
function ancestralExistente(alvo) {
  let atual = alvo
  while (!fs.existsSync(atual)) atual = path.dirname(atual)
  return atual
}

function planejar(opcoes) {
  const raiz = path.resolve(opcoes.raiz || RAIZ_PADRAO)
  const destinoArg = opcoes.destino === undefined ? 'mcp' : opcoes.destino
  if (typeof destinoArg !== 'string' || !destinoArg.trim()) throw new ErroUso('--destino vazio.')

  const destino = path.resolve(raiz, destinoArg)
  if (!dentro(raiz, destino) || destino === raiz) throw new ErroUso(`Destino fora da raiz do projeto (${raiz}): ${destinoArg}`)
  const rel = posix(path.relative(raiz, destino))
  if (!CAMINHO_RE.test(rel) || rel.includes('{{')) throw new ErroUso(`O destino tem caracteres não permitidos: ${destinoArg}`)
  if (/^(?:brain|\.git)(?:\/|$)/i.test(rel)) throw new ErroUso('O destino não pode ficar dentro de brain/ ou .git/.')

  // Link simbólico num ancestral pode levar a escrita para fora da raiz.
  if (!dentro(fs.realpathSync(raiz), fs.realpathSync(ancestralExistente(destino)))) {
    throw new ErroUso('O destino passa por um link simbólico que sai da raiz do projeto.')
  }
  try {
    fs.lstatSync(destino)
    throw new ErroUso(`O destino já existe: ${rel}. Nada foi escrito; escolha outro --destino.`)
  } catch (e) {
    if (e instanceof ErroUso) throw e
    if (e.code !== 'ENOENT') throw e
  }

  const nome = opcoes.nome === undefined ? nomePadrao(raiz) : opcoes.nome
  if (!NOME_RE.test(nome) || nome.length > 60) throw new ErroUso(`--nome inválido (use letras, números, ".", "_" ou "-"): ${nome}`)

  const openapi = caminhoRelativo(raiz, opcoes.openapi === undefined ? 'docs/openapi.json' : opcoes.openapi, 'openapi')
  const regras = opcoes.regras === undefined ? '' : caminhoRelativo(raiz, opcoes.regras, 'regras')
  const auth = opcoes.auth === undefined ? '' : caminhoRelativo(raiz, opcoes.auth, 'auth')

  const raizRel = posix(path.relative(destino, raiz)) // ex.: ".." ou "../.."
  const md = (v) => (v ? `\`${v}\`` : '_(vazio)_')
  const valores = {
    NOME: nome,
    DESTINO: rel,
    RAIZ_REL: raizRel,
    OPENAPI: openapi,
    REGRAS: regras,
    AUTH: auth,
    OPENAPI_MD: md(openapi),
    REGRAS_MD: md(regras),
    AUTH_MD: md(auth),
  }
  const avisos = []
  for (const [rotulo, v] of [['openapi', openapi], ['regras', regras], ['auth', auth]]) {
    if (v && !fs.existsSync(path.join(raiz, v))) avisos.push(`--${rotulo}: ${v} ainda não existe (o servidor só o lê em tempo de uso).`)
  }
  return { raiz, destino, rel, nome, valores, avisos }
}

function listarModelos(dir, base = '') {
  const out = []
  for (const entrada of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const relativo = base ? `${base}/${entrada.name}` : entrada.name
    if (entrada.isDirectory()) out.push(...listarModelos(path.join(dir, entrada.name), relativo))
    else if (entrada.isFile() && entrada.name.endsWith(EXT_MODELO)) out.push(relativo)
  }
  return out
}

function nomeGerado(relModelo) {
  const sem = relModelo.slice(0, -EXT_MODELO.length)
  const dir = path.posix.dirname(sem)
  const base = path.posix.basename(sem)
  const final = Object.prototype.hasOwnProperty.call(RENOMEAR, base) ? RENOMEAR[base] : base
  return dir === '.' ? final : `${dir}/${final}`
}

/** Substitui {{CHAVE}} numa única passagem; chave desconhecida é erro (modelo e gerador ficam em sincronia). */
function preencher(texto, valores, arquivo) {
  return texto.replace(/\{\{([A-Z_]+)\}\}/g, (_, chave) => {
    if (!Object.prototype.hasOwnProperty.call(valores, chave)) throw new Error(`Placeholder desconhecido {{${chave}}} em ${arquivo}`)
    return valores[chave]
  })
}

function gerar(opcoes = {}) {
  const plano = planejar(opcoes)
  const modelos = listarModelos(MODELO_DIR)
  if (!modelos.length) throw new Error(`Nenhum modelo encontrado em ${MODELO_DIR}`)

  // Renderiza tudo em memória antes de tocar o disco: erro de modelo não deixa pasta pela metade.
  const arquivos = modelos.map((m) => ({
    nome: nomeGerado(m),
    conteudo: preencher(fs.readFileSync(path.join(MODELO_DIR, ...m.split('/')), 'utf8'), plano.valores, m),
  }))

  fs.mkdirSync(path.dirname(plano.destino), { recursive: true })
  fs.mkdirSync(plano.destino) // sem recursive: falha (EEXIST) se alguém criou no meio-tempo
  for (const a of arquivos) {
    const alvo = path.join(plano.destino, ...a.nome.split('/'))
    fs.mkdirSync(path.dirname(alvo), { recursive: true })
    fs.writeFileSync(alvo, a.conteudo, { flag: 'wx' })
  }
  return { destino: plano.destino, rel: plano.rel, nome: plano.nome, arquivos: arquivos.map((a) => a.nome), avisos: plano.avisos }
}

function proximosPassos(r) {
  return [
    `Servidor MCP "${r.nome}" gerado em ${r.rel}/ (${r.arquivos.length} arquivos).`,
    '',
    'Próximos passos:',
    `  1. cd "${r.rel}" && npm install && npm run build`,
    '  2. npm run smoke   (valida as 5 ferramentas de contrato)',
    '  3. Opcional: cp .env.example .env e ajuste os caminhos (.env fica fora do git).',
    `  4. Registre no cliente MCP (stdio): node <caminho-absoluto>/${r.rel}/dist/index.js (veja ${r.rel}/README.md).`,
    '  5. Ferramentas de dados: para adaptar src/data-tools.ts, consulte a nota "Instalar MCP de Contrato" do Brain.',
  ].join('\n')
}

function main() {
  try {
    const args = lerArgs(process.argv.slice(2))
    if (args.ajuda) return console.log(ajuda())
    const r = gerar(args)
    for (const aviso of r.avisos) console.error(`aviso: ${aviso}`)
    console.log(proximosPassos(r))
  } catch (e) {
    if (e instanceof ErroUso) {
      console.error(`erro: ${e.message}\n\n${ajuda()}`)
      process.exitCode = 2
    } else {
      console.error(`erro: ${e.message}`)
      process.exitCode = 1
    }
  }
}

if (require.main === module) main()

module.exports = { gerar, planejar, lerArgs, ErroUso }
