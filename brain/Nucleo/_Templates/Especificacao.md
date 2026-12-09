---
title: "Template — Especificação contínua"
tipo: template
status: ativo
quando: "Ao criar especificação vigente de uma funcionalidade."
tags:
  - modelo-especificacao
atualizado: 2026-11-29
arquivos:
---

# {{NOME}}

Origem: [pedido ou decisão identificada]
Estado de execução: rascunho | pronta | em-implementacao | em-verificacao | concluida

## Objetivo e escopo

[Atores, resultado, limites. Separar fatos observados de requisitos aprovados.]

## Requisitos vigentes

| ID | Condição e comportamento | Origem |
| --- | --- | --- |
| RF-001 | [Preencher] | [Fonte] |

## Contratos e limites

[Dados, permissões, isolamento, estados, erros e concorrência pertinentes.]

## Relações com Domínio e decisões

- Domínios: [regras compartilhadas usadas, com caminho e IDs; inclua `dominios:` no frontmatter com os caminhos reais quando houver notas relacionadas. Caso contrário, registre que a camada foi avaliada e não se aplica.]
- ADRs: [decisões que condicionam esta especificação, com caminho; ou registrar que a análise não exige ADR.]

## Critérios e evidências

| CA | RF | Resultado observável | Evidência datada / limite |
| --- | --- | --- | --- |
| CA-001 | RF-001 | [Preencher] | Não executado |

Na coluna de evidência, registre passou, falhou, não executado ou não aplicável
(vocabulário de [Harness Engineering](../07%20-%20Metodologia/Harness%20Engineering.md)), com data e limite. Não confundir simulação, inspeção documental, teste automatizado e execução
real; comando de referência não é evidência. Confirme banco isolado antes de suítes.

## Execução e pendências

[Plano proporcional, próxima ação e decisões abertas. Usar registro humano do
projeto para pendências duráveis. Não copiar transcrições ou planos concluídos.
Revisão: revisor, base do diff, achados confirmados e limites; não inventar aprovações.]
