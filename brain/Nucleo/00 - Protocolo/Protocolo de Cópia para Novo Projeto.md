---
title: "Protocolo de Cópia para Novo Projeto"
tipo: protocolo
status: ativo
quando: "Ao levar este brain para um projeto, novo ou em andamento, ou ao comparar a versão do Núcleo de uma cópia antiga."
tags:
  - protocolo
  - cópia
  - instalação
atualizado: 2026-12-09
---

# Protocolo de Cópia para Novo Projeto

> Este brain vive dentro do repositório. Cada projeto novo recebe uma cópia integral. Esta nota define o que a cópia garante e como tratar o custo desse modelo. A instalação usa `brain-setup` e a atualização usa `brain-update`.

## O que a cópia garante

- **Núcleo e máquina vão inteiros; `Projeto/` nasce vazio.** O destino recebe `Nucleo/`, `_bin/`, `brain.sh`, as skills oficiais em `brain/skills/` e os modelos do Claude Code e do Codex em `brain/integracoes/`, mais uma camada de Projeto mínima com as fontes do próprio destino. O setup usa os modelos para configurar os clientes nos caminhos nativos do projeto.
- **O significado das regras do Núcleo é preservado.** É o ponto inteiro do modelo. Afirmações sobre a configuração do repositório de origem são identificadas como exemplos herdados, sem virar requisitos locais. Se foi preciso mudar uma regra para o projeto novo funcionar, essa regra não era geral (ver *"O que vai para qual camada"* em [Como Usar Este Brain](Como%20Usar%20Este%20Brain.md)).
- **O adaptador Laravel vai junto.** Laravel é a stack padrão da empresa; adaptador de outra stack só entra no projeto que a usa.
- **A versão herdada do Núcleo fica registrada** em `versao_nucleo:` no MANIFESTO do projeto. É o que permite responder depois: *"este projeto está atrasado em relação à base?"*

> Exceção legítima: **conversão de stack** (ex.: brain de frontend levado para um backend, ou de Laravel para outra linguagem). Aí o Núcleo inteiro é reescrito de uma vez e a versão sobe de maior (ex.: 1.0.0 → 2.0.0), para as cópias divergentes ficarem identificáveis. Conversão não é editar "uma notinha" — é tratar o Núcleo como uma nova base.

## O custo deste modelo, e o que fazer com ele

Cópia integral significa que **melhorar uma regra no Núcleo não alcança os projetos que já copiaram**. Com o tempo, as cópias divergem: cada repositório carrega a base do dia em que nasceu.

Isso é consequência aceita, não descuido. O que a torna administrável:

**Versão no Núcleo.** A versão declarada em `versao_nucleo:` no [MANIFESTO](../../MANIFESTO.md) é a única defesa barata. Suba a versão sempre que uma regra do Núcleo mudar de sentido:

| Mudança | Efeito na versão |
| --- | --- |
| Nota nova, sem alterar regra existente | menor (1.1.0) |
| Correção de texto, exemplo, link | correção (1.0.1) |
| Regra muda de conteúdo, ou é removida | maior (2.0.0) |

**O repositório oficial.** O [repositório oficial do Brain](https://gitlab.saude.ba.gov.br/ndia/brain) mantém a base e suas revisões. O instalador registra o commit de origem, além da versão do Núcleo no manifesto.

**Propagação oportunista, não em lote.** Quando abrir um projeto antigo, compare a versão do Núcleo dele com a de referência. Se estiver atrás e houver escopo autorizado, use `brain-update` para conferir a revisão, preservar as adaptações locais e atualizar aquele projeto. A camada `Projeto/` permanece no destino.

## O que nunca fazer na cópia

- **Editar `Nucleo/` para acomodar o projeto.** É a decisão que quebra o modelo: a partir daí não há mais base comum, só dez brains diferentes.
- **Levar `Projeto/` junto.** Especificação de recurso de outro produto no brain novo é pior que brain vazio — a IA vai tratá-la como verdade.
- **Copiar segredo.** Nenhuma nota pode conter credencial, dado real ou identificador de cliente (REG-SEC-008, REG-SEC-011). O brain é copiado e versionado: um segredo numa nota se espalha a cada cópia (ver [Segredos e Configuração](../04%20-%20Seguran%C3%A7a/Segredos%20e%20Configura%C3%A7%C3%A3o.md)).

A instalação e o seu checklist ficam na skill `brain-setup`.

## Ligado a

- [Como Usar Este Brain](Como%20Usar%20Este%20Brain.md)
- [MANIFESTO](../../MANIFESTO.md)
