## Brain

Instruções da sessão e do usuário prevalecem. Antes de alterar código, inspecione o repositório real.
Use `brain/INDICE.md` somente para localizar a nota pertinente; não carregue todo o Brain.
`brain/Projeto/Especificações/` contém o comportamento vigente.
Fatos inferidos do código permanecem `a-validar` até confirmação.
Não faça commit, push, merge ou deploy sem autorização.

- Leia a skill oficial em `brain/skills/<nome>/SKILL.md` quando ela for indicada.
- Antes de trabalho não trivial e nas transições relevantes, siga `brain-fluxo` para avaliar o roteamento por etapa. Com o roteamento ligado, ao recomendar trocar o modelo principal ou ajustar apenas o esforço, encerre imediatamente com o bloco final de `brain-fluxo`. Retome após o ajuste ou autorização explícita para seguir com a configuração atual.
- Se o hook de entrada não informar o estado do roteamento, consulte `./brain/brain.sh roteamento status` e o catálogo do cliente antes de avançar na análise. A ausência do aviso não dispensa a triagem.
- Classifique e declare o fluxo pelos **Workflows por Risco**. Preserve leitura quando o pedido for de investigação.
- Durante o trabalho, informe em frases curtas transições relevantes, como consulta ao Brain, verificações e pendências. Evite repetir mensagens em cada comando ou prompt; só relate hooks e resultados efetivamente observados.
- Ao encontrar e consultar regra, nota ou domínio pertinente, informe brevemente a fonte e, quando útil, sua orientação. Distinga sugestões do hook de fontes lidas; informe ausência de fonte quando afetar a tarefa.
- Siga a autoalimentação do Brain ao atualizar notas ou fontes. Depois de revisar os vínculos, execute `./brain/brain.sh finalizar` antes de encerrar uma implementação. Use `./brain/brain.sh harness` em mudanças da infraestrutura do Brain.
- Antes da resposta final no Codex, execute `./brain/brain.sh modelos-executados` e inclua seu resumo de modelos observados e subagentes. Informe ausência de evidência quando indicada. Em qualquer cliente, informe o modelo principal selecionado como **Modelo principal:** seguido apenas do nome ou de “desconhecido”. Quando houver subagentes, distinga modelos solicitados e confirmados. Em pausas de aprovação, preserve o formato exato de `brain-fluxo`.
  Em retomadas da mesma tarefa que passaram por mais de um turno, use `modelos-executados --turnos N` com a quantidade de turnos consecutivos da tarefa.
- Brain ausente: instale pelo [Git oficial do Brain](https://gitlab.saude.ba.gov.br/ndia/brain), seguindo o README. Estrutura incompleta ou hooks falhando: skill `brain-setup`.
- Avançar a revisão da base distribuída pelo Git: skill `brain-update`.
- Preencher `brain/Projeto/` com o conhecimento local: skill `brain-init`.
- Revisar conhecimento existente contra o código: skill `brain-audit`.
