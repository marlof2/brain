// O QUE É: verificador de saúde estrutural do Brain.
// O QUE FAZ: verifica links Markdown locais, descobribilidade, metadados e
// pares de marcadores dos blocos protegidos. Emite avisos sobre tamanho,
// tags genéricas e maturidade. Problemas estruturais retornam código 1.
// QUEM USA: `manter.cjs` e o comando `./brain/brain.sh verificar`.
// COMO USAR: `./brain/brain.sh verificar` para conferir a estrutura das notas.

const fs = require('fs')
const path = require('path')
const { VAULT_DIR, domainPath, loadNotes, tagsGenericas } = require('../lib/lib-brain.cjs')

const MAX_LINHAS = 400
const MAX_NOTAS_ANTES_DE_REVISAR = 80

function semCercas(body) {
  let fence = null
  return body.split(/\r?\n/).filter(line => {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/)
    if (!fence) {
      if (!marker) return true
      fence = marker[1]
    } else if (marker && marker[1][0] === fence[0] &&
      marker[1].length >= fence.length && !marker[2].trim()) {
      fence = null
    }
    return false
  }).join('\n')
}

/** Links Markdown inline fora de exemplos de código. URLs e fragmentos locais
 * são separados do caminho antes de conferir a existência no filesystem. */
function linksDe(corpo) {
  const limpo = semCercas(corpo).replace(/(`+)[^`\n]*?\1/g, '')
  const links = [...limpo.matchAll(/!?\[[^\]\n]*\]\(\s*(?:<([^>\n]+)>|((?:\\.|[^()\s]|\([^()\n]*\))+))(?:\s+(?:"[^"\n]*"|'[^'\n]*'))?\s*\)/g)]
    .map((m) => m[1] || m[2])
  const referencias = new Map([...limpo.matchAll(/^[ \t]{0,3}\[([^\]\n]+)\]:\s*(?:<([^>\n]+)>|(\S+))/gm)]
    .map((m) => [m[1].trim().toLowerCase(), m[2] || m[3]]))
  for (const match of limpo.matchAll(/!?\[([^\]\n]+)\](?:\[([^\]\n]*)\])?/g)) {
    const chave = (match[2] || match[1]).trim().toLowerCase()
    if (referencias.has(chave)) links.push(referencias.get(chave))
  }
  return { links: [...new Set(links)], wikilinks: /\[\[[^\]]+\]\]/.test(limpo) }
}

const notas = loadNotes()
const porCaminho = new Map(notas.map((n) => [path.resolve(n.file), n]))
const caminhosDasNotas = new Set(notas.map(n => 'brain/' + n.relative))
const entradas = new Map(notas.map((n) => [n.relative, 0]))
const saidas = new Map(notas.map((n) => [n.relative, 0]))
const problemas = []
const avisos = []

