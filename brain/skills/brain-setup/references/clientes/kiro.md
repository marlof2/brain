# Kiro

Escolha `--client kiro` para instalar somente a integração do Kiro. Os modelos
ficam em `brain/integracoes/kiro/`, com estes destinos:

| Caminho no projeto | Função |
| --- | --- |
| `.kiro/steering/brain.md` | Indica o `AGENTS.md`, o índice e o procedimento a consultar. |
| `.kiro/skills/brain-*/SKILL.md` | Entradas nativas que carregam a skill oficial de `brain/skills/`. |
| `.kiro/hooks/brain.json` | Hooks v1 de início de sessão, contexto por pedido e conferência documental no encerramento. |

O [catálogo Kiro](kiro-modelos.md) orienta as recomendações do `brain-fluxo`
por etapa. O usuário aplica o modelo e o esforço no cliente. O steering
encaminha para a skill mesmo quando os hooks não estão disponíveis.

A conferência do encerramento é de leitura. Revise o diagnóstico e use as
verificações previstas no `AGENTS.md`.

**Prompt Submit** é o nome na interface de `UserPromptSubmit` no manifesto v1.
O comando usa o texto do evento ou `USER_PROMPT`, consulta o índice local e
entrega sugestões e o estado do roteamento por stdout. Sugestões do mesmo
conteúdo são omitidas quando há um ID de sessão estável. O Brain grava apenas
o estado de deduplicação, composto por caminhos e hashes. Modelo e esforço da
sessão precisam de confirmação do usuário ou do cliente.

Execute `node brain/skills/brain-setup/scripts/instalar.cjs --project-root "$PWD" --verificar-integracao kiro`
e confira os hooks em uma nova sessão do IDE 1.x ou do CLI no motor V3. No
CLI 2.x com o binário compatível, abra com `kiro-cli chat --v3`. No motor V2,
o formato nativo legado usa hooks no perfil do agente. Em V3, confira a
descoberta com `/hooks`. No IDE, use a seção **Agent Hooks** do workspace.
O teste direto dos comandos comprova a saída local. O disparo automático precisa
ser confirmado na superfície usada, com Git, shell e Node disponíveis.

Referências oficiais do Kiro: [hooks v1](https://kiro.dev/docs/hooks/),
[eventos por cliente](https://kiro.dev/docs/hooks/types/), [migração do CLI](https://kiro.dev/docs/cli/v3/hooks-migration/),
[steering](https://kiro.dev/docs/steering/) e [skills do workspace](https://kiro.dev/docs/skills/).
