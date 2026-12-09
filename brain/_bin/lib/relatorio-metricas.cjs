// Relatório estático gerado a partir dos mesmos registros das métricas.
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const { resumirTurnos, CAMPOS } = require('./metricas-turnos.cjs')
const { resumirAvaliacoes } = require('./metricas-avaliacao.cjs')

function escape(value) {
  return String(value).replace(/[&<>"']/g, char =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])
}
function numero(value) { return Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) }
function percent(value) { return value === undefined ? 'Sem dados' : numero(value * 100) + '%' }
const nomes = { SessionStart: 'Início da sessão', UserPromptSubmit: 'Envio de pedido',
  PreInvocation: 'Antes da interação', Stop: 'Encerramento' }
const criterios = { correcao: 'Correção', escopo: 'Escopo', evidencias: 'Evidências', utilidade: 'Utilidade' }
const medidas = { duracaoMs: 'Tempo total em milissegundos', chamadas: 'Chamadas', entradaSemCache: 'Tokens de entrada sem cache',
  cacheLido: 'Tokens lidos do cache', saida: 'Tokens de saída', creditosEstimados: 'Créditos estimados',
  custoObservadoUsd: 'Custo observado em dólares', retrabalhos: 'Retrabalhos', corretos: 'Vereditos corretos',
  citacoesCorretas: 'Citações corretas', omissoes: 'Omissões', falsosPositivos: 'Falsos positivos', falsosNegativos: 'Falsos negativos' }

function barras(items, max = Math.max(0, ...items.map(item => item.valor))) {
  return '<div class="barras">' + items.map(item => {
    const width = max ? Math.max(0, Math.min(100, item.valor / max * 100)) : 0
    return '<div class="barra"><div class="linha"><span>' + escape(item.nome) + '</span><strong>' +
      escape(item.texto ?? numero(item.valor)) + '</strong></div><div class="trilho"><div class="preenchimento" style="width:' +
      width.toFixed(2) + '%"></div></div></div>'
  }).join('') + '</div>'
}

function grupoAgente(grupo) {
  const r = grupo.resultados
  const resultados = barras([{ nome: 'Aceitos', valor: r.aceitos }, { nome: 'Rejeitados', valor: r.rejeitados },
    { nome: 'Inconclusivos', valor: r.inconclusivos }])
  const detalhes = Object.entries(grupo.criterios).map(([key, counts]) =>
    '<li><strong>' + escape(criterios[key] || key) + '</strong> · ' +
    Object.entries(counts).map(([name, n]) => escape(name) + ' ' + numero(n)).join(', ') + '</li>').join('')
  const valores = Object.entries(grupo.medidas).map(([key, value]) =>
    '<tr><td>' + escape(medidas[key] || key) + '</td><td>' + numero(value.total) +
    '</td><td>' + numero(value.n) + ' de ' + numero(grupo.n) + '</td></tr>').join('')
  return resultados + '<p>O aceite considera correção, respeito ao escopo, evidências e utilidade. ' +
    'Um resultado inconclusivo precisa de mais evidência.</p><ul>' + detalhes +
    '</ul><div class="tabela"><table><thead><tr><th>Medida</th><th>Total</th><th>Registros com dados</th></tr></thead><tbody>' +
    valores + '</tbody></table></div>'
}

function grupoRecuperacao(grupo) {
  const r = grupo.recuperacao
  const itens = [['Precisão das sugestões', r.precisao], ['Fontes esperadas encontradas', r.cobertura],
    ['Primeira sugestão pertinente', r.primeiraSugestao], ['Casos com todas as fontes', r.coberturaCompleta],
    ['Silêncio quando não havia fonte esperada', r.silencioQuandoSemFonte]]
  return barras(itens.filter(([, value]) => value !== undefined).map(([nome, value]) =>
    ({ nome, valor: value, texto: percent(value) })), 1) +
    '<p>Precisão mostra quantas sugestões estavam na lista esperada. Cobertura mostra quantas fontes esperadas foram encontradas. ' +
    'Uma sugestão não confirma que o agente leu a nota. Os percentuais dependem das perguntas e fontes escolhidas para a avaliação.</p>'
}

const abas = {
  atividade: 'Atividade dos hooks',
  turnos: 'Turnos e tokens',
  agente: 'Avaliação de agentes',
  recuperacao: 'Recuperação de contexto'
}

function dataLocal(ms) {
  const date = new Date(ms)
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(value => String(value).padStart(2, '0')).join('-')
}

function painel(aba, eventos, avaliacoes) {
  const vazio = '<div class="painel vazio">Nenhum registro para os filtros selecionados.</div>'
  if (aba === 'atividade') {
    if (!eventos.length) return vazio
    const porEvento = new Map()
    for (const item of eventos) {
      const nome = (nomes[item.event] || item.event || 'Evento desconhecido') + ' · ' + (item.client || 'Cliente não informado')
      porEvento.set(nome, (porEvento.get(nome) || 0) + 1)
    }
    const falhas = eventos.filter(item => item.failure_or_manual_fallback).length
    const continuacoes = eventos.filter(item => item.continued).length
    const duracoes = eventos.map(item => item.duration_ms).filter(value => Number.isFinite(value) && value >= 0).sort((a, b) => a - b)
    const tempos = duracoes.length ? '<p>Em ' + numero(duracoes.length) + ' eventos medidos, metade terminou em até ' +
      numero(duracoes[Math.ceil(duracoes.length / 2) - 1]) + ' ms e 95% em até ' +
      numero(duracoes[Math.ceil(duracoes.length * 0.95) - 1]) + ' ms.</p>' : ''
    const medidos = eventos.filter(item => Number.isFinite(item.tokens_estimated_chars_div_4) && item.tokens_estimated_chars_div_4 >= 0)
    const contexto = medidos.length ? '<p>Os hooks enviaram cerca de ' +
      numero(medidos.reduce((total, item) => total + item.tokens_estimated_chars_div_4, 0)) +
      ' tokens de contexto em ' + numero(medidos.length) + ' eventos medidos. A estimativa considera o texto produzido pelos hooks.</p>' : ''
    return '<article class="painel"><h3>' + numero(eventos.length) + ' eventos</h3><p>' +
      'Os hooks são ações automáticas do Brain, como buscar notas ao receber um pedido. ' +
      numero(falhas) + ' eventos registraram falha ou pediram ação manual. ' + numero(continuacoes) +
      ' pediram continuação.</p>' +
      barras([...porEvento].map(([nome, valor]) => ({ nome, valor }))) + tempos + contexto + '</article>'
  }
  if (aba === 'turnos') {
    const turnos = resumirTurnos(eventos)
    if (!turnos.concluidos) return vazio
    const uso = turnos.uso
    const tokens = uso ? barras([
      { nome: 'Entrada sem cache', valor: uso.input_tokens - uso.cached_input_tokens },
      { nome: 'Entrada em cache', valor: uso.cached_input_tokens },
      { nome: 'Saída', valor: uso.output_tokens }
    ]) : '<p>Nenhum turno tem contadores disponíveis.</p>'
    return '<article class="painel"><h3>' + numero(turnos.concluidos) + ' turnos concluídos</h3><p>' +
      numero(turnos.com_consumo) + ' com tokens informados pelo cliente.' +
      (turnos.tempo_mediano_ms === undefined ? '' : ' Tempo mediano do pedido ao encerramento ' +
        numero(turnos.tempo_mediano_ms / 1000) + ' s.') + '</p>' + tokens +
      '<p>Entrada em cache é a parte do contexto que o cliente reaproveitou. A soma cobre os turnos com contadores.</p><p>' +
      numero(turnos.notas_sugeridas) + ' notas sugeridas. Houve ' + numero(turnos.notas_mencionadas) +
      ' menções pelo caminho da nota nas ' + numero(turnos.com_resposta_observavel) + ' respostas observadas.</p></article>'
  }
  if (!avaliacoes.length) return vazio
  return resumirAvaliacoes(avaliacoes).map(grupo => {
    const nome = [grupo.cenario, grupo.perfil, grupo.cliente, grupo.modelo].filter(Boolean).join(' · ')
    return '<article class="painel"><h3>' + escape(nome) + '</h3><p class="meta">' + numero(grupo.n) +
      ' registro(s) · amostra ' + escape(grupo.amostra) + ' · avaliação ' + escape(grupo.origem) + '</p>' +
      (grupo.tipo === 'agente' ? grupoAgente(grupo) : grupoRecuperacao(grupo)) + '</article>'
  }).join('')
}

function iniciarPainel() {
  const { eventos, avaliacoes } = JSON.parse(document.getElementById('dados').textContent)
  const form = document.getElementById('filtros')
  const botoes = [...document.querySelectorAll('[role="tab"]')]
  const situacao = document.getElementById('situacao')
  const semDado = '__nao_informado__'
  const extrasPorAba = {
    atividade: ['evento'],
    turnos: ['modelo'],
    agente: ['modelo', 'cenario', 'perfil', 'amostra'],
    recuperacao: ['modelo', 'cenario', 'perfil', 'amostra']
  }
  let aba = 'atividade'

  function linhas() {
    if (aba === 'atividade') return eventos
    if (aba === 'turnos') return eventos.filter(item => item.turno)
    return avaliacoes.filter(item => item.tipo === aba)
  }

  function campo(item, id) {
    if (id === 'cliente') return item.client ?? item.cliente
    if (id === 'modelo') return item.turno?.modelo ?? item.modelo
    if (id === 'evento') return item.event
    return item[id]
  }

  function atualizarOpcoes() {
    for (const select of form.querySelectorAll('select')) {
      const id = select.name
      const visivel = id === 'cliente' || extrasPorAba[aba].includes(id)
      select.closest('label').hidden = !visivel
      if (!visivel) continue
      const anterior = select.value
      const valores = [...new Set(linhas().map(item => campo(item, id) ?? semDado))]
      valores.sort((a, b) => a.localeCompare(b, 'pt-BR'))
      select.replaceChildren(new Option('Todos', ''), ...valores.map(value =>
        new Option(value === semDado ? 'Não informado' : id === 'evento' ? nomes[value] || value : value, value)))
      select.value = valores.includes(anterior) ? anterior : ''
    }
  }

  function atualizar() {
    const [de, ate] = ['de', 'ate'].map(id => form.elements[id].value)
    const painelAtual = document.getElementById('painel-' + aba)
    const lista = linhas()
    if (de && ate && de > ate) {
      situacao.textContent = 'A data inicial precisa ser anterior ou igual à final.'
      painelAtual.querySelector('.conteudo').innerHTML = ''
      return
    }
    const campos = ['cliente', ...extrasPorAba[aba]]
    const filtrados = lista.filter(item => {
      const instante = item.registradoEm ?? item.timestamp * 1000
      if ((de || ate) && !Number.isFinite(instante)) return false
      if (de || ate) {
        const dia = dataLocal(instante)
        if ((de && dia < de) || (ate && dia > ate)) return false
      }
      return campos.every(id => !form.elements[id].value ||
        (campo(item, id) ?? semDado) === form.elements[id].value)
    })
    situacao.textContent = numero(filtrados.length) + ' de ' + numero(lista.length) + ' registros exibidos'
    painelAtual.querySelector('.conteudo').innerHTML = aba === 'atividade' || aba === 'turnos'
      ? painel(aba, filtrados, []) : painel(aba, [], filtrados)
  }

  function ativar(botao) {
    if (aba !== botao.dataset.aba) {
      for (const select of form.querySelectorAll('select:not([name="cliente"])')) select.value = ''
    }
    aba = botao.dataset.aba
    for (const candidato of botoes) {
      const atual = candidato === botao
      candidato.setAttribute('aria-selected', String(atual))
      candidato.tabIndex = atual ? 0 : -1
      document.getElementById(candidato.getAttribute('aria-controls')).hidden = !atual
    }
    atualizarOpcoes()
    atualizar()
  }

  for (const [index, botao] of botoes.entries()) {
    botao.addEventListener('click', () => ativar(botao))
    botao.addEventListener('keydown', event => {
      const destinos = { ArrowRight: (index + 1) % botoes.length, ArrowLeft: (index + botoes.length - 1) % botoes.length,
        Home: 0, End: botoes.length - 1 }
      if (!Object.hasOwn(destinos, event.key)) return
      event.preventDefault()
      const destino = botoes[destinos[event.key]]
      ativar(destino)
      destino.focus()
    })
  }
  form.addEventListener('submit', event => event.preventDefault())
  form.addEventListener('change', atualizar)
  document.getElementById('limpar-filtros').addEventListener('click', () => {
    form.reset()
    for (const select of form.querySelectorAll('select')) select.value = ''
    atualizar()
  })
  document.getElementById('abas').hidden = false
  form.hidden = false
  ativar(botoes[0])
}

function renderizar({ records, evaluation, ligadas }) {
  const registros = evaluation.registros
  const eventos = records.map(({ event, client, timestamp, continued, failure_or_manual_fallback, turno,
    duration_ms, tokens_estimated_chars_div_4 }) => ({
    event: typeof event === 'string' ? event : undefined,
    client: typeof client === 'string' ? client : undefined,
    timestamp, continued, failure_or_manual_fallback, turno, duration_ms, tokens_estimated_chars_div_4
  }))
  // Escapa o delimitador HTML para manter todo dado dentro do bloco JSON.
  const dados = JSON.stringify({ eventos, avaliacoes: registros }).replace(/</g, '\\u003c')
  const script = [numero, escape, percent, barras, grupoAgente, grupoRecuperacao, dataLocal, resumirTurnos,
    resumirAvaliacoes, painel, iniciarPainel].map(fn => fn.toString()).join('\n')
  const telas = Object.entries(abas)
  const botoes = telas.map(([id, label]) => `<button type="button" role="tab" id="aba-${id}"
    aria-controls="painel-${id}" aria-selected="false" data-aba="${id}">${label}</button>`).join('')
  const secoes = telas.map(([id, label]) => `<section role="tabpanel" tabindex="0" id="painel-${id}" aria-labelledby="aba-${id}">
    <h2>${label}</h2><div class="conteudo">${painel(id, eventos, registros.filter(item => item.tipo === id))}</div></section>`).join('')
  const escolhas = Object.entries({ cliente: 'Cliente', evento: 'Evento', modelo: 'Modelo', cenario: 'Cenário',
    perfil: 'Perfil', amostra: 'Tipo de amostra' }).map(([id, label]) =>
    `<label>${label}<select name="${id}"></select></label>`).join('')
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Métricas do Brain</title><style>
:root { color-scheme: light; --ink:#14293a; --muted:#536879; --line:#dbe5e7; --accent:#147568; --paper:#f3f7f5; }
* { box-sizing:border-box; } [hidden] { display:none !important; }
body { margin:0; background:var(--paper); color:var(--ink); font:16px/1.55 system-ui,sans-serif; }
header { background:#153c3b; color:white; padding:38px max(24px, calc((100vw - 1080px)/2)); }
header p { color:#d3e8e3; margin:7px 0 0; }
h1 { margin:0; line-height:1.15; font-size:clamp(30px,5vw,46px); }
main { max-width:1128px; margin:auto; padding:22px 24px 60px; }
h2 { font-size:24px; margin:25px 0 12px; } h3 { margin:0; overflow-wrap:anywhere; }
p { color:var(--muted); }
[role="tablist"] { display:flex; gap:6px; overflow-x:auto; border-bottom:1px solid var(--line); }
button, select, input { font:inherit; color:var(--ink); }
button,select,input { border:1px solid var(--line); border-radius:7px; padding:7px 10px; background:white; }
button { cursor:pointer; }
[role="tab"] { white-space:nowrap; border-radius:8px 8px 0 0; border-bottom:0; }
[role="tab"][aria-selected="true"] { background:#153c3b; color:white; border-color:#153c3b; }
:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
form,.painel,details { background:white; border:1px solid var(--line); border-radius:12px; padding:18px; margin:12px 0; }
.campos { display:grid; grid-template-columns:repeat(auto-fit,minmax(146px,1fr)); gap:10px; }
label { display:grid; gap:4px; font-weight:600; font-size:14px; min-width:0; }
input,select { width:100%; min-width:0; font-size:14px; font-weight:400; }
.acoes { display:flex; flex-wrap:wrap; align-items:center; gap:12px; margin-top:12px; }
.meta,footer,output { color:var(--muted); font-size:14px; }
.linha { display:flex; justify-content:space-between; gap:16px; }
.barra { margin:12px 0; }.trilho { height:9px; background:#e6eeeb; border-radius:10px; overflow:hidden; }
.preenchimento { height:100%; background:var(--accent); border-radius:10px; }
.tabela { overflow:auto; } table { border-collapse:collapse; width:100%; font-size:14px; }
td,th { text-align:left; border-bottom:1px solid var(--line); padding:8px; } ul { padding-left:20px; }
.vazio { color:var(--muted); } summary { cursor:pointer; font-weight:600; }
.perigo { border-color:#f1d6d1; } code { overflow-wrap:anywhere; }
footer { margin-top:26px; }
@media(max-width:600px) { header,main { padding-left:16px; padding-right:16px; } }
</style></head><body><header><h1>Métricas do Brain</h1>
<p>Coleta automática ${ligadas ? 'ligada' : 'desligada'}. Relatório atualizado em ${escape(new Date().toLocaleString('pt-BR'))}.</p></header><main>
<div id="abas" role="tablist" aria-label="Seções das métricas" hidden>${botoes}</div>
<form id="filtros" aria-label="Filtros de métricas" hidden>
<div class="campos"><label>Data inicial<input type="date" name="de"></label>
<label>Data final<input type="date" name="ate"></label>${escolhas}</div>
<div class="acoes"><button id="limpar-filtros" type="button">Limpar filtros</button>
<output id="situacao" aria-live="polite"></output></div></form>
${secoes}
<details class="perigo"><summary>Limpar histórico das métricas</summary>
<p>Para apagar os registros do Brain e regenerar este relatório vazio, confirme no terminal com
<code>./brain/brain.sh metricas limpar --confirmar</code>. Depois, atualize a página.</p></details>
<footer>Os dados vêm do histórico local deste checkout. Simulações e medições reais aparecem com seu tipo de amostra.</footer>
<script type="application/json" id="dados">${dados}</script>
<script>'use strict';
const nomes = ${JSON.stringify(nomes)}, criterios = ${JSON.stringify(criterios)}, medidas = ${JSON.stringify(medidas)}, CAMPOS = ${JSON.stringify(CAMPOS)};
${script}
iniciarPainel();
</script></main></body></html>`
}

function salvar(root, dados) {
  const dir = path.join(root, 'brain', 'Projeto', 'Registros')
  fs.mkdirSync(dir, { recursive: true })
  const destino = path.join(dir, 'metricas.html')
  const temporario = path.join(dir, '.metricas-' + process.pid + '-' + crypto.randomBytes(6).toString('hex') + '.tmp')
  try {
    fs.writeFileSync(temporario, renderizar(dados), { mode: 0o600, flag: 'wx' })
    fs.renameSync(temporario, destino)
  } finally {
    try { fs.unlinkSync(temporario) } catch (error) { if (error.code !== 'ENOENT') throw error }
  }
  return destino
}
module.exports = { renderizar, salvar }
