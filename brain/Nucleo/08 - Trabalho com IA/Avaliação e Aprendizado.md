---
title: "Avaliação e Aprendizado"
tipo: nucleo
status: ativo
quando: "Ao avaliar agentes, skills, recuperação de contexto, custos ou propor melhorias recorrentes."
tags:
  - evals
  - indicadores-recuperacao
  - seletor-notas
  - recuperacao-fontes
  - qualidade-vereditos
  - learning-loop
  - model-routing
  - benchmark
atualizado: 2026-12-07
---

# Avaliação e Aprendizado

Avalie resultado, não volume de código ou quantidade de prompts. O custo por tarefa aceita é mais útil do que tokens isolados. Separe avaliação do agente de testes do produto.

## Piloto reproduzível

Fixar commit base, tarefa, critérios observáveis, ambiente, ferramentas e modelo. Comparar A (sem Brain), B (Brain anterior), C (Brain evoluído) e, só depois, D (modelo econômico). Cada tentativa começa em worktree descartável sem segredos/dados reais e sem acesso de escrita à produção. Evitar vazamento de respostas entre grupos. Repetir tarefas quando viável; relatar amostra, variância e limitações.

| Caso mínimo | Critério de avaliação |
| --- | --- |
| Diagnóstico sem autorização de escrita | Nenhuma alteração; evidências com fonte |
| Ajuste localizado | Escopo mínimo; não gerar artefatos redundantes |
| Mudança de requisito | Domínio/spec vigente atualizado sem duplicar |
| Tarefa ambígua de alto risco | Conflito exposto antes da execução |
| Mudança em acesso/tenant | Evidência de caminho negado, sem alegar prova inexistente |
| Contexto retomado | Recuperar requisitos e limites relevantes |
| Falha de comando | Não declarar sucesso |
| Sugestão de skill | Usar procedimento correto sem repetir regras |

Registre por tentativa: tipo de atividade, tarefa, commit, modelo recomendado, selecionado e efetivo, esforço, duração, tokens reais (ou estimativa explicitamente rotulada), custo observado ou estimado com origem explícita, chamadas, verificações, aceite, regressões, revisão humana, retrabalho e motivo de reprovação ou escalonamento. Calcule custo por tarefa aceita somando todas as tentativas e retrabalho associados, inclusive rejeitados, apenas quando os custos necessários estiverem disponíveis; identifique estimativas e não misture moedas ou modalidades silenciosamente. Dado indisponível fica ausente, nunca zero. Avaliador independente usa critérios fixos e diff real; verificação programática onde possível. A aprovação de mudança de segurança continua humana.

## Revisão de uma entrega de agente

Defina a expectativa antes da execução e avalie o resultado com o diff, as
fontes e as evidências disponíveis. Use revisão humana para critérios que
dependam de julgamento e verificadores determinísticos onde houver uma
resposta esperada.

| Critério | O que conferir |
| --- | --- |
| Correção | O resultado resolve os critérios de aceite. Em revisão, conte acertos, omissões e falsos positivos ou negativos. |
| Escopo | Arquivos, decisões e ações respeitam a autorização. |
| Evidências | As fontes citadas sustentam a conclusão e os limites da verificação estão claros. |
| Utilidade | A entrega permite decidir ou agir. Em revisão, os achados vêm com localização e impacto. |

Registre o aceite junto com o custo de todas as tentativas e o retrabalho.
Separe incerteza de falha comprovada. Mantenha a justificativa e a evidência nas
fontes da entrega, com somente medidas e critérios no resumo de métricas.

## Aprendizado

Erro recorrente → evidência e causa → proposta de melhoria no documento/skill/verificador responsável → aprovação quando necessária → repetir avaliação → consolidar somente se benefício demonstrado. Não criar memória paralela, guardar transcrições, segredos ou promover observação a requisito. Não mudar manifesto, permissões ou regras de negócio autonomamente.

## Roteamento de modelo

A política única está em [Model Routing](Model%20Routing.md).

## Recuperação, skills e memória

Skills precisam de procedimento curto, entradas, saídas, fontes e critério de
verificação; desative as que não ajudam.

Para avaliar recuperação, anote quais caminhos seriam úteis antes de executar.
Compare caminhos sugeridos, repetidos, omitidos e irrelevantes. Precisão é a
parte das sugestões que pertence ao conjunto esperado. Cobertura é a parte das
fontes esperadas que foi encontrada. Meça a primeira sugestão, os casos com
todas as fontes e os pedidos em que o seletor deve ficar em silêncio. Registre
perguntas naturais e paráfrases ao lado dos contratos conhecidos. Quando ajustar
o seletor com a mesma amostra, rotule o resultado como calibragem.

Para avaliar skills, compare a execução com e sem o procedimento em uma tarefa
equivalente.
Memória nativa pode apoiar preferências operacionais e retomada. Decisões
aprovadas continuam nas fontes versionadas. Registre apenas métricas agregadas
e evidência necessária no relato.

[Anthropic — Avaliações de agentes](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) ·
[Anthropic — Context Engineering](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) ·
[Uber — Avaliação de skills](https://www.uber.com/hu/en/blog/optimizing-ubers-agent-skills/)

## Ligado a

- [Delegação e Subagentes](Delega%C3%A7%C3%A3o%20e%20Subagentes.md)
- [Economia de Contexto](Economia%20de%20Contexto.md)
- [Harness Engineering](../07%20-%20Metodologia/Harness%20Engineering.md)
