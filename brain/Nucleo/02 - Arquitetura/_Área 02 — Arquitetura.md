---
title: "_Área 02 — Arquitetura"
tipo: contrato-de-área
status: ativo
quando: "Ao decidir onde um código deve morar, criar módulo novo, definir fronteira entre camadas, ou revisar acoplamento."
tags:
  - contrato-de-área
  - arquitetura
atualizado: 2026-11-29
---

# Área 02 — Arquitetura

> Contrato desta área. Define o que pertence aqui.

## Assunto

Como o código se organiza e onde ficam as fronteiras. Agnóstico de framework: a separação entre transporte, aplicação, domínio e infraestrutura vale em Laravel, Symfony ou qualquer outro (REG-ARQ-001).

## Pertence aqui

- Separação em camadas e a responsabilidade de cada uma
- Organização por domínio versus organização por tipo de arquivo
- Regras de dependência entre camadas — quem pode chamar quem
- Contratos entre módulos e o que caracteriza uma fronteira bem desenhada
- Modelagem de erro e de resposta (status code, formato de erro)

## Não pertence aqui

- Sintaxe ou API de framework → `Adaptadores/`
- Validação de entrada como defesa → `04 - Segurança`
- Estrutura de pastas concreta de um projeto → `Projeto/`

Organização por camadas está coberta em [Camadas e Fronteiras](Camadas%20e%20Fronteiras.md); contratos entre módulos, em [Tipagem Estrita e Contratos](Tipagem%20Estrita%20e%20Contratos.md).

## Notas desta área

- [Camadas e Fronteiras](Camadas%20e%20Fronteiras.md)
- [Nomenclatura de Domínio](Nomenclatura%20de%20Dom%C3%ADnio.md)
- [Tipagem Estrita e Contratos](Tipagem%20Estrita%20e%20Contratos.md)
- [Estado, Erro e Transações](Estado%2C%20Erro%20e%20Transa%C3%A7%C3%B5es.md)

Volta para [MANIFESTO](../../MANIFESTO.md) · regras em [Catálogo de Regras](../00%20-%20Protocolo/Cat%C3%A1logo%20de%20Regras.md).
