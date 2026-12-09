---
title: "Nomenclatura de Domínio"
tipo: guia
status: ativo
quando: "Ao nomear variável, método, classe, rota, tabela ou ability. Também ao revisar código com nomes em português."
tags:
  - nomenclatura
  - convenção
  - ingles
  - REG-COD-002
atualizado: 2026-11-29
---

# Nomenclatura de Domínio

> **REG-COD-002 — Identificadores de domínio em inglês.**

## A regra

**Identificadores de código são em inglês.** Classes, métodos, variáveis, propriedades, constantes, rotas, tabelas, colunas, abilities.

**O idioma do produto fica para o que o usuário lê** (em produto brasileiro, português): mensagens de erro, respostas da API, e-mails, textos de validação.

```text
interface AuthenticatedUser
enum RequestState { Idle = 'idle', Success = 'success', Error = 'error' }
calculateTotalAmount(): number
canEdit(): boolean
```

## Por quê

Não é preferência estética. Todo o vocabulário em que você programa já é inglês: as palavras da linguagem, a biblioteca padrão, o framework, os nomes das dependências, a documentação. Misturar idiomas produz identificadores híbridos — `listaDeUsers`, `getFornecedores` — que ninguém consegue prever ao digitar.

Efeito prático: com uma convenção única, o nome de qualquer coisa é **deduzível**. Sem ela, cada identificador precisa ser procurado.

## Convenções

| Elemento | Convenção | Exemplo |
| --- | --- | --- |
| Classe, enum, interface | PascalCase | `UserController` |
| Método, função | camelCase | `fetchRequests()` |
| Variável | camelCase | `canEdit` |
| Constante | UPPER_SNAKE_CASE | `TIMEOUT_MS` |
| Booleano | pergunta | `isActive`, `canEdit`, `hasError` |
| Rota de API | kebab-case | `/users/{id}/edit` |
| Ability | Convenção do projeto em `recurso.acao` | `users.index`, `users.create` |
| Tabela, coluna | snake_case | `profile_abilities`, `created_at` |

Em projetos que adotam abilities, as rotas exigem slugs como `users.index` e
`users.create`. Confira o slug real do módulo e
preserve contratos existentes; a regra de idioma não autoriza renomear permissões
mecanicamente.

Booleano formulado como pergunta não é detalhe: `isActive` diz o que é, `active` não distingue estado de ação.

## O que não se traduz

Termos técnicos consagrados: `fetch`, `QueryBuilder`, `Middleware`, nomes de ORM e de framework, verbos HTTP, JSON, nomes de bibliotecas, e campos de APIs externas — que chegam com o nome que a API deu, e renomeá-los apaga a rastreabilidade com a documentação.

## A exceção que importa

**Sigla de domínio sem tradução consolidada permanece como é.** Termos de domínios
regulados — saúde, jurídico, fiscal — podem não ter equivalente útil em inglês;
traduzi-los pode romper o vocabulário do cliente e da documentação oficial.

Nesses casos o termo original vence a regra: é o nome real da coisa. Registre a lista dessas exceções na camada de projeto, para que sejam decisão e não improviso caso a caso.

## Ligado a

- [Camadas e Fronteiras](Camadas%20e%20Fronteiras.md)
- [Tipagem Estrita e Contratos](Tipagem%20Estrita%20e%20Contratos.md)
- [Estratégia de Testes](../03%20-%20Qualidade/Estrat%C3%A9gia%20de%20Testes.md)
