---
title: "Template — Especificação de Endpoint"
tipo: template
status: ativo
quando: "Ao criar a especificação de um recurso/endpoint novo em Projeto/Especificações/. Duplicar e preencher."
tags:
  - template
  - especificação
  - endpoint
atualizado: 2026-11-29
arquivos:
---

# Endpoint — {{Nome}}

> Fonte de verdade das regras e do comportamento deste recurso. As demais notas trazem só o resumo e apontam para cá — ao mudar uma regra, mude apenas aqui.

- **Arquivos:** declare em `arquivos:` no frontmatter os caminhos que o recurso usa (controller, service, repository quando existir, request, resource, rota), relativos à raiz do repositório; sem isso a nota fica fora da cobertura
- **Rotas:** `GET /api/...` · `POST /api/...` · `PUT /api/...` · `DELETE /api/...`
- **Middleware:** autenticação e middleware de permissão exigidos pela rota (ex.: `auth:<guard>`, `ability:<slug>`) — ou nenhum (público)
- **Autenticação:** [mecanismo real do projeto ou público; não presumir cookie/bearer]
- **Permissões:** abilities exigidas por rota, no middleware de permissão

## Objetivo

Uma frase: o que o cliente da API consegue fazer aqui.

## Campos e validação

| Campo | Tipo | Obrigatório | Validação (contrato de entrada) |
| --- | --- | --- | --- |
| | | | |

Regras de validação que dependem de estado existente (existência, unicidade ignorando o próprio registro).

## Respostas

| Status | Quando | Corpo |
| --- | --- | --- |
| `200` / `201` | Sucesso | Recurso serializado, coleção ou `{ message }` |
| `401` | Não autenticado ou sessão inválida | Formato de erro vigente |
| `403` | Sem a ability exigida | Formato de erro vigente |
| `404` | Recurso inexistente | Formato de erro vigente |
| `422` | Validação falhou | [formato real de erro de validação] |
| `500` | Erro não tratado | Formato de erro vigente (sem detalhe interno) |

## Regras de negócio

Uma regra por item, com a condição exata. Regra compartilhada pertence à especificação do domínio; os endpoints apontam com link.

## Permissões

A ability exigida por rota e o que acontece sem ela (403). Comportamento do perfil de menor privilégio.

## Casos-limite

O que acontece no limite: duplicidade, valor no extremo, dependência ausente, concorrência, soft delete/restore, sessão expirada durante o fluxo.

## Segurança e privacidade

Campo com dado pessoal (CPF, e-mail), o que não pode ir para log nem para a resposta, auditoria. Ver [Checklist de Revisão de Segurança](../04%20-%20Seguran%C3%A7a/Checklist%20de%20Revis%C3%A3o%20de%20Seguran%C3%A7a.md).

## Cenários de teste

Um por comportamento observável, incluindo os caminhos negados (não autenticado, sem ability, recurso de outro usuário).

## Ligado a

- [Template — ADR](ADR.md)
