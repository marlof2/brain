---
name: brain-registrar
description: Resolve pendências documentais do Brain com revisão semântica antes de registrar hashes e finalizar. Use quando conferir, finalizar ou o hook Stop apontarem notas ou fontes alteradas, ou antes de encerrar uma entrega.
---

# Registrar notas do Brain

**Finalidade:** manter notas e fontes coerentes. O hash registrado atesta que a
nota foi revisada contra as fontes atuais; não é aprovação nem teste.

**Entradas:** o diagnóstico de `./brain/brain.sh conferir` e a autorização de
escrita da tarefa. Em sessão de leitura, apenas relate as pendências. Preserve
alterações alheias e registre somente notas e fontes revisadas no escopo.

**Procedimento**

1. Execute `./brain/brain.sh conferir` e agrupe as pendências por nota. Inclua
   as notas novas com `arquivos:`, mesmo quando ainda não aparecerem no diagnóstico.
2. Para cada nota, confira as mudanças staged, unstaged e já commitadas no
   escopo da entrega, além dos arquivos novos. Em fonte com `caminho#padrão`,
   confira também os grupos e permissões que envolvem o trecho. Leia a prosa
   que descreve essas fontes.
3. Se a nota ficou incorreta ou incompleta, atualize a prosa, `atualizado:` e
   `arquivos:`. Se continua correta, não a edite só para gerar mudança.
4. Fonte removida: remapeie ou retire de `arquivos:` e corrija links. Registro
   histórico mantém o fato e marca a remoção, sem reescrever o passado.
5. Execute `./brain/brain.sh registrar 'caminho da nota.md'` com uma ou mais
   notas revisadas, passando cada caminho com espaços entre aspas.
6. Execute `./brain/brain.sh finalizar`. Quando a infraestrutura do Brain mudou,
   execute também `./brain/brain.sh harness`.

**Saída:** notas revisadas e o motivo de cada uma (alterada ou conferida sem
mudança), resultado do `finalizar` e pendências que ficaram.

**Limitações:** não registre para esconder divergência, não recalcule hashes em
lote sem leitura e não edite derivados gerados (`INDICE.md`,
`_Inventário do Projeto.md`, `Registros/Pendencias.md` e `Registros/vinculos.json`).
Regras, procedimento de hashes e escopo monitorado ficam em **Autoalimentação**,
localizada pelo índice.

**Verificação:** `finalizar` termina com zero pendências, ou as restantes
aparecem no relatório com o motivo.
