---
title: "Workflows por Risco"
tipo: nucleo
status: ativo
quando: "Ao classificar solicitação, definir profundidade de pesquisa e aprovações."
tags:
  - workflow-risco
  - triagem
  - quick-flow
  - critical-flow
atualizado: 2026-11-29
---

# Workflows por Risco

Esta nota é a fonte única da classificação e das etapas exigidas. A triagem do pedido (conflito e reformulação) fica no [RPI](RPI%20%E2%80%94%20Research-Plan-Implement.md). Classifique por impacto e incerteza, não por quantidade de linhas. Sempre confira escopo, Git, fontes, conflitos e autorização. Em dúvida, suba um nível.

A classificação vale para a tarefa, não para cada mensagem. Declare o fluxo na primeira resposta da tarefa, para que o usuário possa corrigi-lo. Reclassifique e anuncie quando surgir risco novo ou pedido sem relação com o anterior. O plano e a pesquisa podem subir o nível; baixá-lo exige decisão do usuário. Caminhos sensíveis configurados no projeto são um sinal heurístico: classifique a mudança neles no planejamento por esta tabela e registre a classificação quando o projeto oferecer esse registro. Migration que não é destrutiva nem altera dados existentes não é, por si, Critical; em dúvida, suba o nível. Sem registro, o encerramento pede o fluxo Critical ou a justificativa.

| Fluxo | Gatilhos | Etapas mínimas |
| --- | --- | --- |
| Investigação | Pergunta, diagnóstico ou auditoria sem autorização de escrita | Pesquisar, evidenciar, recomendar; não modificar |
| Quick | Ajuste localizado, reversível, sem mudança relevante de contrato ou risco | Pesquisa curta, implementar, verificar, atualizar nota se necessário |
| Standard | Feature, alteração comportamental ou refatoração relevante | Research, domínio/spec e aceite, plano, implementar, revisar, verificar, consolidar |
| Critical | Segurança, tenant, autenticação, pagamento, dados pessoais sensíveis, migração destrutiva, arquitetura ou operação de produção | Research, análise de risco e domínio, requisitos e plano aprovados quando exigido, execução delimitada aos arquivos aprovados, revisão independente, verificações e autorização de entrega |

Uma autorização explícita e suficientemente delimitada não precisa ser pedida novamente. Conflito material, nova decisão de negócio, ampliação de escopo e ação irreversível exigem confirmação aplicável. Nenhum fluxo autoriza commit, push, merge ou deploy por si.

O plano informa fontes, arquivos permitidos, aceite, verificações, riscos e estratégia de reversão quando pertinente. Use a especificação vigente; plano e tarefas separados só se ajudarem trabalho complexo. Registre resultados e lacunas, não transcrições. Em falha, faça correções delimitadas (até duas tentativas automáticas por verificação ou por reprovação de revisão) e reporte bloqueios. Não repita comando destrutivo nem relaxe teste para aprovar. Em investigação, não execute comandos mutantes.

Ver [Harness Engineering](Harness%20Engineering.md).

Na visão [AI-DLC](https://aws.amazon.com/blogs/devops/ai-driven-development-life-cycle/),
pesquisa, domínio e aprovação fazem parte de Inception. Implementação e revisão
pertencem a Construction. Evidências de entrega e aprendizados recorrentes
informam Operations. O fluxo por risco define a profundidade de cada etapa.
