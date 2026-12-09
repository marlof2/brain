# Brain

Esta é a origem oficial da base compartilhada do Brain no GitLab da empresa.
As skills oficiais ficam em [`brain/skills/`](brain/skills/) e os modelos de
Codex, Claude Code e Kiro em [`brain/integracoes/`](brain/integracoes/). Cada projeto
versiona o próprio conhecimento em `brain/Projeto/`.

## Primeiro uso no seu projeto

Abra o repositório de destino com seu agente de IA e envie este pedido:

> Instale o Brain neste repositório a partir de
> https://gitlab.saude.ba.gov.br/ndia/brain e configure para o Kiro. Leia este README,
> siga a skill brain-setup e preserve as configurações e skills do projeto.
> Na instalação, pergunte se quero usar Obsidian e confira a integração escolhida.

Você precisa de um repositório Git já inicializado, Git, shell POSIX e
Node.js 20 ou superior. Para instalar manualmente, execute da raiz do projeto:

```sh
brain_source=$(mktemp -d)
git clone git@gitlab.saude.ba.gov.br:ndia/brain.git "$brain_source" &&
  node "$brain_source/brain/skills/brain-setup/scripts/instalar.cjs" \
    --project-root "$PWD" --client kiro
```

O instalador usa o GitLab da empresa por padrão. Use uma conta com acesso ao
projeto e uma chave SSH cadastrada no GitLab. Para uma versão escolhida pela
equipe, faça checkout da tag ou do commit no clone e passe a mesma referência
em `--ref`. Depois, siga [brain-setup](brain/skills/brain-setup/SKILL.md) para
conferir os hooks e mesclar instruções ou configurações preexistentes. Use
`--verificar-integracao` com `codex`, `claude` ou `kiro` com o
instalador local para conferir os arquivos do cliente.

Sem `--client`, o setup instala a base, incluindo as skills em
`brain/skills/`, os modelos em `brain/integracoes/` e a estrutura
`brain/Projeto/`. Escolha `--client kiro`, `--client codex` ou
`--client claude` para configurar apenas aquele cliente. Se já tiver
a base, execute o instalador local com `--client NOME` para acrescentar uma
integração. Quando uma configuração já existe, o setup preserva o arquivo e
indica o que revisar e mesclar.

O Kiro recebe hooks, steering e entradas nativas de skills em `.kiro/`.
As entradas apontam para os procedimentos oficiais em `brain/skills/`.
Consulte a [referência do Kiro](brain/skills/brain-setup/references/clientes/kiro.md).
O Codex lê o `SKILL.md` indicado pelo `AGENTS.md`.
O Claude Code pode usar os atalhos em `.claude/skills/` ou ler a skill direto
do Brain. Para preencher as notas de Produto, Domínio, Especificações e outras
áreas, use [brain-init](brain/skills/brain-init/SKILL.md). Em projetos grandes,
comece pelos módulos mais críticos.

## Obsidian opcional

O setup pergunta se você quer usar o Brain no Obsidian. Em uma instalação
feita por agente, diga se prefere usar o aplicativo ou trabalhar com Markdown.
O agente passa `--obsidian sim` ou `--obsidian nao` quando executa o instalador
sem um terminal interativo.

- Com a opção positiva, abra `brain/` como vault. O instalador cria
  `brain/.obsidian/` com preferências iniciais para links Markdown relativos
  e para a pasta de modelos `Nucleo/_Templates`.
- A outra opção mantém as mesmas notas em Markdown e não cria a configuração
  do Obsidian.

Para ativar depois, execute o instalador local com `--obsidian sim`. As
preferências existentes são preservadas. Veja a
[referência de instalação](brain/skills/brain-setup/references/instalacao.md#obsidian-opcional).

## Atualizar e migrar

A atualização mantém os clientes já escolhidos. Siga
[brain-update](brain/skills/brain-update/SKILL.md). Na raiz do projeto,
rode a prévia, confira a revisão e aplique quando estiver tudo certo:

```sh
node brain/skills/brain-setup/scripts/instalar.cjs --project-root "$PWD" --atualizar
node brain/skills/brain-setup/scripts/instalar.cjs --project-root "$PWD" --atualizar --aplicar
```

### Migrar uma instalação que ainda aponta para o GitHub

Na raiz do projeto, indique o GitLab na prévia. Use `--ref HEAD` para seguir a
branch padrão do GitLab, ou selecione a tag ou o commit da sua equipe:

```sh
node brain/skills/brain-setup/scripts/instalar.cjs --project-root "$PWD" \
  --atualizar --source git@gitlab.saude.ba.gov.br:ndia/brain.git --ref HEAD
```

Após revisar, repita com `--aplicar`. O registro `brain/.distribuicao.json`
passa a apontar para o GitLab e as próximas atualizações usam essa origem.

Para migrar a versão 2.3.0 ou anterior, use o instalador de um
clone novo da origem. A versão anterior busca as integrações nos caminhos
antigos. Na raiz do projeto, rode:

```sh
brain_source=$(mktemp -d)
git clone git@gitlab.saude.ba.gov.br:ndia/brain.git "$brain_source" &&
  node "$brain_source/brain/skills/brain-setup/scripts/instalar.cjs" \
    --project-root "$PWD" --atualizar \
    --source git@gitlab.saude.ba.gov.br:ndia/brain.git --ref HEAD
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
