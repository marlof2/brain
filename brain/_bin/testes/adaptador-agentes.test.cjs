#!/usr/bin/env node
// O QUE É: suíte de contrato do adaptador de hooks, escrita com `node:test`.
// O QUE FAZ: monta um Brain temporário com um wrapper simulado e verifica
// início, sugestões, deduplicação, respostas do Stop e fallback.
// QUEM USA: mantenedores do Brain ao conferir mudanças no adaptador.
// COMO USAR: `node --test brain/_bin/testes/adaptador-agentes.test.cjs`.
// A suíte verifica as respostas do adaptador em isolamento. O disparo
// automático dos hooks depende da configuração e execução do cliente.

const { test, describe, beforeEach, afterEach } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { spawnSync } = require('node:child_process')

const SOURCE = path.resolve(__dirname, '../hooks/adaptador-agentes.cjs')

describe('Testes de contrato do adaptador-agentes.cjs', () => {
  let tempDir
  let root
  let binDir
  let script
  let env

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-hook-test-'))
    root = tempDir
    binDir = path.join(root, 'brain/_bin')
    fs.mkdirSync(path.join(binDir, 'hooks'), { recursive: true })
    fs.mkdirSync(path.join(binDir, 'lib'), { recursive: true })
    script = path.join(binDir, 'hooks/adaptador-agentes.cjs')
    fs.copyFileSync(SOURCE, script)
    fs.copyFileSync(path.resolve(__dirname, '../lib/metricas-avaliacao.cjs'), path.join(binDir, 'lib/metricas-avaliacao.cjs'))
    fs.copyFileSync(path.resolve(__dirname, '../lib/relatorio-metricas.cjs'), path.join(binDir, 'lib/relatorio-metricas.cjs'))
    fs.copyFileSync(path.resolve(__dirname, '../lib/metricas-turnos.cjs'), path.join(binDir, 'lib/metricas-turnos.cjs'))
    fs.copyFileSync(path.join(__dirname, '../lib/lib-brain.cjs'), path.join(binDir, 'lib/lib-brain.cjs'))
    fs.chmodSync(script, 0o755)

    const notesDir = path.join(root, 'brain/Projeto/Especificações')
    fs.mkdirSync(notesDir, { recursive: true })
    fs.writeFileSync(path.join(notesDir, 'Hooks.md'), '# Hooks\n', 'utf8')

    fs.writeFileSync(
      path.join(root, 'brain/INDICE.md'),
      '- **[Hooks do Brain](Projeto/Especifica%C3%A7%C3%B5es/Hooks.md)** — Ao configurar hooks ativos.\n',
      'utf8'
    )

    const wrapper = path.join(root, 'brain/brain.sh')
    fs.writeFileSync(
      wrapper,
      '#!/bin/sh\n' +
      'printf "%s\\n" "$1" >> "$(dirname "$0")/actions.log"\n' +
      'if [ "$1" = conferir ] && [ -f "$(dirname "$0")/infra.fail" ]; then\n' +
      '  echo "infraestrutura indisponível"\n' +
      '  exit 1\n' +
      'fi\n' +
      'if [ "$1" = harness ] && [ -f "$(dirname "$0")/harness.fail" ]; then\n' +
      '  echo "contratos da infraestrutura: FALHOU"\n' +
      '  exit 1\n' +
      'fi\n' +
      'if [ "$1" = harness ]; then exit 0; fi\n' +
      'if [ -d .git ]; then git status --porcelain=v2 --branch -z --untracked-files=all; else printf "%s" "# branch.oid (initial)"; fi | node tmp/estado-teste.cjs\n',
      'utf8'
    )
    fs.chmodSync(wrapper, 0o755)

    env = { ...process.env }
    delete env.BRAIN_HARNESS
    const stateDir = path.join(root, 'tmp')
    fs.mkdirSync(stateDir, { recursive: true })
    env.TMPDIR = stateDir
    env.XDG_CONFIG_HOME = path.join(root, 'config')
    fs.writeFileSync(path.join(stateDir, 'estado-teste.cjs'), `
      const fs = require('node:fs')
      const { workState } = require('../brain/_bin/lib/lib-brain.cjs')
      const pendencias = fs.existsSync('brain/pending.fail') ? ['ajuste necessário'] : []
      const estado = workState(process.cwd(), fs.readFileSync(0))
      console.log(JSON.stringify({ pendencias, estado }))
      process.exitCode = pendencias.length ? 1 : 0
    `)
  })

  afterEach(() => {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true })
    } catch {}
  })

  function runHook(event, payload, client, extraEnv = {}) {
    const raw = typeof payload === 'string' ? payload : JSON.stringify(payload)
    const result = spawnSync('node', [script, event, ...(client ? [client] : [])], {
      input: raw,
      encoding: 'utf8',
      cwd: root,
      env: { ...env, ...extraEnv }
    })
    assert.equal(result.status, 0, result.stderr)
    assert.equal(result.stderr, '')
    return JSON.parse(result.stdout)
  }

  function metricas(args, input) {
    const result = spawnSync(process.execPath, [script, 'metricas', ...args], { cwd: root, env, encoding: 'utf8', input })
    assert.equal(result.status, 0, result.stderr)
    return result.stdout
  }

  test('coleta só no ciclo ativo e mede a diferença de tokens do turno sem persistir texto', () => {
    const submit = (turn_id, session_id = 'sessão') => runHook('UserPromptSubmit',
      { turn_id, session_id, prompt: 'revise os hooks: texto privado' }, 'codex')
    submit('antes', 'sessão anterior')
    assert.equal(JSON.parse(metricas(['--json'])).retained_events, 0)
    metricas(['ligar'])
    submit('turno')
    const transcript_path = path.join(root, 'transcript.jsonl')
    const token = (input_tokens, cached_input_tokens, output_tokens) => ({
      type: 'event_msg', payload: { type: 'token_count', info: { total_token_usage: { input_tokens, cached_input_tokens, output_tokens } } }
    })
    fs.writeFileSync(transcript_path, [
      token(100, 30, 10), { type: 'event_msg', payload: { type: 'task_started', turn_id: 'turno' } },
      token(170, 50, 19)
    ].map(item => JSON.stringify(item)).join('\n') + '\n')
    const stop = turn_id => runHook('Stop', { turn_id, session_id: 'sessão', transcript_path, model: 'gpt-6.2-sol',
      last_assistant_message: 'texto privado brain/Projeto/Especificações/Hooks.md' }, 'codex')
    stop('turno')
    stop('turno')
    submit('ciclo-antigo')
    metricas(['desligar'])
    stop('ciclo-antigo')
    metricas(['ligar'])
    stop('ciclo-antigo')
    const report = metricas(['--json'])
    assert.doesNotMatch(report, /texto privado|transcript\.jsonl/)
    const { turnos } = JSON.parse(report)
    assert.equal(turnos.concluidos, 1)
    assert.equal(turnos.notas_mencionadas, 1)
    assert.deepEqual(turnos.uso, { input_tokens: 70, cached_input_tokens: 20, output_tokens: 9 })
  })

  test('resumo agrega tempos do Stop e aceita registros antigos', () => {
    metricas(['ligar'])
    runHook('Stop', { session_id: 'metricas' }, 'codex')
    const result = spawnSync('node', [script, 'metricas', '--resumo', '--json'], { encoding: 'utf8', cwd: root, env })
    assert.equal(result.status, 0, result.stderr)
    const report = JSON.parse(result.stdout)
    assert.equal(report.retained_events, 1)
    assert.equal(report.events['Stop/codex'].measures.conferir_ms.n, 1)
    assert.equal(report.events['Stop/codex'].measures.lock_wait_ms.n, 1)
    const readable = spawnSync('node', [script, 'metricas'], { encoding: 'utf8', cwd: root, env })
    assert.equal(readable.status, 0, readable.stderr)
    const visual = fs.readFileSync(path.join(root, 'brain/Projeto/Registros/metricas.html'), 'utf8')
    assert.match(visual, /Métricas do Brain/)
    assert.match(visual, /Encerramento/)
    assert.match(visual, /Avaliação de agentes/)
    assert.match(visual, /Recuperação de contexto/)
    assert.match(visual, /Limpar filtros/)
    assert.match(readable.stdout, /Encerramento — codex/)
    assert.match(readable.stdout, /Conferência: mediana/)
  })

  test('limpeza confirmada apaga histórico deste checkout e reemite o relatório vazio', () => {
    metricas(['ligar'])
    runHook('UserPromptSubmit', { session_id: 'limpeza', turn_id: 'pendente' }, 'codex')
    metricas(['--registrar-avaliacao'], JSON.stringify({
      tipo: 'agente', cenario: 'limpeza-teste', perfil: 'teste', origem: 'humana', amostra: 'real',
      criterios: { correcao: 'passou', escopo: 'passou', evidencias: 'passou', utilidade: 'passou' }
    }))
    metricas([])
    const html = path.join(root, 'brain/Projeto/Registros/metricas.html')
    const before = JSON.parse(metricas(['--resumo', '--json']))
    const state = path.dirname(before.file)
    const prefix = before.file.slice(0, -'.metrics.jsonl'.length)
    const pending = fs.readdirSync(state).find(name => name.endsWith('.turno.json'))
    assert.ok(pending)
    assert.match(fs.readFileSync(html, 'utf8'), /limpeza-teste/)
    fs.copyFileSync(before.file, prefix + '.metrics.previous.jsonl')
    fs.copyFileSync(prefix + '.avaliacoes.jsonl', prefix + '.avaliacoes.jsonl.anterior')
    const other = path.join(state, 'outro-checkout.metrics.jsonl')
    fs.writeFileSync(other, 'outro checkout')

    const declined = spawnSync(process.execPath, [script, 'metricas', 'limpar'], { cwd: root, env, encoding: 'utf8' })
    assert.equal(declined.status, 1)
    assert.match(declined.stderr, /--confirmar/)
    assert.equal(JSON.parse(metricas(['--resumo', '--json'])).retained_events, 1)

    assert.match(metricas(['limpar', '--confirmar']), /Histórico das métricas limpo/)
    const cleared = JSON.parse(metricas(['--resumo', '--json']))
    assert.equal(cleared.retained_events, 0)
    assert.deepEqual(cleared.avaliacoes.grupos, [])
    assert.equal(cleared.ligadas, true)
    assert.deepEqual(fs.readdirSync(state).filter(name => /metrics|avaliacoes|turno/.test(name)), [path.basename(other)])
    assert.doesNotMatch(fs.readFileSync(html, 'utf8'), /limpeza-teste/)
    runHook('Stop', { session_id: 'limpeza', turn_id: 'pendente' }, 'codex')
    const after = JSON.parse(metricas(['--resumo', '--json']))
    assert.equal(after.retained_events, 1)
    assert.equal(after.turnos.concluidos, 0)
    metricas(['desligar'])
    metricas(['limpar', '--confirmar'])
    assert.equal(JSON.parse(metricas(['--json'])).ligadas, false)
  })

  test('relatório apresenta contexto e notas sugeridas', () => {
    metricas(['ligar'])
    runHook('UserPromptSubmit', { session_id: 'resumo-contexto', prompt: 'revise os hooks' }, 'codex')
    const result = spawnSync('node', [script, 'metricas'], { encoding: 'utf8', cwd: root, env })
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /Caracteres de contexto enviados pelos hooks: \d+/)
    assert.match(result.stdout, /Tokens aproximados do contexto: \d+/)
    assert.match(result.stdout, /brain\/Projeto\/Especificações\/Hooks\.md/)
    assert.match(result.stdout, /Sugestões repetidas evitadas: 0/)
  })

  test('registra avaliação humana e recuperação com rótulos, aceite e medidas separadas', () => {
    metricas(['ligar'])
    const call = (args, input) => spawnSync(process.execPath, [script, 'metricas', ...args],
      { cwd: root, env, encoding: 'utf8', input })
    const agent = { tipo: 'agente', cenario: 'revisao', perfil: 'amostra', origem: 'humana', amostra: 'real',
      criterios: { correcao: 'passou', escopo: 'passou', evidencias: 'passou', utilidade: 'passou' },
      medidas: { creditosEstimados: 2, chamadas: 1 } }
    assert.equal(call(['--registrar-avaliacao'], JSON.stringify(agent)).status, 0)
    const rejected = { ...agent, criterios: { ...agent.criterios, escopo: 'falhou' },
      medidas: { creditosEstimados: 1 } }
    assert.equal(call(['--registrar-avaliacao'], JSON.stringify(rejected)).status, 0)
    const recovery = { tipo: 'recuperacao', cenario: 'busca', perfil: 'amostra', origem: 'deterministica',
      amostra: 'contrato', medidas: { casosComFonte: 2, casosSemFonte: 1, acertosNoTopo: 1, silenciosCorretos: 1,
        casosComTodasAsFontes: 1, fontesEsperadas: 4, sugestoes: 3, fontesEncontradas: 2 } }
    assert.equal(call(['--registrar-avaliacao'], JSON.stringify(recovery)).status, 0)
    assert.equal(call(['--registrar-avaliacao'], JSON.stringify({ ...agent, prompt: 'dado privado' })).status, 1)
    assert.equal(call(['--registrar-avaliacao'], '{ dado privado').status, 1)
    const report = JSON.parse(call(['--resumo', '--json']).stdout)
    assert.equal(report.retained_events, 0)
    const [first, second] = report.avaliacoes.grupos
    assert.deepEqual(first.resultados, { aceitos: 1, rejeitados: 1, inconclusivos: 0 })
    assert.equal(first.medidas.creditosEstimados.porAceite, 3)
    assert.equal(first.medidas.chamadas.n, 1)
    assert.equal(second.recuperacao.precisao, 2 / 3)
    assert.equal(second.recuperacao.cobertura, 0.5)
    const readable = call([]).stdout
    assert.match(readable, /Avaliação de agente .*revisao/)
    assert.match(readable, /Recuperação de contexto .*busca/)
    assert.match(readable, /Precisão: 66,7%/)
    const raw = JSON.parse(call(['--json']).stdout)
    assert.equal(raw.avaliacoes.registros.length, 3)
    assert.doesNotMatch(JSON.stringify(raw), /dado privado/)
  })

  test('SessionStart retorna protocolo e não muta o repositório (Codex)', () => {
    const output = runHook('SessionStart', { session_id: 'session-start' })
    assert.equal(output.hookSpecificOutput.hookEventName, 'SessionStart')
    assert.match(output.hookSpecificOutput.additionalContext, /siga AGENTS\.md/)
    assert.equal(fs.existsSync(path.join(root, 'brain/actions.log')), false)
  })

  test('UserPromptSubmit com match retorna caminho', () => {
    const output = runHook('UserPromptSubmit', { prompt: 'revise os hooks' })
    const ctx = output.hookSpecificOutput.additionalContext
    assert.match(ctx, /brain\/Projeto\/Especificações\/Hooks\.md/)
  })

  test('especificação recupera domínio referenciado sem injetar corpo', () => {
    const specDir = path.join(root, 'brain/Projeto/Especificações')
    const domainDir = path.join(root, 'brain/Projeto/Domínio')
    fs.mkdirSync(domainDir, { recursive: true })
    fs.writeFileSync(path.join(specDir, 'Reserva.md'), [
      '---', 'title: "Remarcação pública"', 'dominios:',
      '  - brain/Projeto/Domínio/Agendamentos.md', '---', '# Reserva'
    ].join('\n'))
    fs.writeFileSync(path.join(domainDir, 'Agendamentos.md'), [
      '---', 'title: "Domínio agenda"', 'status: a-validar', '---', 'CORPO_NAO_INJETAR'
    ].join('\n'))
    fs.appendFileSync(path.join(root, 'brain/INDICE.md'),
      '- **[Remarcação pública](Projeto/Especifica%C3%A7%C3%B5es/Reserva.md)** — Remarcação pública.\n')
    const payload = { prompt: 'remarcação pública', session_id: 'domain-session' }
    const ctx = runHook('UserPromptSubmit', payload).hookSpecificOutput.additionalContext
    assert.match(ctx, /Reserva\.md/)
    assert.match(ctx, /Agendamentos\.md/)
    assert.match(ctx, /a-validar/)
    assert.doesNotMatch(ctx, /CORPO_NAO_INJETAR/)
    assert.doesNotMatch(runHook('UserPromptSubmit', payload).hookSpecificOutput.additionalContext, /Reserva\.md|Agendamentos\.md/)
    fs.appendFileSync(path.join(domainDir, 'Agendamentos.md'), '\nRevisão da fonte')
    const updated = runHook('UserPromptSubmit', payload).hookSpecificOutput.additionalContext
    assert.match(updated, /Agendamentos\.md/)
    assert.doesNotMatch(updated, /Reserva\.md/)
  })

  test('UserPromptSubmit sem match informa ausência do modelo', () => {
    const output = runHook('UserPromptSubmit', { prompt: 'xyzzy' })
    assert.match(output.hookSpecificOutput.additionalContext, /modelo deste evento indisponível/)
  })

  test('UserPromptSubmit deduplica caminhos por sessão', () => {
    const payload = { prompt: 'revise os hooks', session_id: 'same-session' }
    const first = runHook('UserPromptSubmit', payload)
    assert.ok(first.hookSpecificOutput)
    const second = runHook('UserPromptSubmit', payload)
    assert.doesNotMatch(second.hookSpecificOutput.additionalContext, /Hooks\.md/)
  })

  test('falha de índice faz fallback sem bloquear', () => {
    fs.unlinkSync(path.join(root, 'brain/INDICE.md'))
    const output = runHook('UserPromptSubmit', { prompt: 'hooks', model: 'gpt-6.1-terra' })
    assert.match(output.systemMessage, /ciclo manual/)
    assert.match(output.hookSpecificOutput.additionalContext, /gpt-6\.1-terra/)
  })

  test('Stop sem pendências retorna objeto vazio', () => {
    const output = runHook('Stop', {})
    assert.deepEqual(output, {})
    const actions = fs.readFileSync(path.join(root, 'brain/actions.log'), 'utf8').trim().split('\n')
    assert.deepEqual(actions, ['conferir'])
  })

  test('Stop com pendências devolve uma continuação ao agente no Codex e no Claude', () => {
    fs.writeFileSync(path.join(root, 'brain/pending.fail'), '')
    for (const client of ['codex', 'claude']) {
      const output = runHook('Stop', { session_id: client + '-stop' }, client)
      assert.equal(output.decision, 'block')
      assert.match(output.reason, /1 pendência/)
      assert.match(output.reason, /apenas de leitura/)
      assert.doesNotMatch(output.reason, /ajuste necessário/)
      assert.deepEqual(runHook('Stop', { session_id: client + '-stop' }, client), {})
    }
  })

  test('Stop Codex e Claude respeitam pausa exata sem dispensar verificações do turno posterior', () => {
    const git = (...args) => spawnSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', ...args], { cwd: root })
    fs.writeFileSync(path.join(root, '.gitignore'), 'tmp/\nbrain/actions.log\nbrain/*.fail\n')
    git('init', '-q'); git('add', '.'); git('commit', '-qm', 'base')
    fs.writeFileSync(path.join(root, 'brain/Projeto/Especificações/Hooks.md'), '# Alterada\n')
    fs.writeFileSync(path.join(root, 'brain/pending.fail'), '')
    const aviso = [
      '**Model Routing — troca recomendada**', '- Modelo atual: gpt-6.1-terra',
      '- Modelo recomendado: gpt-6.2-sol', '- Raciocínio recomendado: high',
      '- Etapa: implementação', '- Motivo: escopo delimitado',
      'Aguardando troca de modelo ou autorização para continuar com o atual.'
    ].join('\n')
    const aprovacao = [
      '**Model Routing — aprovação de subagente**', '- Tarefa: revisar diff',
      '- Modelo recomendado: gpt-6.2-astra', '- Raciocínio recomendado: high',
      '- Motivo: revisão complexa', '- Alternativa: gpt-6.2-sol',
      'Aguardando sua escolha antes de iniciar o subagente.'
    ].join('\n')
    for (const client of ['codex', 'claude']) {
      const sessao = 'pausa-routing-' + client
      if (fs.existsSync(path.join(root, 'brain/actions.log'))) fs.rmSync(path.join(root, 'brain/actions.log'))
      assert.deepEqual(runHook('Stop', { session_id: sessao, last_assistant_message: aviso }, client), {})
      assert.equal(fs.existsSync(path.join(root, 'brain/actions.log')), false)
      const soEsforco = aviso.replace('- Modelo recomendado: gpt-6.2-sol', '- Modelo recomendado: gpt-6.1-terra')
        .replace('Aguardando troca de modelo ou autorização para continuar com o atual.',
          'Aguardando ajuste de modelo ou esforço, ou autorização para continuar com a configuração atual.')
      assert.deepEqual(runHook('Stop', { session_id: sessao, last_assistant_message: soEsforco }, client), {})
      const formatado = aviso.replace('**Model Routing — troca recomendada**', '### Model Routing — troca recomendada')
        .replace('- Modelo atual:', '- **Modelo atual:**')
        .replace('\nAguardando troca', '\n  Aguardando troca')
      assert.deepEqual(runHook('Stop', { session_id: sessao, last_assistant_message: formatado }, client), {})
      assert.deepEqual(runHook('Stop', { session_id: sessao, last_assistant_message: aprovacao }, client), {})
      assert.equal(runHook('Stop', { session_id: 'aprova-incompleta-' + client, last_assistant_message: aprovacao.replace('- Alternativa: gpt-6.2-sol\n', '') }, client).decision, 'block')
      assert.equal(runHook('Stop', { session_id: 'aprova-extra-' + client, last_assistant_message: aprovacao + '\nextra' }, client).decision, 'block')
      assert.equal(runHook('Stop', { session_id: sessao }, client).decision, 'block')
      assert.equal(runHook('Stop', { session_id: 'extra-' + client, last_assistant_message: aviso + '\nextra' }, client).decision, 'block')
      assert.equal(runHook('Stop', { session_id: 'citacao-' + client, last_assistant_message: 'Exemplo:\n' + aviso }, client).decision, 'block')
      assert.equal(runHook('Stop', { session_id: 'incompleto-' + client, last_assistant_message: aviso.replace('- Motivo: escopo delimitado\n', '') }, client).decision, 'block')
      assert.equal(runHook('Stop', { session_id: 'vazio-' + client, last_assistant_message: ' \n' }, client).decision, 'block')
    }
  })

  test('Stop com pendências e stop_hook_active não repete continuação', () => {
    fs.writeFileSync(path.join(root, 'brain/pending.fail'), '')
    const output = runHook('Stop', { stop_hook_active: true })
    assert.equal(output.decision, undefined)
    assert.deepEqual(output, {})
    assert.equal(fs.existsSync(path.join(root, 'brain/actions.log')), false)
  })

  test('Stop só dispensa verificações para um aviso válido com roteamento ativo', () => {
    fs.writeFileSync(path.join(root, 'brain/pending.fail'), '')
    const aviso = [
      '**Model Routing — troca recomendada**', '- Modelo atual: gpt-6.1-terra',
      '- Modelo recomendado: gpt-6.1-terra', '- Raciocínio recomendado: high',
      '- Etapa: especificação', '- Motivo: configuração insuficiente para a etapa',
      'Aguardando ajuste de modelo ou esforço, ou autorização para continuar com a configuração atual.'
    ].join('\r\n')
    const stop = (client, session_id, last_assistant_message) =>
      runHook('Stop', { session_id, last_assistant_message }, client)
    for (const client of ['codex', 'claude']) {
      assert.deepEqual(stop(client, 'valido-' + client, aviso), {})
      for (const title of ['constructor', '__proto__']) {
        const invalido = aviso.replace('**Model Routing — troca recomendada**', title)
        assert.equal(stop(client, title + '-' + client, invalido).decision, 'block')
      }
    }
    const desligar = spawnSync(process.execPath, [script, 'roteamento', 'desligar'], { cwd: root, env })
    assert.equal(desligar.status, 0, desligar.stderr?.toString())
    for (const client of ['codex', 'claude']) {
      assert.equal(stop(client, 'manual-' + client, aviso).decision, 'block')
    }
  })

  test('Codex bloqueia retomada genérica sem ajuste depois de uma pausa observada no mesmo chat', () => {
    const terra = 'gpt-6.1-terra'
    const luna = 'gpt-6-luna'
    const file = path.join(root, 'tmp/rollout.jsonl')
    const run = (event, session_id, model, effort, input) => {
      const turn_id = session_id + '-' + event
      fs.writeFileSync(file, JSON.stringify({ type: 'turn_context', payload: { turn_id, model, effort } }))
      return runHook(event, { session_id, turn_id, model, transcript_path: file, ...input }, 'codex')
    }
    const pause = (sessionId, model, effort) => {
      assert.deepEqual(run('Stop', sessionId, model, effort, { last_assistant_message: [
        '**Model Routing — troca recomendada**', '- Modelo atual: ' + model,
        '- Modelo recomendado: ' + terra, '- Raciocínio recomendado: high',
        '- Etapa: mapeamento', '- Motivo: ajuste exigido pelo escopo',
        'Aguardando ajuste de modelo ou esforço, ou autorização para continuar com a configuração atual.'
      ].join('\n') }), {})
    }
    const submit = (id, model, effort, prompt) => run('UserPromptSubmit', id, model, effort, { prompt })
    const generic = 'Continue de onde parou.'
    for (const [id, model, effort] of [['só-esforço', terra, 'low'], ['troca-de-modelo', luna, 'high']]) {
      pause(id, model, effort)
      const blocked = submit(id, model, effort, generic)
      assert.equal(blocked.decision, 'block')
      assert.match(blocked.reason, /gpt-6\.1-terra com esforço high/)
      assert.equal(blocked.systemMessage, blocked.reason)
      assert.equal(submit(id, model, effort, 'Pode continuar.').decision, 'block')
      const question = submit(id, model, effort, 'Por que preciso desse ajuste?')
      assert.equal(question.decision, undefined)
      assert.match(question.hookSpecificOutput.additionalContext, /pausa da etapa anterior pendente/)
      assert.equal(submit('outro-chat', model, effort, generic).decision, undefined)
      const after = submit(id, terra, 'high', generic)
      assert.equal(after.decision, undefined)
      assert.doesNotMatch(after.hookSpecificOutput.additionalContext, /pausa da etapa anterior pendente/)
    }
    pause('override', terra, 'low')
    assert.equal(submit('override', terra, 'low', 'Autorizo continuar com a configuração atual.').decision, undefined)
    run('Stop', 'override', terra, 'low', { last_assistant_message: 'Etapa autorizada concluída.' })
    assert.equal(submit('override', terra, 'low', generic).decision, undefined)

    pause('sem-evidencia', terra, 'low')
    assert.equal(submit('sem-evidencia', terra, undefined, generic).decision, undefined)
    pause('manual', terra, 'low')
    const desligar = spawnSync(process.execPath, [script, 'roteamento', 'desligar'], { cwd: root, env })
    assert.equal(desligar.status, 0, desligar.stderr?.toString())
    const manual = submit('manual', terra, 'low', generic)
    assert.equal(manual.decision, undefined)
    assert.doesNotMatch(manual.hookSpecificOutput.additionalContext, /pausa da etapa anterior pendente/)
  })

  test('Stop cobra harness e finalizar do agente conforme o trabalho aberto', () => {
    const git = (...args) => spawnSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', ...args], { cwd: root, encoding: 'utf8' })
    fs.mkdirSync(path.join(root, '.claude'), { recursive: true })
    fs.writeFileSync(path.join(root, '.gitignore'), 'tmp/\nbrain/actions.log\nbrain/*.fail\n')
    git('init', '-q'); git('add', '.'); git('commit', '-qm', 'base')
    const actions = () => fs.readFileSync(path.join(root, 'brain/actions.log'), 'utf8').trim().split('\n')
    const stop = (extra = {}) => runHook('Stop', { session_id: 'trabalho' }, 'claude', extra)
    assert.deepEqual(stop(), {})

    fs.writeFileSync(path.join(root, 'brain/harness.fail'), '')
    for (const attempt of [1, 2, 3]) {
      fs.writeFileSync(path.join(root, '.claude/settings.json'), '{"v":' + attempt + '}\n')
      const output = stop()
      if (attempt < 3) {
        assert.equal(output.decision, 'block')
        assert.match(output.reason, /harness falhou em: contratos da infraestrutura/)
        assert.match(output.reason, /finalizar/)
        if (attempt === 1) assert.deepEqual(stop(), {})
      } else {
        assert.equal(output.decision, undefined)
        assert.match(output.systemMessage, /Limite de tentativas/)
      }
    }
    assert.ok(actions().includes('harness'))
    fs.writeFileSync(path.join(root, '.claude/settings.json'), '{"v":"codex"}\n')
    fs.rmSync(path.join(root, 'brain/actions.log'))
    assert.equal(runHook('Stop', { session_id: 'codex-harness' }, 'codex').decision, 'block')
    assert.ok(actions().includes('harness'))

    fs.rmSync(path.join(root, 'brain/harness.fail'))
    fs.writeFileSync(path.join(root, '.claude/settings.json'), '{"v":4}\n')
    const pending = stop()
    assert.equal(pending.decision, 'block')
    assert.doesNotMatch(pending.reason, /harness/)
    assert.match(pending.reason, /finalizar/)

    const lib = path.join(binDir, 'lib/lib-brain.cjs')
    const stamp = spawnSync(process.execPath, ['-e',
      'const l = require(process.argv[1]); l.writeStamp(process.argv[2], "harness"); l.writeStamp(process.argv[2], "finalizado")',
      lib, root], { env, encoding: 'utf8' })
    assert.equal(stamp.status, 0, stamp.stderr)
    fs.rmSync(path.join(root, 'brain/actions.log'))
    assert.deepEqual(stop(), {})
    assert.deepEqual(actions(), ['conferir'])

    fs.writeFileSync(path.join(root, 'api.php'), 'fora do escopo monitorado\n')
    assert.deepEqual(stop(), {})
    fs.writeFileSync(path.join(root, 'brain/Projeto/Especificações/Hooks.md'), '# Alterada\n')
    assert.match(stop().reason, /finalizar/)
    assert.deepEqual(stop({ BRAIN_HARNESS: '1' }), {})
  })

  test('Stop do Antigravity pede o harness sem executá-lo no tempo-limite curto', () => {
    const git = (...args) => spawnSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', ...args], { cwd: root, encoding: 'utf8' })
    fs.writeFileSync(path.join(root, '.gitignore'), 'tmp/\nbrain/actions.log\n')
    git('init', '-q'); git('add', '.'); git('commit', '-qm', 'base')
    fs.mkdirSync(path.join(root, '.agents'), { recursive: true })
    fs.writeFileSync(path.join(root, '.agents/hooks.json'), '{}')
    const output = runHook('Stop', { conversationId: 'ag-harness' }, 'gemini')
    assert.equal(output.decision, 'continue')
    assert.match(output.reason, /execute \.\/brain\/brain\.sh harness/)
    assert.ok(!fs.readFileSync(path.join(root, 'brain/actions.log'), 'utf8').includes('harness'))
  })

  test('Stop exige evidência por conteúdo sensível e volta a cobrar mudanças no índice ou worktree', () => {
    const git = (...args) => spawnSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', ...args], { cwd: root, encoding: 'utf8' })
    fs.writeFileSync(path.join(root, 'brain/Projeto/fontes-monitoradas.json'), JSON.stringify({
      incluir: '^api/.+\\.php$', excluir: '/tests?/', criticos: '^api/database/migrations/|Tenant[^/]*\\.php$'
    }))
    fs.writeFileSync(path.join(root, '.gitignore'), 'tmp/\nbrain/actions.log\n')
    git('init', '-q'); git('add', '.'); git('commit', '-qm', 'base')
    const lib = path.join(binDir, 'lib/lib-brain.cjs')
    const stamp = () => spawnSync(process.execPath, ['-e', 'require(process.argv[1]).writeStamp(process.argv[2], "finalizado")', lib, root], { env })
    fs.mkdirSync(path.join(root, 'api/database/migrations'), { recursive: true })
    fs.writeFileSync(path.join(root, 'api/Comum.php'), 'x')
    stamp()
    assert.deepEqual(runHook('Stop', { session_id: 'crit' }, 'claude'), {})

    fs.writeFileSync(path.join(root, 'api/database/migrations/2026_drop.php'), 'x')
    stamp()
    for (const [client, text] of [['claude', /\/brain-revisao com fluxo critical/], ['codex', /revisão independente em leitura/]]) {
      const output = runHook('Stop', { session_id: 'crit-' + client }, client)
      assert.equal(output.decision, 'block')
      assert.match(output.reason, /caminhos sensíveis \(api\/database\/migrations\/2026_drop\.php\)/)
      assert.match(output.reason, text)
    }
    assert.deepEqual(runHook('Stop', { session_id: 'crit-claude' }, 'claude'), {})
    const file = 'api/database/migrations/2026_drop.php'
    const classify = verified => spawnSync(process.execPath, ['-e', `
      const lib = require(process.argv[1])
      const root = process.argv[2]
      const work = lib.workState(root)
      const data = { caminhos: work.critical, fluxo: 'standard' }
      if (process.argv[3] === 'true') data.assinatura = work.criticalSignature
      lib.writeStamp(root, 'classificacao', data)
    `, lib, root, String(verified)], { env })
    classify(false)
    assert.match(runHook('Stop', { session_id: 'crit-planejado' }, 'codex').reason, /classificar --verificado/)
    classify(true)
    assert.deepEqual(runHook('Stop', { session_id: 'crit-verificado' }, 'codex'), {})

    fs.writeFileSync(path.join(root, file), 'y')
    stamp()
    assert.match(runHook('Stop', { session_id: 'crit-verificado' }, 'codex').reason, /2026_drop\.php/)
    assert.equal(git('add', file).status, 0)
    stamp()
    classify(true)
    assert.deepEqual(runHook('Stop', { session_id: 'crit-indexado' }, 'codex'), {})
    fs.writeFileSync(path.join(root, file), 'apenas no índice')
    assert.equal(git('add', file).status, 0)
    fs.writeFileSync(path.join(root, file), 'y')
    stamp()
    assert.match(runHook('Stop', { session_id: 'crit-indexado' }, 'codex').reason, /2026_drop\.php/)

    classify(true)
    fs.writeFileSync(path.join(root, 'api/TenantScope.php'), 'x')
    stamp()
    assert.match(runHook('Stop', { session_id: 'crit-indexado' }, 'codex').reason, /TenantScope\.php/)
  })

  test('Stop com erro de infraestrutura usa fallback manual', () => {
    fs.writeFileSync(path.join(root, 'brain/infra.fail'), '')
    const output = runHook('Stop', {})
    assert.equal(output.decision, undefined)
    assert.match(output.systemMessage, /execute \.\/brain\/brain\.sh conferir/i)
  })

  test('entrada inválida e evento desconhecido falham aberto', () => {
    const output = runHook('UserPromptSubmit', '{invalid')
    assert.match(output.systemMessage, /entrada inválida/)
    assert.deepEqual(runHook('Unknown', {}), {})
  })

  test('SessionStart no Gemini retorna injectSteps', () => {
    const output = runHook('SessionStart', { conversationId: 'gemini-session-1' })
    assert.ok(output.injectSteps)
    const systemMsg = output.injectSteps[0].systemMessage.systemMessage
    assert.match(systemMsg, /siga AGENTS\.md/)
    assert.equal(fs.existsSync(path.join(root, 'brain/actions.log')), false)
  })

  test('PreInvocation no Gemini com match retorna injectSteps', () => {
    const output = runHook('PreInvocation', { lastUserInput: 'revise os hooks' })
    assert.ok(output.injectSteps)
    const systemMsg = output.injectSteps[0].systemMessage.systemMessage
    assert.match(systemMsg, /brain\/Projeto\/Especificações\/Hooks\.md/)
  })

  test('PreInvocation no Gemini deduplica por conversationId', () => {
    const payload = { lastUserInput: 'revise os hooks', conversationId: 'gemini-conv-1' }
    const first = runHook('PreInvocation', payload)
    assert.ok(first.injectSteps)
    const second = runHook('PreInvocation', payload)
    assert.deepEqual(second, {})
  })

  test('Claude e Devin mantêm contextos isolados e ignoram o hook Claude importado no Devin', () => {
    const payload = { prompt: 'revise os hooks', session_id: 'mesmo-id' }
    assert.deepEqual(runHook('UserPromptSubmit', payload, 'claude', { DEVIN_PROJECT_DIR: root }), {})
    assert.ok(runHook('UserPromptSubmit', payload, 'devin').hookSpecificOutput)
    assert.ok(runHook('UserPromptSubmit', payload, 'claude').hookSpecificOutput)
    assert.doesNotMatch(runHook('UserPromptSubmit', payload, 'claude').hookSpecificOutput.additionalContext, /Hooks\.md/)
    runHook('SessionStart', { session_id: 'mesmo-id', source: 'compact' }, 'claude')
    assert.ok(runHook('UserPromptSubmit', payload, 'claude').hookSpecificOutput)
  })

  test('Gemini não continua após erro ou enquanto há tarefas em execução', () => {
    fs.writeFileSync(path.join(root, 'brain/pending.fail'), '')
    const payload = { conversationId: 'gemini-stop', fullyIdle: true }
    assert.deepEqual(runHook('Stop', { ...payload, terminationReason: 'error' }, 'gemini'), {})
    assert.deepEqual(runHook('Stop', { ...payload, fullyIdle: false }, 'gemini'), {})
    assert.equal(fs.existsSync(path.join(root, 'brain/actions.log')), false)
  })

  test('hook do leitor Claude permite notas locais e nega outros caminhos e ferramentas', () => {
    const note = 'brain/Projeto/Especificações/Hooks.md'
    fs.writeFileSync(path.join(root, 'fora.md'), '# Fora\n')
    fs.symlinkSync(path.join(root, 'fora.md'), path.join(root, 'brain/Atalho.md'))
    fs.writeFileSync(path.join(root, 'AGENTS.md'), '# Entrada\n')
    function read(file, tool = 'Read') {
      return spawnSync(process.execPath, [script, 'PreToolUse', 'claude'], {
        cwd: root, env, encoding: 'utf8',
        input: JSON.stringify({ cwd: root, tool_name: tool, tool_input: { file_path: file } })
      }).status
    }
    assert.equal(read(note), 0)
    assert.equal(read('AGENTS.md'), 0)
    assert.equal(read('fora.md'), 2)
    assert.equal(read('brain/Atalho.md'), 2)
    assert.equal(read('brain/brain.sh'), 2)
    assert.equal(read(note, 'Write'), 2)
  })

  test('hook do revisor Claude permite Git e conferências em leitura e nega comandos mutantes', () => {
    function bash(command, tool = 'Bash') {
      return spawnSync(process.execPath, [script, 'PreToolUse', 'claude', 'revisor'], {
        cwd: root, env, encoding: 'utf8',
        input: JSON.stringify({ cwd: root, tool_name: tool, tool_input: { command } })
      }).status
    }
    for (const allowed of ['git diff --stat HEAD', 'git diff master -- "brain/Projeto/Domínio/Empresas.md"',
      'git log --oneline -5', 'git ls-files --others --exclude-standard', 'git diff --exit-code HEAD', 'git diff --stat master',
      'git grep -n termo -- "-O"', './brain/brain.sh conferir --json',
      'sh brain/brain.sh harness --base origin/master', './brain/brain.sh verificar']) {
      assert.equal(bash(allowed), 0, allowed)
    }
    for (const denied of ['git commit -m x', 'git checkout .', 'git diff --output=x HEAD', 'git -c a=b diff',
      'git diff HEAD > x', 'git diff; rm -rf x', 'git log $(id)', 'git grep -O vi x', 'cat api/.env',
      './brain/brain.sh registrar nota.md', './brain/brain.sh finalizar', './brain/brain.sh harness --base --json',
      'git diff\nrm x', '', 'git diff "--output=/tmp/x" HEAD', "git diff '--ext-diff'",
      'git diff --outp=x HEAD', 'git diff --ext HEAD', 'git grep "-Ovi" x',
      "git diff '--'output=/tmp/x HEAD", 'git diff "-"-output=x', "git diff '--'ext-diff", 'git grep -nOtrue x',
      'git grep -nO"vi" x', 'git log --outp=x', 'git show --ext', 'git grep --op=vi x', 'git diff "aberta']) {
      assert.equal(bash(denied), 2, JSON.stringify(denied))
    }
    assert.equal(bash('', 'Read'), 0)
  })

  test('sugestões ignoram link simbólico e respeitam o orçamento em todos os clientes', () => {
    const index = path.join(root, 'brain/INDICE.md')
    const dir = path.join(root, 'brain/Projeto/Especificações')
    const outside = path.join(root, 'externo.md')
    fs.writeFileSync(outside, '# fora do Brain\n')
    fs.symlinkSync(outside, path.join(dir, 'Externo.md'))
    fs.appendFileSync(index, '- **[Hooks externos](Projeto/Especificações/Externo.md)** — Externo\n')
    for (let n = 0; n < 5; n++) {
      const name = 'Fonte' + n + 'a'.repeat(204) + '.md'
      fs.writeFileSync(path.join(dir, name), '---\nstatus: rascunho\n---\nCorpo privado.')
      fs.appendFileSync(index, '- **[Hooks ' + 'fonte '.repeat(85) + '](Projeto/Especificações/' + name + ')** — Exemplo.\n')
    }
    const context = runHook('PreInvocation', { lastUserInput: 'hooks fonte' }, 'gemini')
      .injectSteps[0].systemMessage.systemMessage
    assert.ok(context.length <= 2000)
    assert.ok(context.split('\n').length <= 4)
    assert.doesNotMatch(context, /Externo\.md|Corpo privado/)
  })

  test('o orçamento ampliado inclui mais sugestões longas sem exceder 2000 caracteres', () => {
    const parent = 'Pasta' + 'x'.repeat(165)
    const dir = path.join(root, 'brain/Projeto/Especificações', parent)
    fs.mkdirSync(dir)
    const index = path.join(root, 'brain/INDICE.md')
    for (let n = 0; n < 3; n++) {
      const name = 'Nota' + n + 'y'.repeat(180) + '.md'
      fs.writeFileSync(path.join(dir, name), '---\ntitle: "Borboleta"\nstatus: ativo\n---\nCorpo privado.')
      const title = 'Borboleta ' + 'z'.repeat(190) + n
      fs.appendFileSync(index, `- **[${title}](Projeto/Especifica%C3%A7%C3%B5es/${parent}/${name})** — Nota.\n`)
    }
    const context = runHook('UserPromptSubmit', { prompt: 'borboleta', session_id: 'extenso' }, 'codex').hookSpecificOutput.additionalContext
    assert.ok(context.length > 1200 && context.length <= 2000, context.length)
    assert.equal((context.match(/\n- brain\//g) || []).length, 2)
    assert.doesNotMatch(context, /Corpo privado/)
  })

  test('Stop no Gemini com pendências retorna decision continue', () => {
    fs.writeFileSync(path.join(root, 'brain/pending.fail'), '')
    const output = runHook('Stop', { conversationId: 'gemini-stop-1' })
    assert.equal(output.decision, 'continue')
    assert.match(output.reason, /apenas relate as pendências/)
    assert.deepEqual(runHook('Stop', { conversationId: 'gemini-stop-1', executionNum: 2 }), {})
  })

  test('Stop no Gemini com continuationActive não entra em loop', () => {
    fs.writeFileSync(path.join(root, 'brain/pending.fail'), '')
    const output = runHook('Stop', { continuationActive: true })
    assert.deepEqual(output, {})
  })
})
