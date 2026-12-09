---
name: brain-especificar
description: Especifica uma funcionalidade ou mudança de comportamento na especificação contínua do Brain, sem implementar. Use quando o pedido exigir requisitos e critérios de aceite antes do plano, ou uma proposta de ADR.
argument-hint: "<demanda> [especificação ou domínio]"
---

# Especificar no Brain

**Finalidade:** registrar o comportamento pretendido e as relações necessárias
entre especificação do recurso, regras de domínio compartilhadas e decisões
arquiteturais, com origem, critérios observáveis e dúvidas, antes de planejar ou
implementar.

**Entradas:** a demanda (`$ARGUMENTS` quando disponível), a especificação ou o
domínio afetado e os arquivos que podem ser escritos. Pergunte só o que faltar
para delimitar o escopo.

**Procedimento**

1. Siga `brain-fluxo`, classifique e declare o fluxo pelos **Workflows por Risco**.
   Este procedimento cobre somente a especificação.
2. Localize pelo índice a especificação vigente, as notas de Domínio relacionadas,
   as especificações que compartilham essas regras e os ADRs pertinentes. Siga o
   **SDD — Guia de Uso**. Avalie explicitamente cada camada: pode não haver mudança
   necessária em Domínio ou Decisões, mas essa ausência deve resultar da análise.
3. Leia as fontes reais do código só para entender o estado atual. Comportamento
   observado não vira requisito aprovado.
4. Analise Domínio junto com a especificação do módulo:
   - Regra que atravessa recursos, módulos ou canais fica em uma nota de
     `Domínio/`, com identificador estável, origem e fontes. Atualize a nota
     existente quando ela já representar o conceito; crie outra só quando
     houver um contexto realmente distinto.
   - Regra exclusiva do recurso fica na especificação do módulo.
   - Na especificação, preencha `dominios:` no frontmatter com os caminhos das
     notas usadas e explique quais regras ela referencia. Ao criar ou alterar
     uma regra compartilhada, confira as outras especificações afetadas e
     mantenha seus vínculos coerentes; não reescreva requisitos não relacionados.
   - Se a análise não encontrar regra compartilhada, registre na especificação
     que Domínio foi avaliado e não precisou de alteração.
5. Avalie se a mudança exige uma decisão arquitetural (alternativas,
   consequências ou compromisso técnico que precisa ser escolhido). Se sim,
   crie ou atualize proposta com `./brain/brain.sh adr titulo-da-decisao`,
   usando minúsculas, números e hífens. Mantenha-a em `rascunho` até aprovação
   e ligue a especificação ao ADR por caminho. Se não, registre que ADR foi
   avaliado e não é necessário. Reutilize ADR existente quando ele cobrir a
   decisão; não crie um por módulo por padrão.
6. Edite a especificação do recurso, quando ela existir. Para um recurso sem
   nota, use `./brain/brain.sh nova dominio nome` com letras, números e hífens.
   Preserve requisitos vigentes. Identifique como proposta os requisitos
   que ainda aguardam aprovação em uma nota `ativo`. Nota nova de proposta
   nasce `rascunho`; conteúdo de engenharia reversa fica `a-validar`.
   Declare em `arquivos:` as fontes que a nota descreve.

**Saída:** caminho das notas alteradas e suas relações; requisitos com origem,
critérios de aceite observáveis, resultado da análise de Domínio e ADR, dúvidas
e decisões pendentes de aprovação.

**Limitações:** não cria testes de produto sem pedido explícito, não altera
código, não aprova regra de negócio por inferência e não cria plano, tarefas
ou verificação em arquivos separados sem necessidade.

**Verificação:** `./brain/brain.sh verificar`. Depois de revisar as notas,
siga a skill `brain-registrar`.
