# Brain

O Brain dá ao agente de IA um ponto de partida para trabalhar no seu projeto.
Ele reúne instruções, skills e verificações para consultar regras de negócio,
escrever especificações e manter a documentação junto com o código.

A base oficial fica no [GitLab da empresa](https://gitlab.saude.ba.gov.br/ndia/brain).
Cada projeto mantém seu próprio conhecimento em `brain/Projeto/`.
A primeira versão oficial é a [v1.0.0](https://gitlab.saude.ba.gov.br/ndia/brain/-/tags/v1.0.0).

## Instalar em um projeto

Abra o repositório do projeto no seu agente de IA e envie:

> Instale o Brain neste projeto a partir de https://gitlab.saude.ba.gov.br/ndia/brain.
> Siga o README e a skill brain-setup. Pergunte qual cliente de IA quero
> configurar e se quero usar Obsidian. Preserve as configurações do projeto.

O ambiente precisa de Git, shell POSIX, Node.js 20 ou superior e acesso SSH ao
repositório oficial. A instalação acontece na raiz Git do projeto de destino.

### Instalação manual

Da raiz do projeto, execute:

```sh
brain_source=$(mktemp -d)
git clone git@gitlab.saude.ba.gov.br:ndia/brain.git "$brain_source" &&
  node "$brain_source/brain/skills/brain-setup/scripts/instalar.cjs" \
    --project-root "$PWD" --client kiro
```

| Escolha | Como usar |
| --- | --- |
| Cliente de IA | Use `--client kiro`, `--client codex` ou `--client claude`. Omita a opção para instalar só a base. |
| Obsidian | Responda à pergunta do terminal. Em execução não interativa, informe `--obsidian sim` ou `--obsidian nao`. |
| Revisão | O padrão é acompanhar a branch padrão. Para reproduzir a versão inicial, clone com `--branch v1.0.0` e passe `--ref v1.0.0` ao instalador. |

O setup cria `brain/`, prepara a estrutura inicial de `brain/Projeto/` e
configura o cliente escolhido. Em arquivos de configuração existentes, ele
indica os pontos a revisar e mesclar. Se quiser acrescentar um cliente depois,
execute o instalador do próprio projeto com `--client NOME`. Consulte a
[skill brain-setup](brain/skills/brain-setup/SKILL.md) para conferir a integração.

Com Obsidian, abra `brain/` como vault. As notas usam os mesmos links Markdown
relativos nas duas opções. Também é possível preparar o Obsidian depois com
`--obsidian sim`. [Detalhes da configuração](brain/skills/brain-setup/references/instalacao.md#obsidian-opcional)

## Começar a usar

O `AGENTS.md` do projeto indica o índice do Brain e o caminho das skills. Peça
ao agente o procedimento que corresponde à tarefa.

| Tarefa | Skill |
| --- | --- |
| Preencher as notas iniciais a partir do código e da documentação | [`brain-init`](brain/skills/brain-init/SKILL.md) |
| Especificar uma funcionalidade antes de implementar | [`brain-especificar`](brain/skills/brain-especificar/SKILL.md) |
| Investigar ou executar uma mudança de engenharia | [`brain-fluxo`](brain/skills/brain-fluxo/SKILL.md) |
| Revisar se as notas ainda refletem o projeto | [`brain-audit`](brain/skills/brain-audit/SKILL.md) |

Em projetos grandes, use `brain-init` por etapas. Comece pelos módulos mais
críticos e amplie a documentação conforme a equipe revisa o que foi mapeado.

## MCP de contrato da API

Se o projeto já tem uma especificação OpenAPI, você pode gerar um servidor MCP
local para o agente consultar endpoints, schemas, regras de negócio e contrato
de autenticação. Após o setup, rode o gerador na raiz do projeto.

```sh
node brain/skills/brain-setup/scripts/gerar-mcp.cjs --openapi docs/openapi.json
```

A geração é opcional e cria `mcp/` no projeto. O servidor usa stdio e consulta
documentos em leitura. O [guia do MCP de contrato](brain/Nucleo/00%20-%20Protocolo/Instalar%20MCP%20de%20Contrato.md)
mostra como compilar, testar e registrar o servidor no cliente escolhido.

## Atualizar a base

Na raiz de um projeto com o Brain instalado, peça ao agente para executar
[`brain-update`](brain/skills/brain-update/SKILL.md). Para rodar manualmente:

```sh
node brain/skills/brain-setup/scripts/instalar.cjs --project-root "$PWD" --atualizar
# Depois de revisar a prévia
node brain/skills/brain-setup/scripts/instalar.cjs --project-root "$PWD" --atualizar --aplicar
```

A atualização consulta a referência registrada no projeto, preserva as notas
de `brain/Projeto/` e mantém os clientes já escolhidos. Se um arquivo compartilhado
também foi alterado localmente, o instalador sinaliza o conflito antes de
aplicar. Versione os arquivos instalados junto com `brain/.distribuicao.json`
para que a equipe receba a mesma base pelo Git do projeto.

## O que fica em cada lugar

| Caminho | Conteúdo |
| --- | --- |
| [`brain/Nucleo/`](brain/Nucleo/) | Princípios, métodos, padrões e modelos reutilizáveis |
| [`brain/skills/`](brain/skills/) | Procedimentos oficiais usados pelos agentes |
| [`brain/integracoes/`](brain/integracoes/) | Modelos acessados pelo setup para configurar os clientes e o Obsidian |
| `brain/Projeto/` | Produto, domínios, especificações, design técnico, decisões e registros do projeto de destino |

Melhorias compartilhadas entram neste repositório. Valide uma nova revisão
instalando-a em um projeto Git temporário e executando `./brain/brain.sh harness`.
