---
title: "_Sobre os Adaptadores"
tipo: contrato-de-área
status: ativo
quando: "Ao traduzir uma regra do Núcleo para a stack concreta do projeto, ou ao criar suporte a uma stack nova."
tags:
  - contrato-de-área
  - adaptadores
atualizado: 2026-11-29
---

# Adaptadores

> Contrato desta área. Define o que pertence aqui.

## Por que existem

As áreas 00–04 e 07–08 são agnósticas de framework de propósito: é o que permite levar este brain para um projeto Laravel, Symfony ou outra linguagem sem reescrever nada. Mas regra sem exemplo concreto vira interpretação livre — e a IA volta a improvisar exatamente o que o brain existe para impedir.

O adaptador resolve a tensão: **o Núcleo diz o que vale, o adaptador diz onde isso aparece na stack.**

## Regra de dependência

A ligação é de mão única:

- Adaptador **pode** referenciar o Núcleo.
- Núcleo **nunca** referencia adaptador.

Assim, adicionar uma stack nova não exige tocar em nenhuma nota do Núcleo.

## Um adaptador por stack

Cada pasta cobre uma stack. O adaptador Laravel + PHP acompanha toda instalação, porque Laravel é a stack padrão; um adaptador de outra stack só entra num projeto que a use — regra de uma stack que o projeto não usa custa contexto e induz erro (ver [Protocolo de Cópia para Novo Projeto](../00%20-%20Protocolo/Protocolo%20de%20C%C3%B3pia%20para%20Novo%20Projeto.md)).

## O que uma nota de adaptador contém

- O código da regra do Núcleo que ela traduz
- Onde a regra aparece na stack: API, construção de linguagem, arquivo de configuração
- Exemplo de código idiomático
- Armadilha específica da ferramenta
- Aviso de precedência: as versões instaladas mandam; confirme no manifesto de dependências do projeto antes de aplicar detalhe de API

## Stacks

| Stack | Notas | Estado |
| --- | --- | --- |
| Laravel + PHP | [Arquitetura em Laravel](Laravel%20%2B%20PHP/Arquitetura%20em%20Laravel.md) · [Segurança em Laravel, Sanctum e MySQL](Laravel%20%2B%20PHP/Seguran%C3%A7a%20em%20Laravel%2C%20Sanctum%20e%20MySQL.md) · [Testes em Laravel e PHPUnit](Laravel%20%2B%20PHP/Testes%20em%20Laravel%20e%20PHPUnit.md) | Arquitetura, diagnóstico, segurança e testes adaptados à stack |

## Ligado a

- [Como Usar Este Brain](../00%20-%20Protocolo/Como%20Usar%20Este%20Brain.md)
- [Protocolo de Cópia para Novo Projeto](../00%20-%20Protocolo/Protocolo%20de%20C%C3%B3pia%20para%20Novo%20Projeto.md)
