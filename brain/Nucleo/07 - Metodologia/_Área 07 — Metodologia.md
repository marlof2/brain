---
title: "_Área 07 — Metodologia"
tipo: contrato-de-área
status: ativo
quando: "Ao iniciar qualquer solicitação não trivial: como pesquisar, planejar, especificar e registrar decisão antes de implementar."
tags:
  - contrato-de-área
  - metodologia
  - sdd
atualizado: 2026-11-29
---

# Área 07 — Metodologia

> Contrato desta área. Define o que pertence aqui.

## Assunto

Como o trabalho é conduzido do pedido até a entrega. O centro é **Spec-Driven Development**: a especificação é a fonte de verdade, escrita antes do código, e é ela que a IA lê para implementar — não a memória da conversa. A profundidade de cada etapa vem da classificação por risco, e as verificações determinísticas vêm do harness.

## Pertence aqui

- Spec-Driven Development: o que é uma especificação boa, o que ela contém, quando é escrita
- Ciclo de trabalho: entender, planejar, implementar, verificar
- Quando uma decisão vira ADR e como se escreve um
- Como a especificação e o teste se mantêm sincronizados
- Classificação por risco, etapas exigidas e pontos de aprovação
- Harness: verificadores determinísticos e limites de tentativa

## Não pertence aqui

- O que testar → `03 - Qualidade`
- Como economizar contexto ao trabalhar com IA → `08 - Trabalho com IA`
- Especificação de um recurso/endpoint real → `Projeto/Especificações/`
- Como o brain deste projeto é alimentado durante o trabalho → `Projeto/` (autoalimentação)

## Ainda a escrever

- Quando Registrar um ADR

O ciclo de trabalho é [RPI — Research-Plan-Implement](RPI%20%E2%80%94%20Research-Plan-Implement.md); a sincronia entre especificação, código e teste está em [Spec-Driven Development](Spec-Driven%20Development.md).

## Notas desta área

- [RPI — Research-Plan-Implement](RPI%20%E2%80%94%20Research-Plan-Implement.md)
- [Spec-Driven Development](Spec-Driven%20Development.md)
- [Workflows por Risco](Workflows%20por%20Risco.md)
- [Harness Engineering](Harness%20Engineering.md)

Volta para [MANIFESTO](../../MANIFESTO.md) · regras em [Catálogo de Regras](../00%20-%20Protocolo/Cat%C3%A1logo%20de%20Regras.md).
