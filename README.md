# Brain

Origem da base compartilhada do Brain. Este repositório mantém o Núcleo,
a máquina, as skills e as referências de integração para Codex e Claude Code.
Cada projeto guarda o próprio conhecimento em `brain/Projeto/`.

## Instalar no projeto

Com Git, shell POSIX e Node 20 ou superior, clone esta origem e execute:

```sh
git clone https://github.com/marlof2/brain.git
node brain/.agents/skills/brain-setup/scripts/instalar.cjs --project-root /caminho/do/projeto
```

O destino precisa ser a raiz de outro repositório Git. Para os passos de
integração e verificação, veja [brain-setup](.agents/skills/brain-setup/SKILL.md).
Use [brain-init](.agents/skills/brain-init/SKILL.md) para mapear o projeto
depois da instalação.

## Atualizar e manter a base

Faça as mudanças compartilhadas aqui e publique a revisão Git. Em cada
projeto, siga [brain-update](.agents/skills/brain-update/SKILL.md) para revisar
e aplicar a atualização. Use a instalação em um projeto Git temporário para
validar o harness da revisão.
