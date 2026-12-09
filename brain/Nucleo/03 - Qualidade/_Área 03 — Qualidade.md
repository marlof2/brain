---
title: "_Área 03 — Qualidade"
tipo: contrato-de-área
status: ativo
quando: "Ao decidir o que testar e em que nível, revisar código, ou definir o que precisa estar pronto antes de considerar um trabalho terminado."
tags:
  - contrato-de-área
  - qualidade
  - testes
atualizado: 2026-11-29
---

# Área 03 — Qualidade

> Contrato desta área. Define o que pertence aqui.

## Assunto

Como se sabe que o trabalho está correto. Testes proporcionais ao risco (REG-QUA-001), revisão com critério, e desempenho medido antes de otimizado (REG-QUA-003).

## Pertence aqui

- Estratégia de teste: o que cobrir em cada nível e por quê
- Contrato entre teste e API (rota, payload, status code)
- Checklist de code review
- Desempenho: o que medir (N+1, consultas, latência), com qual ferramenta, antes de mudar código
- Observabilidade: log com contexto e sem dado pessoal

## Não pertence aqui

- Teste de risco de segurança → `04 - Segurança` (REG-SEC-012)
- Configuração concreta do runner de teste → `Adaptadores/`
- Cobertura acordada neste projeto → `Projeto/Decisões/`

Desempenho, medição e observabilidade estão cobertos dentro de [Qualidade Backend](Qualidade%20Backend.md); ganham nota própria só se crescerem. "Definição de Pronto" mora em [_Área 01 — Princípios](../01%20-%20Princ%C3%ADpios/_%C3%81rea%2001%20%E2%80%94%20Princ%C3%ADpios.md).

## Notas desta área

- [Estratégia de Testes](Estrat%C3%A9gia%20de%20Testes.md)
- [Qualidade Backend](Qualidade%20Backend.md)
- [Checklist de Code Review](Checklist%20de%20Code%20Review.md)

Volta para [MANIFESTO](../../MANIFESTO.md) · regras em [Catálogo de Regras](../00%20-%20Protocolo/Cat%C3%A1logo%20de%20Regras.md).
