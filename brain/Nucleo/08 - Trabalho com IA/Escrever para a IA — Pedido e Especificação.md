---
title: "Escrever para a IA — Pedido e Especificação"
tipo: nucleo
status: ativo
quando: "Ao formular um pedido para um agente de IA, ao perceber que precisa reexplicar a mesma coisa a cada rodada, ou ao decidir o que colocar no pedido e o que deixar na especificação."
tags:
  - ia
  - pedido
  - especificação
  - contexto
atualizado: 2026-11-29
---

# Escrever para a IA — Pedido e Especificação

> Um bom pedido elimina interpretação e não precisa ser repetido. O que é estável vai para a especificação (que o agente lê uma vez); o que é do momento vai para o pedido. Confundir os dois gera reexplicação e divergência.

> Complementa [Economia de Contexto](Economia%20de%20Contexto.md) pelo lado de quem escreve o pedido: lá, o foco é o que o agente carrega; aqui, é como você formula.

## O que vai no pedido, o que vai na especificação

| Vai no pedido (do momento) | Vai na especificação (estável) |
| --- | --- |
| O que fazer agora, e em qual recurso | A regra de negócio do recurso |
| Restrição desta rodada ("não mexa no front") | O contrato de entrada/saída, validações, permissões |
| Qual arquivo/trecho olhar primeiro | Casos-limite e cenários de teste |
| Como você quer o resultado (diff, lista, arquivo) | O comportamento exigido |

Regra prática: se você se pega **colando de novo** uma regra que já explicou antes, ela deveria estar
numa especificação, e o pedido deveria só **apontar** para ela ([Spec-Driven Development](../07%20-%20Metodologia/Spec-Driven%20Development.md)).

## Um pedido preciso tem

1. **Objetivo em uma frase.** O que muda quando estiver pronto.
2. **Escopo delimitado.** O que está dentro e o que está fora ("só o endpoint de listagem, não o de criação").
3. **Ponto de partida.** Qual nota/arquivo é a fonte de verdade ("conforme `<especificação do recurso>`").
4. **Formato do resultado.** Diff, lista com evidência, arquivo gravado — evita retrabalho de formato.
5. **Restrições e premissas.** O que não tocar; o que assumir quando algo estiver ambíguo.

## Precisão elimina interpretação

Cada requisito precisa ter uma leitura só (mesma exigência da [Spec-Driven Development](../07%20-%20Metodologia/Spec-Driven%20Development.md)):

- "Validar o e-mail" → *qual* validação? formato, unicidade, domínio?
- "Retornar erro" → qual status HTTP, qual formato do corpo?
- "Melhorar isso" → melhorar em qual dimensão? desempenho, legibilidade, segurança?

Ambiguidade que você não resolve, o agente resolve sozinho — e nem sempre como você queria. Resolver
na hora do pedido custa uma frase; resolver depois custa retrabalho.

## Não faça

- **Reexplicar a cada mensagem** o que já está escrito num arquivo — aponte para o arquivo.
- **Colar conteúdo de nota** em vez de referenciar; a cópia diverge do original com o tempo.
- **Pedir várias coisas não relacionadas** no mesmo pedido — degrada a sessão (um assunto por sessão,
  ver [Economia de Contexto](Economia%20de%20Contexto.md)).
- **Deixar o formato do resultado implícito** — se você quer um diff, peça um diff.

## Sinais de pedido mal formulado

- O agente pergunta de volta algo que você poderia ter dito no início.
- O resultado está tecnicamente certo mas não é o que você queria (escopo ou formato).
- Você reescreve a mesma instrução em rodadas seguidas.

Quando isso acontecer, o conserto não é insistir — é **reescrever o pedido** com objetivo, escopo,
ponto de partida e formato, ou mover a parte estável para uma especificação.

## Ligado a

- [Economia de Contexto](Economia%20de%20Contexto.md)
- [Decomposição de Tarefa](Decomposi%C3%A7%C3%A3o%20de%20Tarefa.md)
- [Delegação e Subagentes](Delega%C3%A7%C3%A3o%20e%20Subagentes.md)
- [Spec-Driven Development](../07%20-%20Metodologia/Spec-Driven%20Development.md)
