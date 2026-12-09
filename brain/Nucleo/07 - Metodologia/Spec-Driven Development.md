---
title: "Spec-Driven Development"
tipo: nucleo
status: ativo
quando: "Ao especificar funcionalidade antes de implementar, decidir o que entra numa especificação, ou resolver divergência entre o que está escrito e o que o código faz."
tags:
  - metodologia
  - sdd
  - especificação
  - spec
atualizado: 2026-11-29
---

# Spec-Driven Development

> A especificação é a fonte de verdade do contrato funcional, escrita antes do código e mantida junto com ele; regras compartilhadas podem ter fonte própria no Domínio. É o que permite implementar sem depender da memória de uma conversa.

## O problema que resolve

Sem especificação escrita, o conhecimento sobre o comportamento vive em três lugares instáveis: na cabeça de quem implementou, no histórico de uma conversa, e no próprio código — que diz **o que** acontece, nunca **por quê** nem **o que deveria** acontecer.

Isso custa caro em qualquer time. Custa mais ainda trabalhando com IA: cada sessão nova começa sem contexto, e reconstruí-lo por conversa é lento, caro em token e **não determinístico** — duas sessões reconstroem versões diferentes da mesma regra.

A especificação transforma esse contexto em artefato: estável, versionado, revisável, e legível por pessoa e por máquina.

## O ciclo

```
especificar → revisar a especificação → implementar → verificar contra a especificação
                     ↑                                              │
                     └──────── mudou a regra? volta aqui ───────────┘
```

O detalhe que faz diferença: **a mudança de comportamento começa na especificação, não no código.** Mudar o código primeiro e a especificação depois faz a segunda virar documentação — que envelhece e deixa de ser consultada.

## Uma regra mora em um lugar

O princípio que sustenta tudo:

> **A especificação do recurso/endpoint é a fonte de verdade daquele contrato.** Regras de negócio compartilhadas pertencem à nota de Domínio quando adotada pelo projeto; especifique sua aplicação e referencie a regra, sem copiar seu enunciado. Produto e design técnico apontam para a fonte vigente.

Regra escrita em dois lugares diverge — é questão de tempo. E quando diverge, ninguém sabe qual delas o código seguiu.

## O que uma especificação boa contém

Toda especificação responde: o objetivo; onde vive no código (`arquivos:` no
frontmatter); requisitos e regras, uma por item e com a condição exata; contratos
de entrada e saída; permissões e o que acontece sem elas; casos-limite; segurança
e privacidade como requisito (REG-QUA-002); e critérios de aceite com evidência ou
lacuna. A estrutura fica nos modelos: [Especificação contínua](../_Templates/Especificacao.md),
o padrão, e [Especificação de Endpoint](../_Templates/Endpoint.md), para recurso HTTP.

## O que separa especificação de documentação

| Especificação | Documentação |
| --- | --- |
| Descreve o comportamento **exigido** | Descreve o que foi construído |
| Escrita **antes** | Escrita depois |
| Divergência com o código é **defeito** | Divergência é normal e tolerada |
| É consultada para implementar | É consultada para entender |

Se a sua especificação só é lida depois que o código existe, ela virou documentação.

## Precisão

Especificação existe para eliminar interpretação. Cada requisito precisa ter **uma** leitura possível.

- "Validar o e-mail" → *que* validação? formato, unicidade, domínio permitido?
- "Retornar erro de validação" → qual status HTTP, qual formato do corpo, quais campos no `details`?
- "Impedir duplicidade" → comparação diferencia maiúsculas? ignora o próprio registro ao editar?

Ambiguidade encontrada na revisão custa uma pergunta. Encontrada na implementação custa retrabalho. Encontrada em produção custa incidente.

## O teste é a especificação executável

Cada comportamento especificado deve ter critério observável e evidência ou lacuna explícita; testes existentes rastreiam critérios. Criação ou mudança de testes segue autorização e política local. Quando os dois andam juntos:

- Especificação sem teste é comportamento não verificado.
- Teste sem especificação é sinal para revisar origem e intenção, não aprovar por inferência.
- Teste que falha aponta para a linha da especificação que foi violada.

É o que fecha o ciclo com [Estratégia de Testes](../03%20-%20Qualidade/Estrat%C3%A9gia%20de%20Testes.md) e com a regra de cobertura (REG-QUA-004).

## Manutenção

A especificação só continua útil enquanto continua verdadeira.

- Mudou a regra? A especificação muda **no mesmo trabalho**, nunca depois.
- Especificação e código divergem? Isso é um defeito — decida qual está certo e corrija o outro; nunca deixe os dois convivendo.
- Especificação que ninguém lê é sinal de que está longa demais, desatualizada, ou de que a regra mora em outro lugar também.

## Ligado a

- [RPI — Research-Plan-Implement](RPI%20%E2%80%94%20Research-Plan-Implement.md)
- [Template — Especificação contínua](../_Templates/Especificacao.md)
- [Template — Especificação de Endpoint](../_Templates/Endpoint.md)
- [Estratégia de Testes](../03%20-%20Qualidade/Estrat%C3%A9gia%20de%20Testes.md)
- [Como Usar Este Brain](../00%20-%20Protocolo/Como%20Usar%20Este%20Brain.md)
