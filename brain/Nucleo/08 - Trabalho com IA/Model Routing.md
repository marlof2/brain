---
title: "Model Routing"
tipo: nucleo
status: ativo
quando: "Antes de trabalho não trivial e em transições de etapa, ao selecionar modelo e esforço."
tags:
  - model-routing
  - nivel-raciocinio
  - modelo-esforco
  - roteamento-modelos
  - custo
  - ia
atualizado: 2026-12-09
---

# Model Routing

O roteamento é opcional por usuário e checkout: `./brain/brain.sh roteamento status`, `ligar` ou `desligar`. O padrão é ligado. Desligado, a escolha de modelos fica manual e não se aplicam as recomendações nem aprovações próprias desta política; demais permissões e instruções do usuário continuam válidas. A preferência local não é versionada. O cliente pode precisar de um novo turno para receber o estado atualizado.

Selecione a menor capacidade adequada ao objetivo, aceite e contexto, considerando custo total, ambiguidade, complexidade, impacto, dependências e risco já classificado em [Workflows por Risco](../07%20-%20Metodologia/Workflows%20por%20Risco.md). Essa seleção complementa o fluxo, não cria outro risco. Prefira script para transformação determinística verificável. Um trabalho documental pode conter decisões arquiteturais complexas. Catálogos do cliente são recomendações iniciais sujeitas à disponibilidade, não prova de capacidade ou economia.

Como ponto de partida, use capacidade econômica para leitura, extração ou documentação de escopo fechado; intermediária para execução delimitada; avançada para pesquisa, planejamento ou revisão ambíguos; a maior capacidade fica para dificuldades críticas ou não resolvidas justificadas. Em cada etapa, inclusive documentação, adapte à dificuldade real e à evidência disponível.

Quando o Codex informa Luna ou Terra em `UserPromptSubmit`, o Brain destaca o nível recomendado para mapeamento de código e especificações. O Brain tenta observar o esforço no registro do turno atual. Se o registro estiver indisponível, use o esforço declarado pelo usuário para esse turno, quando houver. O agente compara a configuração com a etapa real antes de pesquisar o produto. Se o contexto de entrada não chegar, consulte o estado e o catálogo manualmente antes de avançar no trabalho não trivial.

Escolha esforço proporcional à dificuldade, aumente quando ambiguidades ou falhas justificarem e reduza quando a etapa puder ser executada com segurança de forma mais simples. Na pesquisa, planejamento, implementação e revisão, reavalie nas transições relevantes; não imponha todas as etapas ou modelos. Modelo atual adequado tem capacidade suficiente e custo e esforço proporcionais à etapa. Ele continua. Um modelo capaz porém caro pode justificar redução; uma diferença de identificador isolada não basta. Diferença real justifica redução de custo ou escalonamento de capacidade. Escolha explícita do usuário prevalece dentro da etapa autorizada.

Na revisão, use as verificações determinísticas e a evidência já obtida para decidir a capacidade necessária em cada frente. Confirmações objetivas e localizadas podem usar a capacidade mínima adequada, inclusive quando integram uma revisão Critical. Escalone julgamento que permanecer ambíguo ou insuficientemente coberto, preservando a revisão independente, as fronteiras críticas e as aprovações do fluxo. Quando uma tentativa falhar, identifique se a causa é capacidade insuficiente, evidência ausente ou falha de ferramenta antes de trocar modelo.

Delegue somente quando houver contexto separável, resultado verificável, permissão e benefício frente ao custo de coordenação. A sessão principal conserva decisões e aprovações. Use recursos nativos documentados e disponíveis somente quando autorizados; não confunda seleção do subagente com troca da sessão principal. Se o recomendado estiver indisponível, selecione alternativa capaz e disponível conforme catálogo e custo; se nenhuma alternativa ou autorização bastar, interrompa e informe o impedimento. Preserve os limites de tentativas de [Workflows por Risco](../07%20-%20Metodologia/Workflows%20por%20Risco.md).

Respeite restrições de modelo definidas pelo usuário antes de iniciar ou retomar subagentes, inclusive quando herdarem o modelo principal. Aprovação do modelo e autorização de delegação são decisões distintas. Quando um modelo exigir aprovação, apresente tarefa, modelo, esforço, motivo e alternativa; aguarde a escolha antes da chamada. A aprovação tem o escopo declarado pelo usuário. O catálogo e a skill do cliente registram regras específicas e limites de aplicação.

Quando recomendar mudar o modelo da sessão principal ou ajustar apenas o esforço, encerre imediatamente o turno com o
bloco final de `brain-fluxo` antes de qualquer outra ação. A pausa vale para
qualquer modelo em uso e só termina quando o usuário aplica o ajuste ou autoriza explicitamente continuar com a configuração atual. Informe identidade ou esforço ausente
sem inferência. A falta desses dados, por si, não aciona a pausa. Se o usuário
condicionou a execução à confirmação do modelo ou esforço, valide a condição ou
aguarde autorização. Na retomada, recupere objetivo, fontes, decisões, aceite,
escopo, estado e autorizações pelo contexto existente.

Avalie por tentativa e por tarefa aceita conforme [Avaliação e Aprendizado](Avalia%C3%A7%C3%A3o%20e%20Aprendizado.md): inclua custos de tentativas rejeitadas e retrabalho. Dados ausentes não são zero; estimativas e custos observados são distintos. Não prometa economia sem avaliação reproduzível.
