# Catálogo Claude Code — Model Routing

Este catálogo e a confirmação específica de modelos restritos aplicam-se somente com `./brain/brain.sh roteamento` ligado. No modo manual, o hook do Brain deixa de pedir confirmação de modelo; permissões nativas e outros hooks continuam vigentes.

Verificado em 2026-12-05 com Claude Code 2.1.337. Recomendação inicial derivada da matriz do Codex e da documentação oficial, não benchmark nem garantia de qualidade. Confirme disponibilidade no cliente, plano e provedor; `availableModels` pode restringir a escolha. A [política genérica](../../../../Nucleo/08%20-%20Trabalho%20com%20IA/Model%20Routing.md) rege a decisão, inclusive risco, custo total e fallback. Os nomes do Codex não existem aqui.

Use os aliases, que acompanham a versão vigente do provedor. Na API Anthropic: `haiku` = Haiku 5.5, `sonnet` = Sonnet 5.5, `opus` = Opus 5.5 (padrão da maioria dos planos) e `fable` = Fable 5.2 (maior capacidade). Em Bedrock, Vertex ou Foundry o mapeamento difere; consulte `/model`.

| Atividade | Recomendação inicial | Esforço |
| --- | --- | --- |
| Leitura delimitada, resumo, extração, Markdown, organização, índices | `haiku` ou script para índices determinísticos | medium |
| Identificar duplicidades, skills simples, frontend rotineiro | `sonnet` | medium |
| Inconsistências documentais, mapeamento de código, especificação existente, hooks/scripts, implementação de especificações aprovadas, testes delimitados | `sonnet` | high |
| Pesquisa de engenharia de IA ou metodologias, comparação de práticas, lacunas no Brain, planejamento arquitetural, especificações complexas | `opus` | high |
| Regras complexas, refatoração ou backend complexo, code review, orquestração complexa, Context, Harness e Evaluation Engineering | `opus` | high |
| Auditoria arquitetural crítica ou problema não resolvido após tentativa adequada | `fable` | high; `xhigh` ou `max` só com ganho justificado |

Por etapa, como ponto de partida:

| Etapa | Leve | Média | Complexa ou Critical |
| --- | --- | --- | --- |
| Pesquisa | `haiku` medium (leitor) | `sonnet` medium | `opus` high |
| Planejamento | `sonnet` medium | `opus` medium | `opus` high; `fable` high se a dificuldade persistir |
| Implementação | `haiku` ou `sonnet` medium | `sonnet` high | `opus` high |
| Revisão | `sonnet` medium | `opus` high | `opus` xhigh ou `fable` high |

Critérios: a capacidade precisa cobrir ambiguidade, impacto e dependências da etapa. O custo relativo decide entre modelos suficientes. O esforço sobe com falha ou ambiguidade e desce quando a etapa é mecânica. No Claude Code, a documentação dá `medium` como esforço padrão dos quatro modelos (observado no Stop da retomada em Haiku); `xhigh` e `max` são aceitos por eles e aumentam tempo e tokens. Em indisponibilidade, suba um nível (`haiku` → `sonnet` → `opus` → `fable`). Se nenhum modelo suficiente estiver disponível ou autorizado, interrompa e informe. Valide sempre o resultado.

## Custo relativo

