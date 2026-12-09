---
name: brain-update
description: Atualiza uma instalação existente do Brain a partir do Git oficial, com prévia e detecção de conflitos locais. Use para avançar a versão do Núcleo, da máquina e das skills. Para instalar ou reparar, use brain-setup.
---

# Atualizar o Brain

Confira a raiz Git, o diff local e `brain/.distribuicao.json`. Ele guarda
a origem, a referência acompanhada, o commit instalado e os clientes escolhidos.

Na raiz do projeto, gere a prévia:

```sh
node brain/skills/brain-setup/scripts/instalar.cjs --project-root "$PWD" --atualizar
```

Para escolher outra referência ou mudar a origem, use `--source REPOSITORIO` e/ou
`--ref REF`. Para migrar uma instalação que ainda aponta para o GitHub,
use `--source git@gitlab.saude.ba.gov.br:ndia/brain.git --ref HEAD` na
prévia e na aplicação. Uma instalação anterior ao registro
de distribuição requer `--base-ref COMMIT` da versão que ela recebeu e
`--base-source REPOSITORIO` quando aquele commit estiver em outra origem.
Localize essa referência pelo histórico. Em instalações sem esta skill ou
sem o instalador novo, execute o script a partir de um checkout da fonte
oficial, apontando `--project-root` para o projeto existente. Faça isso
também ao migrar uma instalação cujas skills oficiais estejam em
`.agents/skills/`. A prévia lista a mudança de caminho dessas skills e dos
atalhos oficiais do Claude Code. Preserve as skills próprias do projeto.

Revise os caminhos e a revisão exibidos. Se houver conflito, compare o
arquivo local, a base anterior e a revisão desejada. Combine as alterações
explicitamente e preserve as adaptações úteis. A prévia interrompe quando
o arquivo difere tanto da base anterior quanto da nova. Para uma adaptação
que precisa continuar no mesmo arquivo, aplique a atualização a partir da
versão base com a adaptação guardada no Git e reaplique-a depois de revisar o
diff. Para integrações, mescle entradas e manifests conforme as referências
do [brain-setup](../brain-setup/references/instalacao.md#instruções-skills-e-hooks).

Com a atualização autorizada, repita o comando com `--aplicar`. A atualização
propaga as integrações já selecionadas. Use `brain-setup --client NOME` para
adicionar outro cliente. Se precisar
fixar a revisão conferida, use o commit exibido em `--ref`. O comando preserva
`brain/Projeto/`, as instruções, os manifests locais e as preferências em `brain/.obsidian/`. Os modelos atualizados
ficam em `brain/integracoes/`. Quando o diagnóstico apontar diferenças em
manifestos locais, examine os modelos e mescle os pontos faltantes. O script altera apenas
a versão no manifesto do Brain. Registre a atualização junto com seus
arquivos `brain/.distribuicao.json` e o diff correspondente, para poder
revertê-la com o Git.

Siga `brain-registrar` se o diff afetar notas ou fontes monitoradas. Confira
a integração do cliente, execute `./brain/brain.sh harness` e
`./brain/brain.sh finalizar`. Informe a revisão aplicada, as mesclagens
pendentes e o resultado das verificações.
