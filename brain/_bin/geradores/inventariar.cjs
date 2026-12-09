// O QUE É: gerador do inventário técnico do projeto.
// O QUE FAZ: localiza a aplicação Laravel (raiz do repositório ou `api/`) e
// identifica rotas, controllers, modelos, serviços, validações, testes e
// dependências por convenção de código. Cruza os módulos com as
// especificações e os testes identificados e grava o inventário em Projeto/.
// A associação é heurística. A execução dos testes e a confirmação dos
// requisitos exigem validação própria.
// QUEM USA: `manter.cjs` no ciclo de manutenção do Brain.
// COMO USAR: `./brain/brain.sh sincronizar` para regenerar sob o lock do Brain.

const fs = require('fs')
const path = require('path')
const { parseFrontmatter, writeIfChanged } = require('../lib/lib-brain.cjs')
const crypto = require('node:crypto')

const VAULT_DIR = path.join(__dirname, '../..')
const RAIZ = path.join(VAULT_DIR, '..')
const SAIDA = path.join(VAULT_DIR, 'Projeto', '_Inventário do Projeto.md')
// Aplicação Laravel na raiz (padrão) ou em `api/` (monorepositório).
const APP_DIR = ['', 'api'].find((dir) => fs.existsSync(path.join(RAIZ, dir, 'artisan')))
const APP = (arquivo) => path.join(RAIZ, APP_DIR || '', arquivo)
const APP_REL = (arquivo) => (APP_DIR ? APP_DIR + '/' : '') + arquivo

const IGNORAR = new Set(['node_modules', 'dist', 'build', '.git', '.next', 'coverage', 'Brain', 'brain', '.nuxt', 'out', 'vendor', 'storage', '.devin', '.kiro'])

const EXT_CODIGO = ['.php']

// --------------------------------------------------------------- varredura

function listar(dir, fora = []) {
  let entradas
  try {
    entradas = fs.readdirSync(dir, { withFileTypes: true })
  } catch {
    return fora
  }
  for (const e of entradas) {
    if (e.name.startsWith('.') || IGNORAR.has(e.name)) continue
    const p = path.join(dir, e.name)
    if (e.isDirectory()) listar(p, fora)
    else if (EXT_CODIGO.includes(path.extname(e.name))) fora.push(p)
  }
  return fora
}

const rel = (p) => path.relative(RAIZ, p).split(path.sep).join('/')

function ler(p) {
  try {
    return fs.readFileSync(p, 'utf8')
  } catch {
    return ''
  }
}

// ------------------------------------------------------------ classificação

// Diretório de teste nunca é código de produto.
const ehTeste = (p) => /[/\\]tests?[/\\]/.test(p)
const ehModulo = (p) =>
  !ehTeste(p) &&
  /[/\\]Http[/\\]Controllers?[/\\].*Controller\.php$/.test(p) &&
  !['Controller.php', 'CrudController.php'].includes(path.basename(p))
const ehModelo = (p) => !ehTeste(p) && /[/\\]Models?[/\\].*\.php$/.test(p)
const ehRepositorio = (p) => !ehTeste(p) && /[/\\]Repositories?[/\\].*\.php$/.test(p)
const ehService = (p) => !ehTeste(p) && /[/\\]Services?[/\\].*\.php$/.test(p)
const ehFormRequest = (p) => !ehTeste(p) && /[/\\]Http[/\\]Requests?[/\\].*\.php$/.test(p)
const ehResource = (p) => !ehTeste(p) && /[/\\]Http[/\\]Resources?[/\\].*\.php$/.test(p)
const ehMiddleware = (p) => !ehTeste(p) && /[/\\]Http[/\\]Middleware[/\\].*\.php$/.test(p)
const ehRota = (p) => /[/\\]routes?[/\\][\w-]+\.php$/.test(p)
const ehMigration = (p) => /[/\\]database[/\\]migrations?[/\\].*\.php$/.test(p)
const ehTesteFeature = (p) => /[/\\]tests[/\\]Feature[/\\].*\.php$/.test(p)
const ehTesteUnit = (p) => /[/\\]tests[/\\]Unit[/\\].*\.php$/.test(p)

