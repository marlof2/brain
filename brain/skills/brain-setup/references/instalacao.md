# Instalação do Brain

## Origem e primeira execução

O [repositório do Brain](https://github.com/marlof2/brain) centraliza o Núcleo,
a máquina, as skills e os modelos de integração em
`brain/integracoes/`. O instalador lê uma revisão
Git da origem e grava o commit e os hashes dos arquivos distribuídos em
`brain/.distribuicao.json`.

No primeiro uso, peça ao agente que instale pelo link do repositório oficial
e siga o README. Ele deve clonar a origem em uma pasta temporária ou fora
do projeto e executar o instalador que está em
`brain/skills/brain-setup/scripts/instalar.cjs` no clone.

## Instalar

1. Confirme que o destino é a raiz do repositório Git do projeto e que não há
   `brain/`. Se houver, não reinstale: diagnostique e repare pela skill.
2. Execute:

   ```sh
   node /caminho/da/origem/brain/skills/brain-setup/scripts/instalar.cjs \
     --project-root "$(git rev-parse --show-toplevel)" --client kiro
   ```

   Rode o exemplo na raiz Git do destino e use o caminho do clone da origem.
   Use `--client kiro`, `--client codex` ou `--client claude` conforme o pedido.
   Omita a opção para instalar apenas a base.
   `--name "Nome do Projeto"` é opcional. A origem padrão é
   `https://github.com/marlof2/brain.git` e a referência padrão é `HEAD`.
   Use `--source` para outra origem autorizada, inclusive um repositório Git
   local, e `--ref` para selecionar branch, tag ou commit. Repositórios
   privados usam a autenticação configurada no Git.
3. Leia a saída:
   - `Preservado por já existir`: arquivo preexistente mantido pelo instalador.
   - `Mesclar pela referência do cliente`: arquivo com itens pendentes. Use a
     referência do cliente para resolver cada item e preserve as configurações locais.
4. Siga as etapas 5 a 8 da skill para conferir e verificar a integração.

A instalação base cria `brain/` e, se estiver ausente, `AGENTS.md`. Somente
o cliente escolhido recebe sua configuração nativa:

- **Kiro:** `.kiro/hooks/`, `.kiro/steering/` e entradas de skills em `.kiro/skills/`.
- **Claude Code:** `CLAUDE.md`, `.claude/settings.json`, atalhos de skills, papéis,
  regras e workflows.
- **Codex:** `.codex/hooks.json` e os papéis em `.codex/agents/`.

O setup pode adicionar um cliente depois, com o instalador local e
`--client NOME`. As integrações existentes permanecem no projeto.

O próprio setup cria o MANIFESTO com `versao_nucleo` e a camada `Projeto/` limpa, com
Produto, Domínio, Especificações, Design Técnico, Decisões e Registros. Inclui um
PRD em rascunho, um mapa explicando cada pasta, guias curtos, índice, inventário
e `Registros/vinculos.json` vazio. PHP/Laravel é a referência das notas iniciais.
Quando o instalador encontra a aplicação Laravel, a nota de contexto usa o
`composer.json` de destino. Para preencher as notas com o conhecimento local,
use a skill `brain-init` já instalada quando isso fizer parte do pedido.

## Reparo da estrutura existente

Identifique os componentes técnicos faltantes. Use uma instalação temporária
com o commit registrado em `brain/.distribuicao.json` para obter os arquivos a repor. Para
completar a estrutura inicial de `Projeto/`,
o setup usa `./brain/brain.sh preparar` na raiz Git do destino. O comando cria
somente os arquivos iniciais ausentes e atualiza os derivados. Preserve as
notas, vínculos existentes e adaptações locais, então valide a instalação.

## Atualização

Use `brain-update` para avançar a revisão em um projeto existente. A skill
mostra a prévia e indica divergências a mesclar antes de aplicar. As melhorias
da base são mantidas no Git da origem e propagadas junto com as skills.

## Painel local de métricas

O instalador cria `brain/Projeto/Registros/.gitignore` para o relatório
`metricas.html` e os temporários `.metricas-*.tmp`. Em instalações anteriores,
confira com `git check-ignore brain/Projeto/Registros/metricas.html`. Se faltar
a exclusão, some as regras abaixo ao `.gitignore` de `brain/Projeto/Registros/`,
preservando regras locais:

```gitignore
/metricas.html
/.metricas-*.tmp
```

`./brain/brain.sh metricas status` consulta a coleta por usuário e checkout.
Use `./brain/brain.sh metricas` para gerar o painel local ou
`./brain/brain.sh metricas --resumo --json` para consultar sem gravar o HTML.

## Checklist da instalação

- [ ] `brain/Projeto/` sem conhecimento de outro projeto.
- [ ] `versao_nucleo` presente no `MANIFESTO.md`.
- [ ] Mapa da camada de Projeto acessível e registro de vínculos inicial vazio.
- [ ] `AGENTS.md` na raiz Git orienta índice, fluxo, skills e encerramento.
- [ ] Skills e manifesto do cliente revisados, com pendências de mesclagem resolvidas.
- [ ] Painel de métricas e temporários ignorados pelo Git.
- [ ] Nenhuma nota com credencial, dado real ou nome de cliente (REG-SEC-008,
      REG-SEC-011).
- [ ] Hooks do cliente em execução verificados.

## Instruções, skills e hooks

| Local | O que configurar |
| --- | --- |
| `AGENTS.md` na raiz Git | Instruções do repositório. Use a [seção Brain](entrada-agentes.md) como base. Em arquivo existente, mescle os pontos faltantes e preserve as regras do projeto e dos subdiretórios. |
| `brain/skills/` | Fonte das skills do Brain. Consulte o `SKILL.md` correspondente pelo `AGENTS.md`. |
| `.codex/hooks.json` | Eventos `SessionStart`, `UserPromptSubmit` e `Stop` do Codex. Preserve outros hooks e mantenha uma entrada do Brain por evento. |
| `CLAUDE.md` e `.claude/settings.json` | O primeiro importa `@AGENTS.md`. O segundo configura os hooks e permissões do Claude Code. Veja a [referência do Claude Code](clientes/claude-code.md). |

Neste repositório, `.agents/hooks.json` corresponde ao Antigravity. A distribuição
integra Codex, Claude Code e Kiro.

Depois de resolver as pendências, confira os arquivos instalados para o cliente
em uso. Exemplo para Codex, na raiz do projeto:

```sh
node brain/skills/brain-setup/scripts/instalar.cjs --project-root "$PWD" --verificar-integracao codex
```

Use `claude` para o Claude Code e `kiro` para o Kiro. O comando consulta a referência instalada na origem e verifica a estrutura sem
gravar arquivos no projeto. Revise o sentido das instruções de `AGENTS.md` e verifique o disparo
dos hooks em uma sessão do cliente após a aprovação de confiança aplicável.
