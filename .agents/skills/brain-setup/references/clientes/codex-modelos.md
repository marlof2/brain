# Catálogo Codex — Model Routing

Este catálogo e a confirmação específica para Astra aplicam-se somente com `./brain/brain.sh roteamento` ligado. No modo manual, a pessoa escolhe o modelo sem essa confirmação do Brain; outras permissões continuam vigentes.

Verificado em 2026-12-05. Matriz inicial proposta pelo usuário, não benchmark nem garantia de qualidade. Confirme disponibilidade efetiva no cliente e conta; preços e seleção podem mudar. A [política genérica](../../../../../brain/Nucleo/08%20-%20Trabalho%20com%20IA/Model%20Routing.md) rege a decisão, inclusive risco, custo total e fallback.

| Atividade | Recomendação inicial | Esforço |
| --- | --- | --- |
| Leitura delimitada, resumo, extração, Markdown, organização, índices | `gpt-6-luna` ou script para índices determinísticos | high |
| Identificar duplicidades, skills simples, frontend rotineiro | `gpt-6.1-terra` | medium |
| Inconsistências documentais, mapeamento de código, especificação existente, hooks/scripts, implementação de especificações aprovadas, testes delimitados, implementação de Model Routing | `gpt-6.1-terra` | high |
| Pesquisa de engenharia de IA ou metodologias, comparação de práticas, crítica de artigos, lacunas no Brain, planejamento arquitetural, especificações complexas | `gpt-6.2-sol` | high |
| Regras complexas, refatoração complexa, backend complexo, code review, projeto de Model Routing, Context, Harness e Evaluation Engineering, orquestração complexa | `gpt-6.2-sol` | high |
| Auditoria arquitetural crítica ou problema não resolvido | `gpt-6.2-astra` | conforme necessidade e disponibilidade |

O esforço depende do problema, não só da linha da matriz. Suba quando falhas, impacto ou ambiguidade exigirem, reduza quando seguro. Se o recomendado não estiver disponível, consulte o catálogo efetivo do cliente e escolha capacidade suficiente: para tarefas simples tente Terra ou Sol; para Terra tente Sol; para Sol ou Astra use a alternativa disponível de menor custo que satisfaça a etapa, incluindo 6.1 Sol na IDE quando suficiente e disponível. Se não houver capacidade adequada ou autorização, interrompa e informe. Não suponha que outro modelo satisfaça a tarefa sem verificar o resultado.

## Disponibilidade e custo

Sonda local sem turno pago: `codex --version` 0.167.0; App Server `initialize` + `model/list` expôs `gpt-6.2-sol`, `gpt-6.2-astra`, `gpt-6.1-terra`, `gpt-6.1-sol`, `gpt-6-astra`, `gpt-6-sol`, `gpt-6-luna`, `gpt-5.6-luna`. Todos anunciavam low, medium, high, xhigh e max; ultra também exceto nas Lunas. Default low em 6.2 Sol/Astra, 6.1 Terra/Sol e 6 Astra; medium em 6 Sol e Lunas. Isso descreve a sonda, não toda conta ou superfície. Terra requer CLI >= 0.159.0. Fontes indicam app/CLI para 6.2 e Terra; não presumir extensão quando omitida.

Créditos Standard publicados (por milhão de tokens entrada/cache/saída): Luna 2,5/0,25/12,5; Terra 25/1,25/125; 6.2 Sol 50/2,5/250; 6.2 Astra 200/10/1000. A fonte também publica preços em USD em tabela distinta; a cobrança aplicável depende de modalidade, cache e velocidade. Para outros modelos consulte a fonte. Custo e tokens não são intercambiáveis, nem representam preço efetivo de toda assinatura.

## Operação e limites

CLI: `/model [id] --reasoning=high` e `/status`; Desktop e IDE oferecem seletor. O `config.toml` local é compartilhado por Desktop, CLI e IDE; documentação usa 6.1 Sol como exemplo transversal incluindo IDE. Disponibilidade varia. App Server: cliente que controla `turn/start` pode enviar `model` e `effort`, que passam a defaults de turnos seguintes; não muda turno em andamento. Essa capacidade não autoriza criar servidor ou modificar configurações globais.

Subagentes: precedência por campo é TOML do papel > override de spawn > `[agents]` > pai. Os TOMLs deste projeto não fixam modelo ou esforço. Quando a ferramenta expõe os dois, envie modelo e esforço apenas com autorização, valide compatibilidade e resultado. Isso não altera a principal nem concede autorização para ferramentas. Hooks Codex fornecem `model` nos campos comuns de SessionStart e UserPromptSubmit; o Brain apenas transmite o valor válido do evento atual, ou informa ausência. O evento não inclui esforço. No `UserPromptSubmit`, o Brain tenta ler `turn_context.effort` no final da transcrição local, exigindo o mesmo `turn_id` e modelo. O formato e a disponibilidade desse registro podem variar. Sem correspondência, o esforço fica indisponível. Com uma recomendação apenas de esforço, o agente usa a mesma pausa e repete o modelo nos dois campos. A documentação dessas capacidades não comprova execução automática de hook ou mudança de sessão nesta instalação.

Antes de iniciar ou retomar subagente em qualquer Astra, siga a aprovação explícita e o aviso de `brain-fluxo`; Sol 6.2 e Terra high são alternativas autorizadas para escolha de modelo, não para delegação em si. Considere também herança e precedência de configuração: se não puder determinar o modelo antes da chamada, não assuma um modelo autorizado. A regra é orientação ao agente, não bloqueio técnico da chamada.

Fontes oficiais: [modelos](https://learn.chatgpt.com/docs/models), [preços](https://learn.chatgpt.com/docs/pricing), [subagentes](https://learn.chatgpt.com/docs/agent-configuration/subagents), [hooks](https://learn.chatgpt.com/docs/hooks), [configuração](https://learn.chatgpt.com/docs/config-file/config-reference), [skills](https://learn.chatgpt.com/docs/build-skills), [turnos App Server](https://learn.chatgpt.com/docs/app-server#turns), [model/list](https://learn.chatgpt.com/docs/app-server#list-models-modellist), [comandos](https://learn.chatgpt.com/docs/developer-commands).
