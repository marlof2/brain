# Fluxo do Brain no Claude Code

A classificação, as etapas e as aprovações vêm de **Workflows por Risco**,
localizado pelo índice. Esta regra só mapeia os fluxos para os recursos nativos.

- Declare o fluxo na primeira resposta de cada tarefa, por exemplo
  `Fluxo: Critical — altera isolamento por empresa`. Anuncie toda reclassificação.
- Workflows só iniciam com pedido explícito do usuário: comando `/brain-*`,
  pedido de workflow em suas palavras ou resposta afirmativa à sua proposta.
  Esta regra não é esse pedido. Quando o fluxo indicar um workflow, proponha-o
  em uma linha, com o nome e a entrada, e aguarde a resposta.
- Quick: execute você mesmo, sem workflow nem subagente.
- Standard: implemente e, antes de encerrar, proponha `/brain-revisao` com
  `fluxo: standard` e `base` no ramo principal quando a branch tiver commits;
  para diff pequeno, revise com um único `brain-revisor`.
  Proponha `/brain-plano` só quando a pesquisa for ampla.
- Critical: proponha `/brain-plano` com `fluxo_inicial: critical`, apresente o
  plano e aguarde a aprovação. Depois implemente somente os arquivos permitidos
  e proponha `/brain-revisao` com `fluxo: critical` e a mesma `base`. Se o usuário recusar um
  workflow, use um `brain-revisor` e registre a revisão reduzida como limite.
- Investigation ampla: proponha `/brain-auditoria <tema>`; pergunta delimitada
  fica com você ou um `brain-revisor`.
- Corrija somente achados confirmados pela revisão, até duas tentativas, e
  reporte os demais.
