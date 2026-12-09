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

Para escolher outra revisão da base oficial, use `--ref REF`. Ao atualizar
uma instalação, preserve também as skills próprias do projeto.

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
adicionar outro cliente. Para aplicar a revisão conferida, repita o
comando com o commit exibido em `--ref`. A atualização preserva
`brain/Projeto/`, as instruções, os manifestos locais e as preferências
em `brain/.obsidian/`. Se o diagnóstico indicar diferenças em manifestos
locais, examine os modelos em `brain/integracoes/` e mescle os pontos
faltantes. O script altera apenas a versão no manifesto do Brain. Registre a atualização junto com seus
arquivos `brain/.distribuicao.json` e o diff correspondente, para poder
revertê-la com o Git.

Siga `brain-registrar` se o diff afetar notas ou fontes monitoradas. Confira
a integração do cliente, execute `./brain/brain.sh harness` e
`./brain/brain.sh finalizar`. Informe a revisão aplicada, as mesclagens
pendentes e o resultado das verificações.
