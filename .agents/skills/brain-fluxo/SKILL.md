---
name: brain-fluxo
description: Conduz uma investigação ou mudança de engenharia pelo fluxo proporcional do Brain. Use ao iniciar, retomar ou revisar trabalho com escopo e critérios de aceite.
---

# Fluxo do Brain

Receba o pedido, o escopo de escrita autorizado e os critérios conhecidos. Confira o Git e localize as notas pertinentes pelo índice. Use as referências de `AGENTS.md` para classificar o risco, consultar o procedimento e verificar as aprovações aplicáveis.

- Na investigação, entregue fatos, fontes, diagnóstico e limites em leitura.
- Na implementação, use o fluxo aplicável e confira os critérios contra o diff real. Execute as verificações determinísticas existentes previstas no plano antes de acionar a revisão com modelo, quando aplicáveis, e entregue os resultados ao revisor junto com o diff. Delegue somente quando o trabalho se beneficiar de um papel independente e a sessão permitir.
- Na verificação de achados, agrupe os que compartilham arquivo e contexto quando isso evitar releituras, inclusive fora de um workflow. Dê um veredito e uma evidência por achado. Confira individualmente os achados que exigirem contexto distinto. Preserve a [revisão independente e seus limites](../../../brain/Nucleo/08%20-%20Trabalho%20com%20IA/Delega%C3%A7%C3%A3o%20e%20Subagentes.md) do fluxo aplicável.
- Na retomada, recupere objetivo, escopo, aprovações, decisões e evidências pendentes da especificação e do diff. A compactação nativa pode manter o resumo da execução.
- Ao avaliar um agente ou comparar fluxos, aplique [Avaliação e Aprendizado](../../../brain/Nucleo/08%20-%20Trabalho%20com%20IA/Avalia%C3%A7%C3%A3o%20e%20Aprendizado.md). Avalie correção, escopo, evidência e utilidade além dos testes. Com a coleta ligada, registre as avaliações explícitas de agentes e de recuperação com `./brain/brain.sh metricas --registrar-avaliacao`, informando amostra, critérios, medidas disponíveis e origem da evidência. Preserve a distinção entre fonte sugerida e fonte usada.

Entregue o resultado, evidências verificáveis e verificações pendentes. Confira se as fontes foram de fato consultadas e se cada critério tem evidência ou lacuna explícita. Antes de encerrar uma implementação, execute você mesmo `./brain/brain.sh harness` quando houver alteração de infraestrutura do Brain e `./brain/brain.sh finalizar` quando houver notas, fontes monitoradas ou infraestrutura alteradas; o hook Stop cobra o que faltar. As etapas e limites de cada fluxo ficam em **Workflows por Risco**, localizado pelo índice. Para especificar antes do plano, use `brain-especificar`; para pendências documentais, `brain-registrar`.

No Codex, use `./brain/brain.sh modelos-executados` antes da resposta final para relatar os modelos observados e a contagem de subagentes. Em retomadas da mesma tarefa, use `--turnos N` com o número de turnos consecutivos pertinentes. A consulta usa o registro de execução local, independentemente da coleta de métricas e do roteamento. Em qualquer cliente, informe em **Modelo principal:** o nome do modelo selecionado ou `desconhecido` e distinga modelos solicitados e confirmados dos subagentes, quando houver. Preserve o formato exato dos avisos de pausa, sem acrescentar rodapé.

## Roteamento por etapa

Confira o modo deste usuário e checkout no contexto do hook mais recente ou com `./brain/brain.sh roteamento status` quando o estado não estiver disponível ou houver dúvida. O padrão é ligado; `./brain/brain.sh roteamento desligar` escolhe o modo manual e `./brain/brain.sh roteamento ligar` o restaura. No modo manual, ignore as recomendações, seleções e pausas de modelo desta seção e dos catálogos: o usuário escolhe os modelos e esforços, inclusive ao delegar. Se não houver escolha, use o comportamento padrão do cliente sem recomendação automática. Continuam valendo autorizações de delegação, ferramentas, risco e instruções explícitas do usuário. Não altere o modo sem pedido do usuário. O restante desta seção aplica-se apenas com roteamento ligado.

Antes de trabalho não trivial e nas transições RPI relevantes, identifique objetivo, contexto mínimo, fluxo por risco existente, atividade, etapa, complexidade, ambiguidade, impacto e dependências. Consulte [Model Routing](../../../brain/Nucleo/08%20-%20Trabalho%20com%20IA/Model%20Routing.md) e o catálogo do cliente: [Codex](../brain-setup/references/clientes/codex-modelos.md) ou [Claude Code](../brain-setup/references/clientes/claude-code-modelos.md). Escolha modelo e esforço adequados e compare cada um com o valor atual quando disponível. No Codex, o hook pode informar o modelo do turno; no Claude Code, use o modelo declarado no contexto de sistema. O evento de entrada não fornece o esforço. Em `UserPromptSubmit` do Codex, o Brain pode observar o esforço no registro local do mesmo turno. Considere também o nível que o usuário declarar para o turno atual. Não use o esforço de turno anterior ou o padrão do modelo como valor efetivo. Declare na triagem o esforço recomendado e o valor atual, ou diga que está indisponível. A falta desse dado, por si só, não aciona a pausa. Respeite escolha explícita do usuário. Se ele condicionou a execução a modelo ou esforço confirmados, valide a condição ou aguarde autorização.

