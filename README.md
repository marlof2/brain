# Brain

Esta é a origem Git da base compartilhada do Brain para Codex e Claude Code.
As skills oficiais ficam em [`brain/skills/`](brain/skills/) e os modelos de
Codex e Claude Code em [`brain/integracoes/`](brain/integracoes/). Cada projeto
versiona o próprio conhecimento em `brain/Projeto/`.

## Primeiro uso no seu projeto

Abra o repositório de destino com seu agente de IA e envie este pedido:

> Instale o Brain neste repositório a partir de
> https://github.com/marlof2/brain. Leia este README, siga a skill
> brain-setup da origem e preserve as configurações e skills do projeto.
> Ao final, confira a integração do cliente que estou usando.

Você precisa de um repositório Git já inicializado, Git, shell POSIX e
Node.js 20 ou superior. Para instalar manualmente, execute da raiz do projeto:

```sh
brain_source=$(mktemp -d)
git clone https://github.com/marlof2/brain.git "$brain_source" &&
  node "$brain_source/brain/skills/brain-setup/scripts/instalar.cjs"     --project-root "$PWD"
```

O instalador usa a origem oficial por padrão. Para uma versão escolhida pela
equipe, faça checkout da tag ou do commit no clone e passe a mesma referência
em `--ref`. Depois, siga [brain-setup](brain/skills/brain-setup/SKILL.md) para
conferir os hooks e mesclar instruções ou configurações preexistentes. Use
`--verificar-integracao codex` ou `--verificar-integracao claude` com o
instalador local para conferir os arquivos do cliente.

O setup instala as skills em `brain/skills/` e usa os modelos do Brain para
configurar `.codex/` e `.claude/` no destino. Ele cria os arquivos que faltam.
Quando já existe configuração, o setup preserva o arquivo e indica o que o agente
deve revisar e mesclar. Os guias e rascunhos iniciais ficam em `brain/Projeto/`. O Codex lê o `SKILL.md` indicado pelo `AGENTS.md`.
O Claude Code pode usar os atalhos em `.claude/skills/` ou ler a skill direto
do Brain. Para preencher as notas de Produto, Domínio, Especificações e outras
áreas, use [brain-init](brain/skills/brain-init/SKILL.md). Em projetos grandes,
comece pelos módulos mais críticos.

## Atualizar e migrar

Siga [brain-update](brain/skills/brain-update/SKILL.md). Na raiz do projeto,
rode a prévia, confira a revisão e aplique quando estiver tudo certo:

```sh
node brain/skills/brain-setup/scripts/instalar.cjs --project-root "$PWD" --atualizar
node brain/skills/brain-setup/scripts/instalar.cjs --project-root "$PWD" --atualizar --aplicar
```

Na primeira atualização da versão 2.3.0 ou anterior, use o instalador de um
clone novo da origem. A versão anterior busca as integrações nos caminhos
antigos. Na raiz do projeto, rode:

```sh
brain_source=$(mktemp -d)
git clone https://github.com/marlof2/brain.git "$brain_source" &&
  node "$brain_source/brain/skills/brain-setup/scripts/instalar.cjs" \
    --project-root "$PWD" --atualizar
```

Revise a prévia e repita a chamada ao Node com `--aplicar`. Se a instalação
ainda não tiver `brain/.distribuicao.json`, informe também `--base-ref` e,
quando necessário, `--base-source` da distribuição anterior. Após a migração, inclua no `AGENTS.md` a orientação para ler
`brain/skills/<nome>/SKILL.md`. A atualização preserva `brain/Projeto/` e as
skills próprias da equipe. A atualização traz também os modelos de integração
e indica diferenças que precisem de mesclagem nos manifestos locais.

A equipe pode versionar a instalação e suas atualizações no Git do projeto.
Quem clonar esse projeto recebe a versão já escolhida. Para manter a base
compartilhada, faça as mudanças na origem e valide a nova revisão instalando
em um projeto Git temporário e executando `./brain/brain.sh harness`.