/** PascalCase -> kebab-case: UserController -> user, ForgotPassword -> forgot-password. */
function pascalParaKebab(nome) {
  const limpo = nome.replace(/Controller$/, '')
  return limpo.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
}

/** Domínio a partir do caminho do controller: .../UserController.php -> user. */
function dominioDe(p) {
  const base = path.basename(p, '.php')
  if (!/Controller$/.test(base)) return ''
  return pascalParaKebab(base)
}

/** Rotas declaradas: parseia `Route::METHOD('path', ...)` e grupos com prefixo. */
function extrairRotas(arquivos) {
  const rotas = []
  for (const arq of arquivos.filter(ehRota)) {
    const linhas = ler(arq).split(/\r?\n/)
    const prefixos = [] // pilha de prefixos de grupos
    const controllers = [] // pilha de controllers de grupos Route::controller(...)
    const arquivoRotas = path.basename(arq, '.php')

    for (let i = 0; i < linhas.length; i++) {
      const linha = linhas[i].trim()

      // Fecha grupo: `});` em linha própria.
      if (/^\}\);\s*$/.test(linha)) {
        prefixos.pop()
        controllers.pop()
        continue
      }

      // Abre grupo: Route::group([...]) ou Route::controller(X)->prefix('y')->group(...).
      const grupoAbre = linha.includes('->group(function') || linha.includes('Route::group(')
      if (grupoAbre) {
        const prefixo = (linha.match(/(?:Route::|->)prefix\(\s*['"]([^'"]+)['"]/) || [])[1]
        prefixos.push(prefixo || '')
        const controller = (linha.match(/Route::controller\(\s*([\w\\]+)::class/) || [])[1]
        controllers.push(controller ? controller.split('\\').pop() : (controllers[controllers.length - 1] || ''))
        continue
      }

      const match = linha.match(/Route::match\(\s*\[([^\]]+)\]\s*,\s*['"]([^'"]+)['"]/i)
      const m = linha.match(/Route::(get|head|options|post|put|patch|delete|apiResource|resource)\s*\(\s*['"]([^'"]+)['"]/)
      if (!m && !match) continue

      const metodos = match
        ? [...match[1].matchAll(/['"]([a-z]+)['"]/gi)].map((item) => item[1].toUpperCase())
        : [m[1].toUpperCase()]
      const metodo = metodos[0]
      const caminhoDeclarado = match ? match[2] : m[2]
      let acao = ''

      if (metodo === 'APIRESOURCE' || metodo === 'RESOURCE') {
        const nome = caminhoDeclarado.replace(/^\//, '')
        const controller = (linha.match(/([\w\\]+)::class\s*\)/) || [])[1]
        const base = controller ? controller.split('\\').pop() : ''
        const acoes = metodo === 'APIRESOURCE'
          ? { index: 'GET', store: 'POST', show: 'GET', update: 'PUT', destroy: 'DELETE' }
          : { index: 'GET', create: 'GET', store: 'POST', show: 'GET', edit: 'GET', update: 'PUT', destroy: 'DELETE' }
        for (const [acaoNome, verbo] of Object.entries(acoes)) {
          const caminho = verbo === 'GET' && acaoNome === 'index' ? nome
            : verbo === 'POST' ? nome
            : verbo === 'GET' ? `${nome}/{${nome}}`
            : verbo === 'PUT' ? `${nome}/{${nome}}`
            : `${nome}/{${nome}}`
          rotas.push({
            caminho: `/api/${prefixos.filter(Boolean).join('/')}/${caminho}`.replace(/\/+/g, '/'),
            metodo: verbo,
            acao: base ? `${base}@${acaoNome}` : `${nome}@${acaoNome}`,
            arquivo: rel(arq),
          })
        }
        continue
      }

      // Ação: `[Class::class, 'method']` ou `, 'method'` (controller do grupo).
      const par = linha.match(/\[([\w\\]+)::class\s*,\s*'(\w+)'\]/)
      const stringMethod = linha.match(/,\s*'(\w+)'\s*\)/)
      if (par) {
        acao = `${par[1].split('\\').pop()}@${par[2]}`
      } else if (stringMethod && controllers.length > 0) {
        acao = `${controllers[controllers.length - 1]}@${stringMethod[1]}`
      }

      const prefixoAtual = prefixos.filter(Boolean).join('/')
      const base = arquivoRotas === 'api' ? '/api' : ''
      const caminho = `/${base}/${prefixoAtual}/${caminhoDeclarado}`.replace(/\/+/g, '/').replace(/\/$/, '') || '/'
      for (const verbo of metodos) rotas.push({ caminho, metodo: verbo, acao: acao || '—', arquivo: rel(arq) })
    }
  }
  return rotas
}

// ------------------------------------------------------- specs já no brain

/**
 * Mapa caminho-de-arquivo -> nome da especificação que o declara.
 *
 * Casar por NOME não funciona: o código usa domínio em inglês (REG-COD-002)
 * e as notas de recurso têm título em português — "UserController" nunca
 * casaria com "Usuários". A especificação declara os arquivos que cobre,
 * então o casamento é por caminho declarado: exato e sem adivinhação.
 */
function especificacoes(dir = path.join(VAULT_DIR, 'Projeto', 'Especificações'), out = []) {
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('_')) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) especificacoes(full, out)
    else if (entry.isFile() && entry.name.endsWith('.md')) out.push(full)
  }
  return out.sort()
}

