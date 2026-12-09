# Codex

Versão de referência: Codex CLI 0.167.0 (29/11/2026). O contrato de `UserPromptSubmit` sobre modelo e esforço também foi conferido no [código do Codex CLI 0.174.0](https://github.com/openai/codex/blob/rust-v0.174.0/codex-rs/hooks/src/events/user_prompt_submit.rs) em 09/12/2026. Documentação:
[customização](https://learn.chatgpt.com/docs/customization/overview),
[hooks](https://learn.chatgpt.com/docs/hooks),
[subagentes](https://learn.chatgpt.com/docs/agent-configuration/subagents).

O setup configura o Codex a partir dos modelos em
[`brain/integracoes/codex/`](../../../../integracoes/codex/).
Os caminhos abaixo são os usados no projeto de destino.

## Arquivos

| Recurso | Local | Contrato |
| --- | --- | --- |
| Entrada | `AGENTS.md` na raiz Git | Use a [seção Brain](../entrada-agentes.md) nas instruções do projeto e preserve as orientações locais. |
| Hooks | `.codex/hooks.json` | Chave `hooks` com `SessionStart`, `UserPromptSubmit` e `Stop`. |
| Skills | `brain/skills/<nome>/SKILL.md` | Leitura direta conforme o `AGENTS.md`. |
| Papéis | `.codex/agents/*.toml` | `leitor`, `executor` e `revisor`, copiados pelo instalador. Leitor e revisor desativam apps e pedidos de elevação. |

Comando de cada hook, com `timeout`, `statusMessage` e, nos eventos de contexto,
`additionalContextLimit: 2000` (limiar aproximado em tokens do cliente; o Brain limita suas sugestões a 2.000 caracteres):

```sh
sh "$(git rev-parse --show-toplevel)/brain/brain.sh" hook <Evento> codex
```

Timeouts: 15 s para contexto e 180 s para `Stop`.

Em manifesto existente, revise `hooks` evento por evento. Acrescente o grupo
do Brain onde faltar e preserve os grupos locais. Se já houver um comando do
Brain equivalente, confira o existente para evitar dois disparos do mesmo evento.

## Verificação

Execute os comandos do manifesto com `TMPDIR` temporário. Para `SessionStart`,
use `{"session_id":"setup","model":"gpt-6.2-sol"}`. Para `UserPromptSubmit`,
inclua `"prompt":"como configuro os hooks?"` e use o mesmo `session_id`.
Nesses eventos de entrada, espere `hookSpecificOutput.hookEventName` igual ao
evento e o modelo quando fornecido no payload. Para verificar esforço, envie também `turn_id` e `transcript_path` de uma transcrição de teste com uma entrada `turn_context` do mesmo turno e modelo. O esforço só aparece no contexto de `UserPromptSubmit` com roteamento ativo e registro disponível. Para `Stop`, use
`{"session_id":"setup","stop_hook_active":false}`. O resultado é `{}` ou
`decision: "block"` com o motivo, conforme o estado do checkout.

Disparo real: hooks de projeto só executam depois de revisados e confiados pela
interface do Codex. Peça ao usuário essa revisão e confirme numa nova sessão que
o contexto do Brain aparece. Os papéis herdam sandbox e permissões da sessão;
para revisão realmente em leitura, abra uma sessão com sandbox de leitura.

Para um teste de regressão pelo cliente, use um pedido que exija mapear código
de mais de um componente e inicie Terra em `low`. Confira no
`UserPromptSubmit` o esforço do turno e a resposta final com o aviso de pausa,
antes de qualquer leitura de código do produto. Retome o mesmo chat com Terra em
`low` com “Continue de onde parou” e confira o bloqueio no `UserPromptSubmit`
antes de qualquer chamada ao modelo. Repita com Terra em `high` e confira uma
ação de leitura autorizada. Como controles, faça uma leitura simples com Terra em `low` e use
Luna para um mapeamento que exija Terra. Registre o resultado observado, o cliente
e sua versão. Os contratos locais também exercitam transcrições ausentes ou
incompletas e garantem que avisos inválidos ou emitidos em modo manual não
dispensem as verificações do `Stop`.

No Codex, o `Stop` guarda temporariamente o modelo e esforço recomendados quando
reconhece o bloco de pausa da sessão principal. Se o próximo prompt for uma
retomada genérica do mesmo chat e a configuração incompatível estiver
comprovadamente igual, o `UserPromptSubmit` bloqueia o envio e mostra a
recomendação. Uma configuração ajustada, uma autorização expressa no prompt e
perguntas de esclarecimento passam pelo hook. Nos demais casos a confirmação
continua a cargo do agente. O Brain não classifica texto livre no hook. O registro
temporário se encerra com o ajuste confirmado ou com uma nova resposta final comum.

Antes da resposta final, siga `brain-fluxo` para consultar
`./brain/brain.sh modelos-executados`. O modelo recebido no hook de entrada
e os modelos observados nos registros de execução são informações distintas.

Para seleção de modelo, esforço, capacidades e limites por superfície, consulte o [catálogo Codex](codex-modelos.md); a política é conduzida por `brain-fluxo`.