for (const nota of notas) {
  const { links, wikilinks } = linksDe(nota.body)
  const markers = [...semCercas(nota.body).matchAll(/^ {0,3}<!-- brain:auto:(inicio|fim) -->[ \t]*$/gm)]
  if (markers.length > 0 &&
    (markers.length !== 2 || markers[0][1] !== 'inicio' || markers[1][1] !== 'fim')) {
    problemas.push(`bloco protegido inválido: ${nota.relative} (esperado um par início/fim em ordem)`)
  }
  if (wikilinks) problemas.push(`wikilink não portátil: ${nota.relative} (usar link Markdown relativo)`)

  for (const alvo of links) {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(alvo)) continue
    const caminho = alvo.split(/[?#]/, 1)[0]
    if (!caminho) continue // Fragmento do próprio documento.
    let destino
    try {
      destino = path.resolve(path.dirname(nota.file), decodeURIComponent(caminho).replace(/\\([() ])/g, '$1'))
    } catch {
      problemas.push(`link com codificação inválida: ${nota.relative} -> ${alvo}`)
      continue
    }
    if (!fs.existsSync(destino)) {
      problemas.push(`link quebrado: ${nota.relative} -> ${alvo}`)
      continue
    }
    if (destino === path.resolve(nota.file)) continue
    saidas.set(nota.relative, saidas.get(nota.relative) + 1)
    const outra = porCaminho.get(destino)
    if (outra) entradas.set(outra.relative, entradas.get(outra.relative) + 1)
    // Arquivos existentes fora do brain são links válidos; não são notas ausentes.
  }

  if (!nota.quando) {
    problemas.push(`sem campo "quando:": ${nota.relative} (a máquina não vai encontrar esta nota)`)
  }
  if (nota.tags.length === 0) {
    avisos.push(`sem tags: ${nota.relative} (só será achada por título)`)
  }
  if (nota.dominiosDeclarados !== undefined) {
    if (!nota.relative.startsWith('Projeto/Especificações/') || !nota.dominios.length) {
      problemas.push(`dominios: deve ser uma lista não vazia em uma especificação: ${nota.relative}`)
    }
    const vistos = new Set()
    for (const dominio of nota.dominios) {
      if (!domainPath(dominio) || !caminhosDasNotas.has(dominio) || vistos.has(dominio)) {
        problemas.push(`dominio inválido, ausente ou duplicado: ${nota.relative} -> ${dominio}`)
      }
      vistos.add(dominio)
    }
  }

  const linhas = nota.body.replace(/\r?\n$/, '').split(/\r?\n/).length
  if (linhas > MAX_LINHAS && nota.tipo !== 'registro-gerado' && nota.tipo !== 'inventario-gerado') {
    avisos.push(`nota longa: ${nota.relative} (${linhas} linhas, limite ${MAX_LINHAS})`)
  }
}

// Compatibilidade é parte da saúde do brain: links de entradas raiz.
// Não exigir frontmatter nem conectividade dessas notas de apoio.
const raiz = path.resolve(VAULT_DIR, '..')
for (const file of ['AGENTS.md', 'CLAUDE.md'].map(name => path.join(raiz, name))) {
  if (!fs.existsSync(file)) continue
  if (!fs.realpathSync(file).startsWith(raiz + path.sep) || !fs.statSync(file).isFile()) continue
  const content = fs.readFileSync(file, 'utf8')
  const imports = path.basename(file) === 'CLAUDE.md'
    ? [...semCercas(content).matchAll(/^@((?:\.\/)?AGENTS\.md)[ \t]*$/gm)].map(match => match[1])
    : []
  for (const alvo of [...linksDe(content).links, ...imports]) {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(alvo)) continue
    const caminho = alvo.split(/[?#]/, 1)[0]
    if (!caminho) continue
    try {
      const destino = path.resolve(path.dirname(file), decodeURIComponent(caminho).replace(/\\([() ])/g, '$1'))
      if (!fs.existsSync(destino)) problemas.push(`link quebrado: ${path.relative(raiz, file)} -> ${alvo}`)
    } catch {
      problemas.push(`link com codificação inválida: ${path.relative(raiz, file)} -> ${alvo}`)
    }
  }
}

for (const nota of notas) {
  const entra = entradas.get(nota.relative)
  const sai = saidas.get(nota.relative)
  if (entra === 0 && sai === 0) {
    problemas.push(`nota isolada: ${nota.relative} (ninguém alcança, e não leva a lugar nenhum)`)
  } else if (entra === 0 && nota.basename !== 'MANIFESTO') {
    avisos.push(`órfã: ${nota.relative} (ninguém aponta para ela)`)
  }
}

// Tag em quase todas as notas não discrimina nada na busca.
for (const tag of tagsGenericas(notas)) {
  avisos.push(`tag genérica: "${tag}" — é ignorada na busca por tags`)
}

// Notas derivadas do código que ninguém validou ainda. Não é problema — é
// débito conhecido. Vira problema quando cresce e ninguém olha.
const aValidar = notas.filter((n) => n.status === 'a-validar')
if (aValidar.length > 0) {
  avisos.push(
    `${aValidar.length} nota(s) com status "a-validar" (derivadas do código, não confirmadas): ` +
      aValidar.map((n) => n.relative).join(', '),
  )
}

if (notas.length > MAX_NOTAS_ANTES_DE_REVISAR) {
  avisos.push(
    `${notas.length} notas: prefira recuperação por domínio e consulta do índice sob demanda.`,
  )
}

console.log(`Brain: ${notas.length} notas em ${path.relative(process.cwd(), VAULT_DIR) || '.'}`)
console.log('')

if (avisos.length) {
  console.log(`AVISOS (${avisos.length}):`)
  avisos.forEach((a) => console.log(`  ~ ${a}`))
  console.log('')
}

if (problemas.length) {
  console.log(`PROBLEMAS (${problemas.length}):`)
  problemas.forEach((p) => console.log(`  x ${p}`))
  console.log('')
  process.exit(1)
}

console.log('Nenhum problema encontrado.')
