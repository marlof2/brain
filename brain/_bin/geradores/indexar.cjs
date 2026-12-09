// O QUE É: gerador do catálogo `brain/INDICE.md`.
// O QUE FAZ: agrupa as notas por camada e área e gera links Markdown com
// título, maturidade e campo `quando`. Preserva o índice se ele não mudou.
// QUEM USA: `manter.cjs` no ciclo de manutenção. O adaptador lê o índice
// para apresentar áreas e sugerir notas relevantes.
// COMO USAR: `./brain/brain.sh sincronizar` para regenerar sob o lock do Brain.

const fs = require('fs')
const { VAULT_DIR, INDICE_PATH, loadNotes, writeIfChanged } = require('../lib/lib-brain.cjs')

const MAX_QUANDO_CHARS = 130

const ORDEM_CAMADA = { 'Raiz do brain': 0, Nucleo: 1, Projeto: 2 }

/**
 * Ordena: raiz, depois Núcleo, depois Projeto; dentro de cada camada, as
 * áreas numeradas em ordem e as que começam com "_" (Adaptadores, Templates)
 * no fim, para manter a navegação previsível em qualquer editor Markdown.
 */
function compareAreas(a, b) {
  const camada = (chave) => ORDEM_CAMADA[chave.split('/')[0]] ?? 9
  if (camada(a) !== camada(b)) return camada(a) - camada(b)

  const area = (chave) => chave.split('/')[1] || ''
  const peso = (nome) => (/^\d/.test(nome) ? 0 : nome.startsWith('_') ? 2 : 1)
  if (peso(area(a)) !== peso(area(b))) return peso(area(a)) - peso(area(b))

  return area(a).localeCompare(area(b), 'pt-BR', { numeric: true })
}

function trimQuando(quando) {
  if (!quando) return 'sem descrição de uso — preencher o campo `quando:` no frontmatter'
  if (quando.length <= MAX_QUANDO_CHARS) return quando
  const cut = quando.slice(0, MAX_QUANDO_CHARS)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > 60 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`
}

function statusMark(note) {
  if (note.status === 'rascunho') return ' 🚧'
  if (note.status === 'a-validar') return ' ⚠️ a validar'
  return ''
}

/** Monta o corpo do índice. Retorna o markdown pronto. */
function montarIndice(notes) {
  const grupos = new Map()

  for (const note of notes) {
    const chave = note.camada === 'Raiz' ? 'Raiz do brain' : `${note.camada}/${note.area}`
    if (!grupos.has(chave)) grupos.set(chave, [])
    grupos.get(chave).push(note)
  }

  const linhas = []
  linhas.push('---')
  linhas.push('title: "INDICE"')
  linhas.push('tipo: indice-gerado')
  linhas.push('status: ativo')
  linhas.push('quando: "Mapa do brain. Gerado automaticamente — não editar à mão."')
  linhas.push('tags:')
  linhas.push('  - índice')
  linhas.push('  - gerado')
  linhas.push(`atualizado: ${new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bahia' }).format(new Date())}`)
  linhas.push('---')
  linhas.push('')
  linhas.push('# Índice de Conhecimento (Brain)')
  linhas.push('')
  linhas.push('> **Arquivo gerado.** Não edite à mão — rode `./brain/brain.sh sincronizar`.')
  linhas.push('> Uma linha por nota, com o campo `quando:` do frontmatter. 🚧 = rascunho; ⚠️ = a validar, sem aprovação de requisito.')
  linhas.push('')
  linhas.push(`Total: ${notes.length} notas.`)
  linhas.push('')

  const chaves = [...grupos.keys()].sort(compareAreas)
  for (const chave of chaves) {
    linhas.push(`## ${chave}`)
    linhas.push('')
    for (const note of grupos.get(chave)) {
      linhas.push(`- **[${note.title}](${note.relative.split('/').map((part) => encodeURIComponent(part).replace(/[!'()*]/g, (char) => '%' + char.charCodeAt(0).toString(16).toUpperCase())).join('/')})**${statusMark(note)} — ${trimQuando(note.quando)}`)
    }
    linhas.push('')
  }

  return `${linhas.join('\n').trimEnd()}\n`
}

/**
 * Regenera o INDICE.md. Retorna { ok, notes, markdown, erro }.
 * Nunca lança — o hook que chama isto não pode quebrar.
 */
function gerarIndice() {
  try {
    const notes = loadNotes()
    const markdown = montarIndice(notes)
    writeIfChanged(INDICE_PATH, markdown)
    return { ok: true, notes, markdown }
  } catch (erro) {
    return { ok: false, notes: [], markdown: '', erro: String(erro && erro.message) }
  }
}

module.exports = { gerarIndice, montarIndice }

// Execução direta pela linha de comando.
if (require.main === module) {
  const resultado = gerarIndice()
  if (!resultado.ok) {
    console.error(`Falha ao gerar o índice: ${resultado.erro}`)
    process.exit(1)
  }
  console.log(`Índice gerado: ${resultado.notes.length} notas.`)
  console.log(`Arquivo: ${INDICE_PATH.replace(VAULT_DIR, 'brain')}`)
}
