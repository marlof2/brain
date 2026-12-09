# Claude Code

Versão de referência: 2.1.337 (06/12/2026). Documentação:
[hooks](https://code.claude.com/docs/en/hooks), [skills](https://code.claude.com/docs/en/skills),
[subagentes](https://code.claude.com/docs/en/sub-agents),
[memória e regras](https://code.claude.com/docs/en/memory),
[configuração](https://code.claude.com/docs/en/settings),
[workflows](https://code.claude.com/docs/en/workflows).

O setup configura o Claude Code a partir dos modelos em
[`brain/integracoes/claude/`](../../../../integracoes/claude/).
Os caminhos abaixo são os usados no projeto de destino.

## Arquivos

| Recurso | Local | Contrato |
| --- | --- | --- |
| Entrada | `CLAUDE.md` | Contém `@AGENTS.md`. Preserve outros imports. |
| Hooks e permissões | `.claude/settings.json` | Chave `hooks` com `SessionStart`, `UserPromptSubmit` e `Stop`, mais `PreToolUse` (`Agent|Task|SendMessage`) e `PostToolUse` (`Agent|Task`) com `hook <Evento> claude subagente` para a aprovação de modelo de subagente. Preferências pessoais ficam em `.claude/settings.local.json`. |
| Skills | `.claude/skills/<nome>` | Atalho para `../../brain/skills/<nome>`. Se o sistema não permitir links, consulte `brain/skills/<nome>/SKILL.md` diretamente. |
| Regra de fluxo | `.claude/rules/brain-fluxo.md` | Carregada em toda sessão. |
| Papéis | `.claude/agents/brain-leitor.md`, `brain-revisor.md` | Subagentes em leitura, restritos por hook `PreToolUse` no frontmatter: o leitor em `Read` (`hook PreToolUse claude`) e o revisor em `Bash` (`hook PreToolUse claude revisor`). |
| Workflows | `.claude/workflows/brain-*.js` | Só iniciam com pedido explícito do usuário. |

Comando de cada hook, em `{"hooks":[{"type":"command","command":...,"timeout":N}]}`:

```sh
sh "${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel)}/brain/brain.sh" hook <Evento> claude
```

Timeouts: 15 s para `SessionStart` e `UserPromptSubmit`; 8 s para `PreToolUse` e `PostToolUse`; 180 s para `Stop`.
Copie da origem as permissões `ask` para `git commit`, `git push` e `git merge` e
`deny` de `Read` em `.env` e `.env.local`. Ao mesclar, acrescente os grupos do
Brain ao array de cada evento, preservando os grupos existentes.

## Verificação

Execução direta, sem tocar o estado real dos hooks:

```sh
T=$(mktemp -d)
printf '%s' '{"session_id":"setup"}' | TMPDIR=$T CLAUDE_PROJECT_DIR=$PWD \
  sh brain/brain.sh hook SessionStart claude
printf '%s' '{"session_id":"setup","prompt":"como configuro os hooks?"}' | \
  TMPDIR=$T CLAUDE_PROJECT_DIR=$PWD sh brain/brain.sh hook UserPromptSubmit claude
printf '%s' '{"session_id":"setup","stop_hook_active":false}' | \
  TMPDIR=$T CLAUDE_PROJECT_DIR=$PWD sh brain/brain.sh hook Stop claude
```

Esperado: JSON com `hookSpecificOutput.hookEventName` igual ao evento (o Stop
devolve `{}` ou `decision: block` com o motivo). O Stop devolve ao agente o
`harness` que falhou ou a pendência documental, sem repetir o mesmo motivo e com
no máximo duas continuações por falha do `harness` por sessão.

Restrição do revisor: com o payload
`{"tool_name":"Bash","tool_input":{"command":"rm -rf x"}}` em
`hook PreToolUse claude revisor`, o esperado é código 2 e a mensagem de recusa;
com `git status`, código 0.

Disparo real: verifique se o agente recebeu o contexto adicional de
`SessionStart` e `UserPromptSubmit` na sessão. `/hooks` lista os hooks carregados
e `/skills` as skills descobertas. Alterações em `settings.json` valem em nova
sessão. Use `/reload-skills` após editar skills ou workflows. Dynamic Workflows
dependem do plano e da opção em `/config` e são iniciados por pedido do usuário.

Para seleção de modelo, esforço, subagentes e limites da troca da sessão principal, consulte o [catálogo Claude Code](claude-code-modelos.md); a política é conduzida por `brain-fluxo`.
