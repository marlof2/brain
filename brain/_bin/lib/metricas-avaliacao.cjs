// Contrato e resumo de avaliações explícitas, com dados numéricos e rótulos.
const fs = require('node:fs')

const criteriosAgente = {
  correcao: 'Correção',
  escopo: 'Escopo',
  evidencias: 'Evidências',
  utilidade: 'Utilidade da entrega'
}
const medidasAgente = {
  duracaoMs: 'Latência em ms',
  chamadas: 'Chamadas',
  entradaSemCache: 'Tokens de entrada sem cache',
  cacheLido: 'Tokens lidos do cache',
  saida: 'Tokens de saída',
  creditosEstimados: 'Créditos estimados',
  custoObservadoUsd: 'Custo observado em US$',
  retrabalhos: 'Retrabalhos',
  corretos: 'Vereditos corretos',
  citacoesCorretas: 'Citações corretas',
  omissoes: 'Omissões',
  falsosPositivos: 'Falsos positivos',
  falsosNegativos: 'Falsos negativos'
}
const medidasRecuperacao = [
  'casosComFonte', 'casosSemFonte', 'acertosNoTopo', 'silenciosCorretos', 'casosComTodasAsFontes',
  'fontesEsperadas', 'sugestoes', 'fontesEncontradas'
]
const resultados = ['passou', 'falhou', 'inconclusivo', 'nao-aplicavel']
const slug = /^[a-z0-9][a-z0-9._-]{0,63}$/
const camposComuns = ['tipo', 'cenario', 'perfil', 'origem', 'amostra', 'cliente', 'modelo', 'criterios', 'medidas']

function objeto(value) {
  return value && typeof value === 'object' && !Array.isArray(value)
}

function validarAvaliacao(value) {
  if (!objeto(value) || Object.keys(value).some(field => !camposComuns.includes(field))) {
    throw new Error('Avaliação tem campos desconhecidos. Envie apenas rótulos, critérios e medidas.')
  }
  const { tipo, cenario, perfil, origem, amostra, cliente, modelo, criterios, medidas } = value
  if (!['agente', 'recuperacao'].includes(tipo) || !['humana', 'deterministica', 'mista'].includes(origem) ||
    !['real', 'sintetica', 'contrato'].includes(amostra)) {
    throw new Error('Informe tipo, origem e amostra reconhecidos.')
  }
  for (const [field, label] of Object.entries({ cenario, perfil, cliente, modelo })) {
    if ((label === undefined && ['cliente', 'modelo'].includes(field))) continue
    if (typeof label !== 'string' || !slug.test(label)) throw new Error('Rótulo inválido em ' + field + '.')
  }
  const permitido = tipo === 'agente' ? Object.keys(medidasAgente) : medidasRecuperacao
  if (medidas !== undefined && (!objeto(medidas) || Object.entries(medidas).some(([field, amount]) =>
    !permitido.includes(field) || !Number.isFinite(amount) || amount < 0 || amount > Number.MAX_SAFE_INTEGER))) {
    throw new Error('Medida desconhecida ou inválida.')
  }
  if (tipo === 'agente') {
    if (!objeto(criterios) || Object.keys(criterios).length !== Object.keys(criteriosAgente).length ||
      Object.keys(criteriosAgente).some(field => !resultados.includes(criterios[field])) ||
      criterios.correcao === 'nao-aplicavel') {
      throw new Error('Informe correção, escopo, evidências e utilidade. Correção sempre é aplicável.')
    }
    return { tipo, cenario, perfil, origem, amostra, cliente, modelo, criterios, medidas }
  }
  if (criterios !== undefined || !medidas || medidasRecuperacao.some(field => !Number.isSafeInteger(medidas[field])) ||
    medidas.acertosNoTopo > Math.min(medidas.casosComFonte, medidas.fontesEncontradas) ||
    medidas.casosComTodasAsFontes > Math.min(medidas.casosComFonte, medidas.fontesEncontradas) ||
    medidas.silenciosCorretos > medidas.casosSemFonte || medidas.fontesEncontradas > medidas.fontesEsperadas ||
    medidas.fontesEncontradas > medidas.sugestoes || medidas.casosComFonte > medidas.fontesEsperadas ||
    medidas.casosComFonte + medidas.casosSemFonte === 0) {
    throw new Error('A recuperação requer contagens completas e coerentes, sem critérios de agente.')
  }
  return { tipo, cenario, perfil, origem, amostra, cliente, modelo, medidas }
}

function lerAvaliacoes(file) {
  if (!fs.existsSync(file)) return { registros: [], invalidos: 0 }
  if (!fs.lstatSync(file).isFile()) throw new Error('Arquivo de avaliações inválido.')
  let invalidos = 0
  const registros = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).flatMap(line => {
    try {
      const { registradoEm, ...rest } = JSON.parse(line)
      if (!Number.isFinite(registradoEm)) throw new Error('data inválida')
      return [{ registradoEm, ...validarAvaliacao(rest) }]
    } catch {
      invalidos++
      return []
    }
  })
  return { registros, invalidos }
}

function gravarAvaliacao(file, value) {
  const record = { registradoEm: Date.now(), ...validarAvaliacao(value) }
  if (fs.existsSync(file)) {
    const info = fs.lstatSync(file)
    if (!info.isFile()) throw new Error('Arquivo de avaliações inválido.')
    if (info.size >= 256 * 1024) fs.renameSync(file, file + '.anterior')
  }
  fs.appendFileSync(file, JSON.stringify(record) + '\n', { mode: 0o600 })
  return record
}

