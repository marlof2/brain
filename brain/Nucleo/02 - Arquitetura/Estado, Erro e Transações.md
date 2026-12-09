---
title: "Estado, Erro e Transações"
tipo: nucleo
status: ativo
quando: "Ao implementar fluxo que altera mais de uma tabela, ao tratar exceção entre camadas, ou ao decidir o que a API responde em caso de falha."
tags:
  - arquitetura
  - transações
  - erros
  - exceções
  - REG-ARQ-003
atualizado: 2026-11-29
---

# Estado, Erro e Transações

> **REG-ARQ-003 — Transação envolve a operação inteira; erro atravessa as camadas com tipo e sem detalhe interno.**

## Transações

### A regra

Operação que altera mais de um registro **ou** que depende de leitura + escrita consistente roda dentro de transação. Sem transação, falha no meio gera estado inconsistente — e o estado inconsistente é o bug mais caro de diagnosticar e o mais difícil de corrigir em produção.

### Onde abrir

A transação pertence à **camada que orquestra** — tipicamente o service. A persistência grava; o service sabe quais persistências formam uma unidade. O Controller não abre transação.

```text
service.criar(dados):
  em transação:
    usuario = persistencia.criar(dados)
    // outros efeitos de banco da mesma unidade
  depois do commit: e-mail, job, chamada externa
  retornar usuario
```

A API concreta de transação fica no adaptador da stack.

### Banco, transações e DDL

O comportamento de DDL e rollback depende do driver. Não trate mudança de schema
como parte reversível da mesma transação de negócio sem confirmar a documentação
e testar o banco usado pela aplicação. Separe DDL de DML e valide `up`/`down` em
ambiente isolado. IDs podem ter lacunas após rollback; nunca dependa de sequência
contínua. Locks pessimistas precisam do menor escopo possível para não bloquear a fila.

### O que não entra na transação

- **Efeito colateral externo.** Envio de e-mail, chamada HTTP, dispatch de job. Se a transação fizer rollback, o e-mail já saiu. Efeito externo roda **depois** do commit, não dentro dele. Use o gancho pós-commit do framework ou despache o job após a transação.
- **Log.** Log dentro de transação é aceitável (log não é reversível), mas log de dado que pode não existir é confuso.

## Erros e exceções

### Categorias de exceção

Esta tabela é a fonte única dos status por caminho; as demais notas apontam para cá.
Use tipos e status coerentes com o contrato vigente do módulo:

| Exceção | Quando | Status HTTP |
| --- | --- | --- |
| Exceção de autenticação | Credencial inválida | 401 |
| Exceção de autorização | Identidade sem permissão | 403 |
| Recurso não encontrado | Entidade ausente ou não visível | 404 |
| Exceção de validação | Contrato de entrada falhou | 422 |
| Exceção genérica | Erro inesperado | 500 |

### A regra de travessia

Exceção nasce na camada que detecta o problema e **sobe** até o tratador central de erros sem ser engolida. Cada camada pode:

1. **Deixar subir** — a maioria dos casos.
2. **Enriquecer** — adicionar contexto ("`Falha ao criar usuário: {motivo}`").
3. **Traduzir** — converter exceção de infraestrutura em exceção de domínio (ex.: exceção do banco em mensagem amigável).

Nenhuma camada **engole** exceção silenciosamente (`catch {}` vazio). Engolir é esconder — e esconder é aceitar que o sistema está em estado desconhecido.

### Resposta de erro

Confira o contrato canônico do módulo e o tratamento real antes de definir campos
ou status. Um formato comum separa mensagem legível e detalhes de validação:

```json
{
  "error": "Mensagem legível para o cliente.",
  "details": { "campo": ["regra violada"] }
}
```

**Nunca na resposta:** stack trace, caminho de arquivo, SQL, nome de classe interna. Isso vai para o log com identificador de correlação — quem investiga o erro busca pelo ID, não pelo corpo da resposta.

### Idempotência e retry

Operação que pode ser chamada mais de uma vez (retry do cliente, reprocessamento de fila) precisa de guarda de idempotência:

- **Escrita com chave natural** — buscar ou criar pela chave natural, em vez de só criar, quando duplicação é possível.
- **Token de idempotência** — cabeçalho ou campo que identifica a operação; segunda chamada devolve o resultado da primeira sem reexecutar.
- **Job único** — fila que deduplica pela identidade do job, quando o framework oferece.

Sem guarda, retry cria duplicação; com guarda, retry é seguro.

## Como verificar

- Fluxo que altera duas tabelas: simular falha na segunda e confirmar rollback da primeira.
- Exceção em cada camada: confirmar que a resposta é JSON sem detalhe interno e com status correto.
- Envio de e-mail: confirmar que só sai após commit — rollback não gera e-mail.
- `catch {}` vazio: buscar no repositório e justificar ou remover cada ocorrência.

## Ligado a

- [Camadas e Fronteiras](Camadas%20e%20Fronteiras.md) (REG-ARQ-001)
- [Qualidade Backend](../03%20-%20Qualidade/Qualidade%20Backend.md) (REG-QUA-001)
- [Checklist de Revisão de Segurança](../04%20-%20Seguran%C3%A7a/Checklist%20de%20Revis%C3%A3o%20de%20Seguran%C3%A7a.md)