function coberturaDeclarada() {
  const dir = path.join(VAULT_DIR, 'Projeto', 'Especificações')
  const mapa = new Map()
  const semDeclaracao = []

  let arquivos = []
  try {
    arquivos = especificacoes(dir)
  } catch {
    return { mapa, semDeclaracao }
  }

  for (const nome of arquivos) {
    const conteudo = ler(nome)
    const spec = path.relative(dir, nome).split(path.sep).join('/').replace(/\.md$/, '')
    const frontmatter = parseFrontmatter(conteudo).data
    // `caminho#padrão` é vínculo por trecho; a cobertura usa o caminho.
    const fontes = (Array.isArray(frontmatter.arquivos) ? frontmatter.arquivos : []).map((fonte) => String(fonte).split('#')[0])
    const caminhos = [...fontes.filter((file) => /\.php$/.test(file)), ...[...conteudo.matchAll(/[`'"]([\w./-]*(?:app|routes)\/[\w./-]+\.php)[`'"]/g)].map(
      (m) => m[1],
    )].map((file) => file.replace(/^\.\//, ''))

    if (caminhos.length === 0) {
      semDeclaracao.push(spec)
      continue
    }
    for (const c of caminhos) mapa.set(c, spec)

    // Forma curta: a nota costuma listar o primeiro arquivo com caminho
    // completo e os seguintes só pelo nome ("UserRepository.php",
    // "StoreUpdateUserFormRequest.php"). Resolve o nome curto contra os
    // diretórios que a PRÓPRIA nota já declarou — exato, sem adivinhar.
    const diretorios = [...new Set(caminhos.map((c) => path.posix.dirname(c)))]
    const curtos = [...conteudo.matchAll(/[`'"]([\w-]+\.php)[`'"]/g)].map((m) => m[1])

    for (const curto of curtos) {
      for (const dir of diretorios) {
        const completo = `${dir}/${curto}`
        if (!mapa.has(completo) && fs.existsSync(path.join(RAIZ, completo))) mapa.set(completo, spec)
      }
    }
  }

  return { mapa, semDeclaracao }
}

// --------------------------------------------------------------- relatório

function linkSpec(nome) {
  const arquivo = (nome + '.md').split('/').map((part) => encodeURIComponent(part).replace(/[!'()*]/g,
    (char) => '%' + char.charCodeAt(0).toString(16).toUpperCase())).join('/')
  return `[${nome}](Especifica%C3%A7%C3%B5es/${arquivo})`
}

function tabela(cabecalho, linhas) {
  if (linhas.length === 0) return '_Nada encontrado._\n'
  return [
    `| ${cabecalho.join(' | ')} |`,
    `| ${cabecalho.map(() => '---').join(' | ')} |`,
    ...linhas.map((l) => `| ${l.join(' | ')} |`),
    '',
  ].join('\n')
}

function main() {
  if (APP_DIR === undefined) {
    writeIfChanged(SAIDA, [
      '---',
      'title: "_Inventário do Projeto"',
      'tipo: inventario-gerado',
      'status: ativo',
      'quando: "Ao localizar o inventário e suas fontes no projeto."',
      'tags:',
      '  - inventário',
      '---',
      '',
      '# Inventário do Projeto',
      '',
      'A estrutura técnica deste repositório deve ser confirmada nas configurações e no código local.',
      'Consulte o [protocolo de mapeamento](../Nucleo/00%20-%20Protocolo/Mapeamento%20de%20Projeto%20Existente.md).',
      ''
    ].join('\n'))
    return
  }
  const arquivos = listar(RAIZ).sort()
  // O cache vive no próprio gerado: Git e cópias do repositório preservam a chave.
  // Só conteúdo efetivo das entradas invalida o inventário; mtime não é evidência.
  const entradas = [...arquivos, ...especificacoes(), __filename,
    path.join(__dirname, '../lib/lib-brain.cjs'), APP('composer.json')].sort()
  const digest = crypto.createHash('sha256')
  for (const file of entradas) digest.update(rel(file)).update('\0').update(ler(file)).update('\0')
  const marca = `<!-- brain:entradas:${digest.digest('hex')} -->`
  if (ler(SAIDA).includes(marca)) {
    console.log(`Inventário gerado: ${rel(SAIDA)} (entradas sem alteração; preservado)`)
    return
  }

  let pacote = {}
  try {
    pacote = JSON.parse(ler(APP('composer.json')) || '{}')
  } catch {
    pacote = {}
  }

  const modulos = arquivos.filter(ehModulo)
  const modelos = arquivos.filter(ehModelo)
  const repos = arquivos.filter(ehRepositorio)
  const services = arquivos.filter(ehService)
  const requests = arquivos.filter(ehFormRequest)
  const resources = arquivos.filter(ehResource)
  const middlewares = arquivos.filter(ehMiddleware)
  const migrations = arquivos.filter(ehMigration)
  const feature = arquivos.filter(ehTesteFeature)
  const unit = arquivos.filter(ehTesteUnit)
  const rotas = extrairRotas(arquivos)
  const { mapa: declarados, semDeclaracao } = coberturaDeclarada()

  // Cobertura por módulo: alguma especificação declara este controller?
  // Associação de teste por nome de domínio; não mede execução ou cobertura.
  const cobertura = modulos.map((t) => {
    const caminho = rel(t)
    const dominio = dominioDe(t)
    const spec = declarados.get(caminho) || ''
    const temTeste = dominio
      ? feature.some((s) => rel(s).toLowerCase().includes(dominio.replace(/-/g, '')))
      : false
    return { arquivo: caminho, dominio: dominio || '—', spec, teste: temTeste }
  })

  const semSpec = cobertura.filter((c) => !c.spec)
  const semTeste = cobertura.filter((c) => !c.teste)

  const deps = Object.keys(pacote.require || {})
  const devDeps = Object.keys(pacote['require-dev'] || {})
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bahia' }).format(new Date())

  const out = []
  out.push('---')
  out.push('title: "_Inventário do Projeto"')
  out.push('tipo: inventario-gerado')
  out.push('status: ativo')
  out.push('origem: engenharia-reversa')
  out.push(
    'quando: "Ao mapear um projeto existente, verificar o que ainda não tem especificação ou teste, ou conferir a estrutura real do repositório."',
  )
  out.push('tags:')
  out.push('  - inventário')
  out.push('  - gerado')
  out.push('  - projeto')
  out.push(`atualizado: ${hoje}`)
  out.push('---')
  out.push('')
  out.push('# Inventário do Projeto')
  out.push('')
  out.push('> **Arquivo gerado.** Não edite à mão — rode `./brain/brain.sh sincronizar`.')
  out.push('> Descreve o que **existe no código**, não o que foi decidido. Ver [Mapeamento de Projeto Existente](../Nucleo/00%20-%20Protocolo/Mapeamento%20de%20Projeto%20Existente.md).')
  out.push('')
  out.push(
    `Resumo: **${modulos.length}** módulos · **${rotas.length}** declarações de método/rota (heurística) · **${modelos.length}** modelos · ` +
      `**${repos.length}** repositórios · **${services.length}** services · **${requests.length}** form requests · ` +
      `**${resources.length}** resources · **${migrations.length}** migrations · **${feature.length}** specs de feature · **${unit.length}** testes de unidade.`,
  )
  out.push('')

  out.push('## Cobertura de documentação')
  out.push('')
  out.push(
    `**${semSpec.length} de ${modulos.length}** módulos ainda não têm especificação no brain. ` +
      `**${semTeste.length} de ${modulos.length}** não têm teste de feature identificado.`,
  )
  out.push('')
  out.push(
    tabela(
      ['Módulo', 'Domínio', 'Especificação', 'Teste'],
      cobertura.map((c) => [`\`${c.arquivo}\``, c.dominio, c.spec ? linkSpec(c.spec) : '❌', c.teste ? '✅' : '❌']),
    ),
  )

  if (semSpec.length > 0) {
    out.push('### Sem especificação — fila de trabalho')
    out.push('')
    out.push('Escreva a especificação quando tocar no módulo, ou peça explicitamente. Não gere todas de uma vez.')
    out.push('')
    semSpec.forEach((c) => out.push(`- [ ] \`${c.arquivo}\``))
    out.push('')
  }

  if (semDeclaracao.length > 0) {
    out.push('### Especificações sem arquivos declarados')
    out.push('')
    out.push(
      'Estas notas não citam nenhum arquivo do código, então a cobertura acima **não consegue enxergá-las**. ' +
        'Declare `arquivos:` no frontmatter com os caminhos completos relativos à raiz do repositório.',
    )
    out.push('')
    semDeclaracao.forEach((s) => out.push(`- [ ] ${linkSpec(s)}`))
    out.push('')
  }

  out.push('## Stack declarada')
  out.push('')
  out.push(tabela(['Tipo', 'Pacotes'], [
    ['Produção', deps.length ? deps.map((d) => `\`${d}\``).join(', ') : '—'],
    ['Desenvolvimento', devDeps.length ? devDeps.map((d) => `\`${d}\``).join(', ') : '—'],
  ]))
  out.push('Restrições de versão em `' + APP_REL('composer.json') + '` e versões resolvidas em `' + APP_REL('composer.lock') + '` — **eles têm precedência sobre qualquer nota do brain.**')
  out.push('')

  out.push('## Rotas declaradas (heurística)')
  out.push('')
  // Uma linha por recurso (primeiro segmento após /api): mantém a nota abaixo do teto de 400 linhas.
  const porRecurso = new Map()
  rotas.forEach((r) => {
    const recurso = r.caminho.replace(/^\/api\//, '').split('/')[0] || '/'
    if (!porRecurso.has(recurso)) porRecurso.set(recurso, [])
    porRecurso.get(recurso).push(r)
  })
  out.push(
    tabela(
      ['Recurso', 'Rotas (método caminho → ação)'],
      [...porRecurso].map(([recurso, lista]) => [
        `\`${recurso}\``,
        lista.map((r) => `${r.metodo} \`${r.caminho}\` → \`${r.acao}\``).join('<br>'),
      ]),
    ),
  )

  const secao = (titulo, lista, vazio) => {
    out.push(`## ${titulo}`)
    out.push('')
    if (lista.length === 0) out.push(`_${vazio}_`)
    else {
      // Uma linha por diretório (nomes de arquivo separados por vírgula): mantém a nota abaixo do
      // teto de 400 linhas do brain sem perder nenhum arquivo do inventário.
      const porDir = new Map()
      lista.forEach((p) => {
        const r = rel(p)
        const dir = path.posix.dirname(r)
        if (!porDir.has(dir)) porDir.set(dir, [])
        porDir.get(dir).push(path.posix.basename(r, '.php'))
      })
      for (const [dir, nomes] of porDir) out.push(`- \`${dir}/\` (${nomes.length}): ${nomes.join(', ')}`)
    }
    out.push('')
  }

  secao('Modelos', modelos, 'Nenhum modelo identificado pela convenção de nome.')
  secao('Repositórios', repos, 'Nenhum repositório identificado pela convenção de nome.')
  secao('Services', services, 'Nenhum service identificado pela convenção de nome.')
  secao('Form Requests', requests, 'Nenhum form request identificado pela convenção de nome.')
  secao('API Resources', resources, 'Nenhum resource identificado pela convenção de nome.')
  secao('Middlewares customizados', middlewares, 'Nenhum middleware customizado identificado.')
  secao('Migrations', migrations, 'Nenhuma migration encontrada.')
  secao('Testes de feature', feature, 'Nenhum teste de feature encontrado.')
  secao('Testes de unidade', unit, 'Nenhum teste de unidade encontrado.')

  out.push('## Limites deste inventário')
  out.push('')
  out.push('Classificação por **convenção de nome**, não por análise de código. Consequências:')
  out.push('')
  out.push('- Projeto que foge da convenção aparece subdocumentado aqui — o que é visível, não silencioso.')
  out.push('- Rotas são extraídas do texto, sem executar Laravel: contagem não equivale a route:list. Não expande HEAD automático, grupos multilinha ou rotas dinâmicas. Prefixo /api pressupõe o registro de ' + APP_REL('routes/api.php') + ' em ' + APP_REL('bootstrap/app.php') + '; conferir a configuração atual antes de usar URLs.')
  out.push('- A cobertura documental percorre Projeto/Especificações e seus domínios. Usa arquivos declarados e referências PHP; ausência nesta tabela não significa ausência de documentação no repositório.')
  out.push('- "Tem teste" significa que existe spec de feature com nome parecido, **não** que a cobertura seja adequada.')
  out.push('- Contratos dos recursos ficam nas especificações. Regras de negócio compartilhadas ficam no Domínio quando migradas.')
  out.push('')
  out.push('## Ligado a')
  out.push('')
  out.push('- [Mapeamento de Projeto Existente](../Nucleo/00%20-%20Protocolo/Mapeamento%20de%20Projeto%20Existente.md)')
  out.push('- [_Sobre a Camada de Projeto](_Sobre%20a%20Camada%20de%20Projeto.md)')

  fs.mkdirSync(path.dirname(SAIDA), { recursive: true })
  writeIfChanged(SAIDA, out.join('\n').replace(/\n{3,}/g, '\n\n') + `\n${marca}\n`)

  console.log(`Inventário gerado: ${rel(SAIDA)}`)
  console.log(`  ${modulos.length} módulos · ${rotas.length} rotas · ${modelos.length} modelos · ${repos.length} repositórios`)
  console.log(`  ${semSpec.length} módulo(s) sem especificação no brain`)
}

try {
  main()
} catch (erro) {
  console.error(`Falha ao gerar o inventário: ${erro && erro.message}`)
  process.exit(1)
}