Preço público da API Anthropic em USD por milhão de tokens de entrada/saída, conforme a tabela de modelos da skill `claude-api` embarcada no Claude Code (cache de 2026-11-03; confira em [preços](https://platform.claude.com/docs/en/about-claude/pricing)): Haiku 5.5 0,10/0,50 (prompts até 100K); Sonnet 5.5 2/10; Opus 5.5 4/20; Fable 5.2 8/40. Assinaturas consomem limites do plano, não esses preços. Cache, modo rápido e tokens de raciocínio alteram o custo efetivo. Opus custa cerca de 2× Sonnet; por isso, uma troca Opus ⇄ Sonnet na principal raramente compensa a interrupção. Haiku custa cerca de 1/20 de Sonnet: a economia relevante vem de delegar leitura e extração a subagente, não de pausar a principal.

## Identificar, trocar e delegar

- **Modelo da principal**: o contexto de sistema do Claude Code declara o ID do modelo da sessão, e é essa a fonte do agente. Na sonda com plan mode, o contexto de sistema declarou Sonnet 5.5, o modelo efetivo. Após `/model`, fallback ou dúvida, confirme em `/status`. O usuário vê o modelo em `/model`, `/status` e na statusline (`model.id`). A documentação diz que o `SessionStart` "nem sempre" traz `model`: veio na sessão interativa (startup), mas não nas sondas `-p` (startup e resume). `UserPromptSubmit` não traz modelo. Por isso, o adaptador do Brain não injeta modelo no Claude.
- **Esforço**: não é conhecido antes do turno. `Stop` e eventos de ferramenta trazem `effort.level` (observado no Stop) e, segundo a documentação, a statusline mostra `effort.level`. Sem valor conhecido, informe esforço desconhecido e não o infira.
- **Troca da principal**: só o usuário a efetiva, com `/model`, `/effort`, `--model`, `--effort`, `ANTHROPIC_MODEL` ou a configuração `model`/`effortLevel`. O agente não tem ferramenta para trocar o próprio modelo, e nenhum hook define o modelo: `PreModelSwitch` só bloqueia ou observa, e `PostModelSwitch` só adiciona contexto. Sem essa troca efetiva, a recomendação é apenas sugestão: use o aviso **Model Routing — troca recomendada** de `brain-fluxo`. Na sessão interativa, `/model opus` pediu confirmação (o histórico é relido no novo modelo), disparou `PostModelSwitch` e `/status` passou a mostrar Opus; também gravou `"model": "opus"` em `~/.claude/settings.json`. Sugira teclar `s` no seletor ou usar `--model` ao iniciar, para valer só na sessão. No aviso, o campo `Raciocínio recomendado` (rótulo fixo do hook) leva o nível de `effort`. O Brain não altera `model` nem `effortLevel` em configurações.
- **Trocas automáticas alheias ao Brain**: o `opusplan` (escolhido pelo usuário) usa Opus no plan mode e Sonnet na execução; `fallbackModel` atua em sobrecarga ou indisponibilidade; segundo a documentação, classificadores de segurança podem mover a sessão para outro modelo (`switchModelsOnFlag`). Na sonda `-p` da 2.1.337, `--model haiku` com `--permission-mode plan` executou em Sonnet 5.5; no modo default, ficou em Haiku. Nenhuma dessas trocas é roteamento por etapa. Para conhecer o modelo efetivo, consulte o contexto de sistema ou `/status`, sem deduzi-lo do pedido.
- **Subagentes**: a seleção é efetiva (sondado: frontmatter `model: sonnet` rodou em Sonnet 5.5 sob principal Haiku). Segundo a documentação, a precedência é o parâmetro `model` da chamada `Agent` (alias), depois o `model` do frontmatter (`inherit` incluído), depois `CLAUDE_CODE_SUBAGENT_MODEL` e por fim o modelo da principal. O esforço segue a chamada (`effort`), o frontmatter `effort` e depois `CLAUDE_CODE_SUBAGENT_EFFORT`, mas `CLAUDE_CODE_EFFORT_LEVEL` prevalece sobre todos. Com `CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1`, os parâmetros por chamada são ignorados. Os papéis distribuídos [brain-leitor](../../../../integracoes/claude/agents/brain-leitor.md) e [brain-revisor](../../../../integracoes/claude/agents/brain-revisor.md) usam `model: inherit` e esforço livre. Passe `model` e `effort` na chamada quando a delegação já estiver autorizada. Escolher o modelo não amplia as ferramentas do papel.
- **Retomada**: `--resume` mantém o modelo salvo, salvo as exceções documentadas (modelo retirado, `availableModels`, `ANTHROPIC_DEFAULT_MODEL`, provedores com deployment). Na sonda, Haiku persistiu; o esforço definido por `--effort` não persistiu e voltou a `medium`. Para outro modelo na retomada, use `--model`.

## Aprovação de subagente

Decisão do usuário (2026-12-06): **Fable** (inclui Mythos) exige aprovação antes de criar ou retomar subagente, inclusive por herança da principal ou `inherit`; Opus high e Sonnet high são alternativas pré-autorizadas como escolha de modelo. Nenhuma autoriza delegação ou ferramentas. O equivalente do Astra do Codex não é presumido; a restrição foi escolhida por custo.

- **Instrução**: `brain-fluxo` faz o agente encerrar o turno com o bloco **Model Routing — aprovação de subagente**, sem chamar `Agent`; o Stop reconhece o bloco.
- **Bloqueio técnico**: o `PreToolUse` (`Agent|Task|SendMessage`, `hook PreToolUse claude subagente`) resolve o modelo efetivo e devolve `permissionDecision: "ask"` para modelo restrito ou indeterminado. A ordem é FORCE, `model` da chamada, frontmatter de `.claude/agents` do projeto ou do usuário, `CLAUDE_CODE_SUBAGENT_MODEL` e modelo da principal no transcript. `model: inherit` na chamada conta como ausente, e `fork` herda a principal mesmo com FORCE, como diz a documentação. O `PostToolUse` registra por sessão, num arquivo por `agentId`, o `resolvedModel` restrito (sem ele, como em background, usa a mesma resolução), para pedir confirmação ao retomar com `SendMessage`. Sem Node, o `brain.sh` sai com código 2 e bloqueia.
- **Efeito**: na sessão interativa abre a confirmação nativa (Sim; Sim e não perguntar de novo para aquele tipo; Não), inclusive com auto mode ligado. Em `-p`, o `ask` vira recusa (`permission_denials`). Escopo amplo: responder no chat basta para a instrução; para dispensar o diálogo, inicie a sessão com `BRAIN_MODELOS_APROVADOS=fable` (casamento por termo inteiro do ID).
- **Limites**: o hook não lê frontmatter de agentes definidos só por `--agents`, de plugins, de subpastas de `.claude/agents` nem de arquivos cujo `name:` difere do nome do arquivo; nesses casos cai na variável ou na principal. A retomada é reconhecida pelo `agentId` registrado, não por nome. Um agente embutido sem frontmatter é tratado como herdeiro da principal. Não foram testados `bypassPermissions` nem `--dangerously-skip-permissions`. A opção "não perguntar de novo" não foi testada. Recusar o diálogo pode encerrar o turno sem Stop.

## Quando interromper

Compare capacidade e custo para a etapa restante. Capacidade insuficiente pede escalonamento. Para reduzir custo, avalie o volume de trabalho e o custo de interromper e retomar, como numa documentação extensa em `fable`. Quando a troca for recomendada e depender do usuário, siga o formato de `brain-fluxo`; o Stop do Claude o reconhece via `last_assistant_message`.

Fontes oficiais: [modelos](https://code.claude.com/docs/en/model-config), [subagentes](https://code.claude.com/docs/en/sub-agents), [hooks](https://code.claude.com/docs/en/hooks), [configuração](https://code.claude.com/docs/en/settings), [statusline](https://code.claude.com/docs/en/statusline).
