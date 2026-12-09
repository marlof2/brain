// O QUE É: gerador da base mínima da camada Projeto/.
// O QUE FAZ: cria somente os arquivos iniciais ausentes no destino.
// QUEM USA: manter.cjs durante o comando preparar, sob o lock de brain.sh.
// COMO USAR: ./brain/brain.sh preparar [--name NOME].
const fs = require('node:fs')
const path = require('node:path')

function frontmatter({ title, type, status, when, tags, body, date, extra = [] }) {
  return [
    '---',
    'title: ' + JSON.stringify(title),
    'tipo: ' + type,
    'status: ' + status,
    'quando: ' + JSON.stringify(when),
    'tags:',
    ...tags.map((tag) => '  - ' + tag),
    'atualizado: ' + date,
    ...extra,
    '---',
    '',
    body.trim(),
    '',
  ].join('\n')
}

// Raiz da aplicação Laravel: a do repositório ou `api/` em monorepositório.
function laravelApp(root) {
  for (const dir of ['', 'api']) {
    if (fs.existsSync(path.join(root, dir, 'artisan'))) {
      let version = ''
      try {
        const composer = JSON.parse(fs.readFileSync(path.join(root, dir, 'composer.json'), 'utf8'))
        version = (composer.require || {})['laravel/framework'] || ''
      } catch {}
      return { dir, version }
    }
  }
  return null
}