Adequado significa capacidade suficiente e custo e esforço proporcionais à etapa.
Considere o trabalho restante e o custo da retomada. Prossiga quando a configuração for adequada à etapa. Se recomendar mudar o modelo ou só o esforço, aplique a pausa abaixo inclusive em retomadas e transições. Para ajuste apenas de esforço, repita o modelo atual nos dois campos de modelo. Por exemplo, se a etapa exige Terra high para mapear a lista de espera entre componentes e o turno está em Terra low, faça a pausa antes de investigar o produto.

**A recomendação de mudar o modelo ou o esforço encerra o turno.** Emita somente o bloco abaixo no
canal final. A partir da decisão de recomendar a troca, não faça comentário de
progresso, nova chamada de ferramenta, leitura, alteração, delegação ou
verificação. Isso vale mesmo que o cliente ofereça troca nativa. Encerre também
se já tiver começado a etapa, preservando o que foi feito. Use este formato no
Codex e no Claude Code para o Stop reconhecer a pausa:

**Model Routing — troca recomendada**
- Modelo atual: valor conhecido
- Modelo recomendado: valor recomendado
- Raciocínio recomendado: valor recomendado
- Etapa: etapa atual
- Motivo: motivo objetivo
Aguardando ajuste de modelo ou esforço, ou autorização para continuar com a configuração atual.

Retome após constatar o ajuste recomendado ou receber autorização explícita para prosseguir com a configuração atual. Silêncio,
tempo decorrido e continuação automática do Stop não contam como autorização.
Se o cliente não fornecer a última mensagem ao Stop, mantenha a pausa mesmo
diante de cobrança automática. O aceite vale para a etapa apresentada.

No Codex, antes de iniciar ou retomar um subagente que usará qualquer modelo Astra, obtenha aprovação explícita para esse modelo e tarefa, salvo autorização anterior aplicável que cubra o escopo. Propor ou autorizar delegação não autoriza Astra automaticamente. Se o modelo efetivo não puder ser determinado antes da chamada, não presuma que seja Sol ou Terra: selecione explicitamente uma alternativa autorizada e disponível ou peça esclarecimento antes de iniciar. Sol 6.2 e Terra high são alternativas de modelo autorizadas pelo usuário para este projeto, mas não autorizam delegação ou ferramentas por si só. Se nenhuma alternativa tiver capacidade suficiente, explique a limitação e aguarde decisão. Ao pedir aprovação, encerre o turno sem criar o subagente, usando exclusivamente o bloco abaixo como mensagem final, sem introdução, conclusão ou texto fora dele, para o Stop reconhecer a pausa:

**Model Routing — aprovação de subagente**
- Tarefa: atividade delimitada
- Modelo recomendado: modelo Astra proposto
- Raciocínio recomendado: esforço proposto
- Motivo: justificativa objetiva
- Alternativa: Sol 6.2, Terra high ou impedimento identificado
Aguardando sua escolha antes de iniciar o subagente.

No Claude Code, a mesma regra e o mesmo bloco valem para subagente em Fable (ou Mythos): antes de chamar `Agent` ou retomar com `SendMessage`, resolva o modelo efetivo pela precedência do [catálogo](../brain-setup/references/clientes/claude-code-modelos.md), inclusive `inherit` e herança da principal. Opus high e Sonnet high são as alternativas pré-autorizadas, com o mesmo limite; preencha `Alternativa` com elas ou com o impedimento. O hook `PreToolUse` do projeto ainda pede confirmação nativa antes de criar ou retomar subagente restrito, mas não substitui esta pausa.

A autorização vale somente para a tarefa apresentada, salvo escopo mais amplo explicitamente autorizado. Na retomada respeite a escolha, sem repetir a pergunta para a mesma tarefa autorizada. O Stop só reconhece a pausa: não intercepta a chamada nem impõe tecnicamente a regra de aprovação.

Na retomada, recupere objetivo, fontes, decisões, aceite, escopo, estado e autorizações pelo contexto existente, sem refazer pesquisa já suficiente. O agente classifica o pedido e decide se recomenda ajuste. No Codex, após registrar uma pausa válida, o Brain pode bloquear uma retomada genérica quando observa a mesma configuração que motivou a pausa. Uma dúvida sobre o ajuste pode ser respondida sem retomar a etapa. “Continue” sozinho não autoriza seguir com a configuração atual.