function resumirAvaliacoes(registros) {
  const proporcao = (a, b) => b ? a / b : undefined
  const grupos = new Map()
  for (const { tipo, cenario, perfil, origem, amostra, cliente, modelo, criterios, medidas } of registros) {
    const rotulos = { tipo, cenario, perfil, origem, amostra, cliente, modelo }
    const chave = JSON.stringify(rotulos)
    const grupo = grupos.get(chave) || { ...rotulos, n: 0, medidas: {} }
    grupo.n++
    if (tipo === 'agente') {
      grupo.resultados ??= { aceitos: 0, rejeitados: 0, inconclusivos: 0 }
      grupo.criterios ??= {}
      const values = Object.values(criterios)
      const aceite = values.includes('falhou') ? 'rejeitados' : values.includes('inconclusivo') ? 'inconclusivos' : 'aceitos'
      grupo.resultados[aceite]++
      for (const [field, resultado] of Object.entries(criterios)) {
        const counters = grupo.criterios[field] || {}
        counters[resultado] = (counters[resultado] || 0) + 1
        grupo.criterios[field] = counters
      }
    }
    for (const [field, amount] of Object.entries(medidas || {})) {
      const medida = grupo.medidas[field] || { total: 0, n: 0 }
      medida.total += amount
      medida.n++
      grupo.medidas[field] = medida
    }
    grupos.set(chave, grupo)
  }
  return [...grupos.values()].map(grupo => {
    const total = field => grupo.medidas[field]?.total
    if (grupo.tipo === 'recuperacao') {
      grupo.recuperacao = {
        precisao: proporcao(total('fontesEncontradas'), total('sugestoes')),
        cobertura: proporcao(total('fontesEncontradas'), total('fontesEsperadas')),
        primeiraSugestao: proporcao(total('acertosNoTopo'), total('casosComFonte')),
        coberturaCompleta: proporcao(total('casosComTodasAsFontes'), total('casosComFonte')),
        silencioQuandoSemFonte: proporcao(total('silenciosCorretos'), total('casosSemFonte'))
      }
    } else if (grupo.resultados.aceitos) {
      for (const field of ['creditosEstimados', 'custoObservadoUsd']) {
        if (grupo.medidas[field]?.n === grupo.n) grupo.medidas[field].porAceite = total(field) / grupo.resultados.aceitos
      }
    }
    return grupo
  })
}

function formatarAvaliacoes({ registros, invalidos }, resumo) {
  const number = value => value.toLocaleString('pt-BR', { maximumFractionDigits: 4 })
  const lines = ['', 'Avaliações registradas', '  Total: ' + registros.length]
  if (invalidos) lines.push('  Registros inválidos ignorados: ' + invalidos)
  const titulosRecuperacao = { precisao: 'Precisão', cobertura: 'Cobertura de fontes', primeiraSugestao: 'Primeira sugestão pertinente',
    coberturaCompleta: 'Casos com todas as fontes', silencioQuandoSemFonte: 'Silêncio quando sem fonte' }
  for (const grupo of resumo) {
    const titulo = grupo.tipo === 'agente' ? 'Avaliação de agente' : 'Recuperação de contexto'
    lines.push('', titulo + ' — ' + [grupo.cenario, grupo.perfil, grupo.cliente, grupo.modelo].filter(Boolean).join(' / '))
    lines.push('  Registros: ' + grupo.n + ' · amostra ' + grupo.amostra + ' · evidência ' + grupo.origem)
    if (grupo.recuperacao) {
      const values = grupo.medidas
      lines.push('  Fontes esperadas: ' + values.fontesEsperadas.total + ' · encontradas: ' + values.fontesEncontradas.total +
        ' · sugestões: ' + values.sugestoes.total)
      lines.push('  Fontes omitidas: ' + (values.fontesEsperadas.total - values.fontesEncontradas.total) +
        ' · sugestões fora da referência: ' + (values.sugestoes.total - values.fontesEncontradas.total))
      for (const [field, rate] of Object.entries(grupo.recuperacao)) {
        if (rate !== undefined) lines.push('  ' + titulosRecuperacao[field] + ': ' + (100 * rate).toFixed(1).replace('.', ',') + '%')
      }
      continue
    }
    const { aceitos, rejeitados, inconclusivos } = grupo.resultados
    lines.push('  Aceitos: ' + aceitos + ' · rejeitados: ' + rejeitados + ' · inconclusivos: ' + inconclusivos)
    for (const [field, counters] of Object.entries(grupo.criterios)) {
      lines.push('  ' + criteriosAgente[field] + ': ' + Object.entries(counters).map(([k, v]) => k + ' ' + v).join(', '))
    }
    for (const [field, { total, n, porAceite }] of Object.entries(grupo.medidas)) {
      lines.push('  ' + medidasAgente[field] + ': ' + number(total) + ' (total de ' + n + ')' +
        (porAceite === undefined ? '' : ' · ' + number(porAceite) + ' por aceite'))
    }
  }
  return lines.join('\n')
}

module.exports = { validarAvaliacao, lerAvaliacoes, gravarAvaliacao, resumirAvaliacoes, formatarAvaliacoes }