function prepararProjeto(vault, requestedName, version = 'desconhecida') {
  const root = path.dirname(vault)
  if (!/^(?:[0-9]+\.[0-9]+\.[0-9]+|desconhecida)$/.test(version)) {
    throw new Error('Use uma versão de Núcleo no formato X.Y.Z.')
  }
  if (!fs.lstatSync(path.join(vault, 'Nucleo'), { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error('Núcleo ausente ou inválido. Use brain-setup antes de preparar o Projeto.')
  }
  const directories = ['Projeto', 'Projeto/Especificações', 'Projeto/Domínio', 'Projeto/Decisões',
    'Projeto/Design Técnico', 'Projeto/Produto', 'Projeto/Registros']
  for (const area of directories) {
    const stat = fs.lstatSync(path.join(vault, area), { throwIfNoEntry: false })
    if (stat && !stat.isDirectory()) throw new Error('A área do Brain precisa ser um diretório local: ' + area)
  }
  for (const relative of ['MANIFESTO.md', 'INDICE.md', 'Projeto/_Inventário do Projeto.md',
    'Projeto/Registros/Pendencias.md', 'Projeto/Registros/vinculos.json']) {
    const stat = fs.lstatSync(path.join(vault, relative), { throwIfNoEntry: false })
    if (stat && !stat.isFile()) throw new Error('Esperado arquivo regular no Brain: ' + relative)
  }
  for (const area of directories) fs.mkdirSync(path.join(vault, area), { recursive: true })

  const manifestPath = path.join(vault, 'MANIFESTO.md')
  const projectName = fs.existsSync(manifestPath)
    ? fs.readFileSync(manifestPath, 'utf8').match(/^# Brain — (.+)$/m)?.[1]?.trim()
    : undefined
  const name = projectName || requestedName?.trim().replace(/\s+/g, ' ') || path.basename(root)
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bahia' }).format(new Date())
  const app = laravelApp(root)
  const criar = (relative, content) => {
    const file = path.join(vault, relative)
    const stat = fs.lstatSync(file, { throwIfNoEntry: false })
    if (stat?.isFile()) return
    if (stat) throw new Error('Esperado arquivo regular no Brain: ' + relative)
    fs.writeFileSync(file, content, { encoding: 'utf8', flag: 'wx' })
  }
  criar('Projeto/Registros/.gitignore', '/metricas.html\n/.metricas-*.tmp\n')
  criar('MANIFESTO.md', frontmatter({
    title: 'MANIFESTO',
    type: 'projeto',
    status: 'ativo',
    when: 'Ao localizar a organização e as fontes do Brain.',
    tags: ['entrada-brain'],
    date,
    extra: ['versao_nucleo: ' + version],
    body: `# Brain — ${name}

Conhecimento vivo do projeto. Núcleo herdado: ${version} (\`versao_nucleo\`).

- [Projeto](Projeto/_Sobre%20a%20Camada%20de%20Projeto.md): base de conhecimento deste repositório.
- \`Nucleo/\`: princípios, metodologia e templates reutilizáveis.
- \`INDICE.md\`: mapa gerado das notas.

Veja [Como Usar Este Brain](Nucleo/00%20-%20Protocolo/Como%20Usar%20Este%20Brain.md)
e o [Guia de manutenção](Projeto/Especifica%C3%A7%C3%B5es/Guia.md). Código observado
não vira requisito aprovado automaticamente; use \`a-validar\` até confirmação.`,
  }))

  criar('Projeto/Especificações/Guia.md', frontmatter({
    title: 'Guia de uso',
    type: 'projeto',
    status: 'ativo',
    when: 'Ao iniciar ou retomar mudanças e localizar o fluxo proporcional.',
    tags: ['fluxo-sdd'],
    date,
    body: `# Fluxo proporcional

1. Conferir Git, fontes atuais e a especificação pertinente.
2. Registrar requisitos e critérios de aceite observáveis antes de implementar.
3. Planejar arquivos, dependências e verificações de forma proporcional.
4. Implementar, revisar o diff e executar verificações existentes apropriadas.
5. Atualizar comportamento vigente, evidências datadas e pendências; registrar hashes.

Para toda solicitação não trivial, siga o [RPI](../../Nucleo/07%20-%20Metodologia/RPI%20%E2%80%94%20Research-Plan-Implement.md)
e o [SDD](../../Nucleo/07%20-%20Metodologia/Spec-Driven%20Development.md). Manutenção
documental em [Autoalimentação](Autoalimentacao.md). Modelos em
[Especificação](../../Nucleo/_Templates/Especificacao.md),
[ADR](../../Nucleo/_Templates/ADR.md), [Endpoint](../../Nucleo/_Templates/Endpoint.md)
e [registro proporcional de RPI](../../Nucleo/07%20-%20Metodologia/RPI%20%E2%80%94%20Research-Plan-Implement.md#registro-proporcional).
Stack e convenções em
[Contexto do Projeto](../Design%20T%C3%A9cnico/Contexto%20do%20Projeto.md); dúvidas e
possíveis defeitos em [pendências](../Registros/Pendencias-produto.md).
Precedência em [Como Usar Este Brain](../../Nucleo/00%20-%20Protocolo/Como%20Usar%20Este%20Brain.md).`,
  }))

  criar('Projeto/Especificações/Autoalimentacao.md', frontmatter({
    title: 'Autoalimentação do Brain',
    type: 'projeto',
    status: 'ativo',
    when: 'Ao atualizar notas, registrar fontes ou verificar deriva documental.',
    tags: ['manutencao'],
    date,
    body: `# Manutenção documental

Agentes escrevem significado; a máquina mantém estrutura.

- \`./brain/brain.sh iniciar\` atualiza derivados e informa pendências.
- Depois de revisar notas e fontes, declare \`arquivos:\` e rode
  \`./brain/brain.sh registrar '<nota.md>'\`.
- Antes de encerrar a implementação, execute \`./brain/brain.sh finalizar\`.

Hashes não são aprovação nem teste. Veja o [Guia](Guia.md) para o fluxo completo.`,
  }))

  const backend = app
    ? 'Laravel' + (app.version ? ' ' + app.version : '') + ' em `' + (app.dir || '.') + '/` (composer.json)'
    : 'a confirmar no repositório'
  criar('Projeto/Design Técnico/Contexto do Projeto.md', frontmatter({
    title: 'Contexto e Convenções — ' + name,
    type: 'projeto',
    status: 'a-validar',
    when: 'Sempre antes de aplicar regras genéricas do Brain ao projeto.',
    tags: ['convencoes'],
    date,
    body: `# Contexto do projeto

> Confirme estes dados no repositório antes de promover para \`ativo\`.

- Backend detectado: ${backend}
- Referência da distribuição: PHP/Laravel. Consulte o adaptador de
  [arquitetura](../../Nucleo/Adaptadores/Laravel%20%2B%20PHP/Arquitetura%20em%20Laravel.md)
  e de [testes](../../Nucleo/Adaptadores/Laravel%20%2B%20PHP/Testes%20em%20Laravel%20e%20PHPUnit.md).
- Frontend, banco, autenticação e comandos de teste: a confirmar no repositório.

Preencha as convenções locais a partir do código e da configuração reais. Não
copie convenções de outro projeto. Fluxo em [Guia](../Especifica%C3%A7%C3%B5es/Guia.md).`,
  }))

  criar('Projeto/Produto/PRD.md', frontmatter({
    title: 'PRD — ' + name,
    type: 'produto',
    status: 'rascunho',
    when: 'Ao entender objetivo, usuários e escopo do produto.',
    tags: ['produto'],
    date,
    body: `# PRD — ${name}

O PRD registra a intenção do produto. Se houver um BRD (documento de requisitos de
negócio), use-o como fonte. Registre dúvidas em [Pendências](../Registros/Pendencias-produto.md).

## Problema
## Público
## Proposta de valor
## Escopo atual
## Fora de escopo
## Métricas

Consulte o [Guia](../Especifica%C3%A7%C3%B5es/Guia.md) para o fluxo de especificação.`,
  }))

  criar('Projeto/_Sobre a Camada de Projeto.md', frontmatter({
    title: 'Sobre a Camada de Projeto',
    type: 'contrato-de-area',
    status: 'ativo',
    when: 'Ao decidir se um conhecimento pertence ao Núcleo ou ao Projeto.',
    tags: ['camada-projeto'],
    date,
    body: `# Sobre a camada de Projeto

Comece pelo [inventário](_Invent%C3%A1rio%20do%20Projeto.md) se já houver código.
Registre aqui o conhecimento deste repositório. A metodologia e os modelos
reutilizáveis ficam no [Núcleo](../Nucleo/00%20-%20Protocolo/Como%20Usar%20Este%20Brain.md).

| Onde colocar | O que registrar |
| --- | --- |
| [Produto](Produto/PRD.md) | Objetivo, público, escopo e requisitos de negócio com fonte. |
| [Domínio](Dom%C3%ADnio/_Sobre%20as%20Regras%20de%20Dom%C3%ADnio.md) | Conceitos e regras compartilhadas por vários recursos. |
| [Especificações](Especifica%C3%A7%C3%B5es/Guia.md) | Comportamento exigido de cada recurso e critérios de aceite. |
| [Design Técnico](Design%20T%C3%A9cnico/Contexto%20do%20Projeto.md) | Stack, arquitetura, convenções e verificações. |
| [Decisões](Decis%C3%B5es/_Sobre%20as%20Decis%C3%B5es.md) | Escolhas arquiteturais, alternativas e consequências. |
| [Registros](Registros/Pendencias-produto.md) | Dúvidas e pendências humanas. Vínculos e diagnósticos são mantidos pelos comandos do Brain. |

O \`brain-setup\` cria e mantém esta estrutura inicial. Use \`brain-init\` para
preenchê-la com o conhecimento do repositório atual. Vincule cada nota às
fontes do projeto depois de revisar o que ela afirma.`,
  }))

  criar('Projeto/Domínio/_Sobre as Regras de Domínio.md', frontmatter({
    title: 'Sobre as Regras de Domínio',
    type: 'contrato-de-area',
    status: 'ativo',
    when: 'Ao documentar regras de negócio compartilhadas neste projeto.',
    tags: ['dominio'],
    date,
    body: `# Domínio

Documente aqui conceitos, estados e regras que valem em mais de um recurso ou
canal. Dê um identificador a cada regra e cite a fonte. As especificações de
recursos referenciam a regra em \`dominios:\`. Uma regra exclusiva de um recurso
fica na especificação dele. Veja o [mapa do Projeto](../_Sobre%20a%20Camada%20de%20Projeto.md).`,
  }))

  criar('Projeto/Decisões/_Sobre as Decisões.md', frontmatter({
    title: 'Sobre as Decisões',
    type: 'contrato-de-area',
    status: 'ativo',
    when: 'Ao registrar uma decisão arquitetural ou consultar seus motivos.',
    tags: ['decisao'],
    date,
    body: `# Decisões

Crie um ADR com \`./brain/brain.sh adr titulo-da-decisao\`. Registre o contexto,
a escolha, as alternativas e suas consequências. Uma proposta fica em rascunho
até aprovação. Consulte o [modelo de ADR](../../Nucleo/_Templates/ADR.md).`,
  }))

  criar('Projeto/Registros/Pendencias-produto.md', frontmatter({
    title: 'Pendências de produto e engenharia',
    type: 'registro-autoral',
    status: 'ativo',
    when: 'Ao triar pendências humanas, dúvidas de produto e possíveis defeitos observados.',
    tags: ['pendencias-produto'],
    date,
    body: `# Pendências de produto e engenharia

Registro humano; os utilitários não sobrescrevem esta nota. Prioridade proposta não
é decisão de roadmap e ausência de evidência não equivale a defeito comprovado.
Fluxo no [Guia](../Especifica%C3%A7%C3%B5es/Guia.md).

| ID | Domínio | Descrição | Prioridade proposta | Status | Evidência/origem | Próxima ação |
| --- | --- | --- | --- | --- | --- | --- |`,
  }))
}

module.exports = { prepararProjeto }
