# Kiro

Escolha `--client kiro` para instalar somente a integração do Kiro. Os modelos
ficam em `brain/integracoes/kiro/`, com estes destinos:

| Caminho no projeto | Função |
| --- | --- |
| `.kiro/steering/brain.md` | Indica o `AGENTS.md`, o índice e o procedimento a consultar. |
| `.kiro/skills/brain-*/SKILL.md` | Entradas nativas que carregam a skill oficial de `brain/skills/`. |
| `.kiro/hooks/brain.json` | Hooks v1 de início de sessão e conferência documental no encerramento. |

A conferência do encerramento é de leitura. Revise o diagnóstico e use as
verificações previstas no `AGENTS.md`.

Execute `node brain/skills/brain-setup/scripts/instalar.cjs --project-root "$PWD" --verificar-integracao kiro`
e confira os hooks em uma nova sessão do cliente. O teste direto dos comandos
comprova a saída local. O disparo no IDE, CLI ou Web precisa ser confirmado no
cliente, com Git, shell e Node disponíveis no ambiente de execução.

Referências oficiais do Kiro: [hooks v1](https://kiro.dev/docs/hooks/),
[eventos por cliente](https://kiro.dev/docs/hooks/types/),
[steering](https://kiro.dev/docs/steering/) e [skills do workspace](https://kiro.dev/docs/skills/).
