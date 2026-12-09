---
title: "Decomposição de Tarefa"
tipo: nucleo
status: ativo
quando: "Ao receber pedido grande ou complexo demais para uma sessão, ou ao perceber que o agente está perdendo foco."
tags:
  - ia
  - decomposição
  - tarefa
  - sessão
atualizado: 2026-11-29
---

# Decomposição de Tarefa

> Tarefa que não cabe em uma sessão precisa ser dividida **antes** de começar, não no meio.

## Por que dividir

O agente de IA trabalha melhor com escopo claro. Tarefa grande sem divisão gera:

- Contexto que ultrapassa a janela útil (ver [Economia de Contexto](Economia%20de%20Contexto.md)).
- Decisões tomadas no início da sessão que são esquecidas no final.
- Implementação parcial que não pode ser verificada isoladamente.
- Retrabalho quando o agente perde o fio.

## Critérios de divisão

Uma boa unidade de trabalho:

1. **Cabe em uma sessão** — o agente consegue completar, testar e verificar sem que o contexto degrade.
2. **Tem critério de pronto claro** — você sabe dizer se ficou pronto ou não.
3. **Produz artefato verificável** — código que compila, teste que passa, nota que valida, diff que se pode revisar.
4. **Não depende de decisão adiada** — se depende de algo que "vamos ver depois", essa dependência é uma tarefa separada que vem antes.

## Como dividir

### Por camada

Para funcionalidade nova que atravessa camadas, depois de a especificação vigente
registrar requisitos e critérios de aceite ([Spec-Driven Development](../07%20-%20Metodologia/Spec-Driven%20Development.md)):

1. Dados: schema, relações e migração.
2. Persistência e regra de negócio.
3. Contrato de entrada e saída (transporte, validação, serialização).
4. Verificações existentes aplicáveis; teste novo conforme a política local (REG-QUA-004).
5. Especificação atualizada com o comportamento entregue e as evidências.

A tradução desses passos para a stack fica no adaptador. Cada passo é verificável isoladamente. O agente não precisa manter o contexto de todos ao mesmo tempo.

### Por recurso

Para trabalho que toca vários endpoints:

- Um endpoint por sessão, começando pelo mais simples.
- O mais simples valida as convenções; os seguintes seguem o padrão.

### Por etapa

Quando a própria pesquisa ou o plano não cabem junto com a implementação, separe as
etapas do ciclo [RPI — Research-Plan-Implement](../07%20-%20Metodologia/RPI%20%E2%80%94%20Research-Plan-Implement.md) em sessões. Quais etapas são
exigidas, e se há ADR, vem do risco ([Workflows por Risco](../07%20-%20Metodologia/Workflows%20por%20Risco.md)). Cada sessão de
implementação termina com a própria verificação, não acumula para o fim.

## O que não dividir

- Correção de uma linha em um arquivo.
- Refatoração contida em um módulo.
- Pergunta factual sobre o código.

Dividir o trivial é cerimônia que custa mais do que o trabalho.

## Como comunicar a divisão

Escreva a lista de tarefas **antes** de começar a primeira. O agente que receber a tarefa 3 precisa saber que existe uma tarefa 2 já feita e uma tarefa 4 que vem depois — isso dá contorno ao escopo.

Se o agente suportar lista de tarefas, use-a. Se não, registre a lista na seção de
execução da especificação, ou em artefato temporário descartado ao concluir, e
referencie (ver [Economia de Contexto](Economia%20de%20Contexto.md), compactação).

## Ligado a

- [Economia de Contexto](Economia%20de%20Contexto.md)
- [RPI — Research-Plan-Implement](../07%20-%20Metodologia/RPI%20%E2%80%94%20Research-Plan-Implement.md)
- [Spec-Driven Development](../07%20-%20Metodologia/Spec-Driven%20Development.md)
- [Workflows por Risco](../07%20-%20Metodologia/Workflows%20por%20Risco.md)
