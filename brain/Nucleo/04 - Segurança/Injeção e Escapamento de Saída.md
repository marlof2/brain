---
title: "Injeção e Escapamento de Saída"
tipo: nucleo
status: ativo
quando: "Ao montar consulta, filtrar por campo livre, retornar dado de usuário, enviar e-mail com conteúdo dinâmico, ou revisar query com concatenação."
tags:
  - segurança
  - injeção
  - sql
  - escapamento
  - REG-SEC-001
atualizado: 2026-11-29
---

# Injeção e Escapamento de Saída

> **REG-SEC-001 — Todo dado externo é hostil até ser validado e tratado; consulta só com binding.**

Injeção é execução de código ou de SQL no contexto do seu servidor. Quem consegue isso lê o banco, altera dado e, em casos extremos, executa comandos. É a falha clássica do backend — e continua comum exatamente onde o código monta texto: **query, filtro, ordenação, e-mail**.

## As três frentes

| Frente | Como entra | Onde costuma aparecer |
| --- | --- | --- |
| **SQL Injection** | Campo de busca, filtro, ordenação, id na rota | SQL cru com concatenação, `LIKE` montado por concatenação, ordenação por coluna vinda da requisição |
| **XSS via saída** | Campo livre que a API devolve e outro cliente renderiza | Resposta da API com HTML cru, e-mail com conteúdo dinâmico |
| **Command/path injection** | Nome de arquivo, comando de sistema | Chamada de shell do runtime, caminho de arquivo montado de entrada |

## Regra de ouro

**Nunca monte consulta por concatenação de string com valor de fora.** Todo valor de usuário entra por *binding* ou pelo query builder — e só depois de validado.

```text
Errado — valor concatenado:  consulta("... WHERE UPPER(name) LIKE '%" + termo + "%'")
Certo — parâmetro ligado:    consulta("... WHERE UPPER(name) LIKE ?", ["%" + maiusculas(termo) + "%"])
```

O problema independe do dialeto: concatenar valor externo dentro da expressão SQL
transforma entrada controlável pelo usuário em parte da consulta.

## O que fazer

**1. Construtor de consultas com binding.** O construtor de consultas do framework liga os valores sozinho. SQL cru só com valores fixos do código, nunca com valor da requisição.

**2. Validar antes de usar.** O valor só entra na consulta depois de passar por validação de formato (contrato de entrada) e por conversão para o tipo esperado (REG-COD-001).

**3. Escapar conforme o contexto de saída.** O escape correto depende de onde o dado cai: corpo de e-mail, atributo, JSON, SQL. São regras diferentes e não existe escape universal.

**4. E-mail com conteúdo dinâmico é HTML.** Nome de usuário num e-mail em HTML deve ser escapado como HTML pelo mecanismo de template — o remetente não controla o próprio nome.

**5. Nunca confie em dado só porque passou por validação de formato.** E-mail válido não implica conteúdo seguro. E nunca confie em dado só porque veio do próprio banco: XSS armazenada entra exatamente por aí — um campo gravado na origem, servido como HTML no destino.

## Sumidouros perigosos

Qualquer um destes recebendo dado externo é um achado de revisão:

- SQL cru (consulta, seleção ou ordenação) com concatenação
- Instrução SQL executada diretamente com valor da requisição
- Execução de comando do sistema com entrada
- Caminho de arquivo montado a partir de parâmetro (traversal: `../../`)
- Resposta de API que devolve HTML cru de campo livre
- Template que desliga o escape automático para conteúdo de usuário sem sanitização

Os nomes concretos desses sumidouros na stack ficam no adaptador.

## O que nunca fazer

- Sanitizar com substituição de aspas e considerar resolvido. Binding resolve; substituição de caractere não.
- Montar `LIKE` por concatenação "só por causa do banco".
- Retornar a coluna crua na resposta e esperar que o consumidor escape. **Escapar/sanitizar uma vez, no limite, e guardar o valor seguro.**

## Defesa em profundidade

- **Menor privilégio**: o usuário do banco não tem `DROP` nem acesso a tabelas fora do necessário.
- **Validação em camada**: o contrato de entrada valida formato; a persistência nunca recebe valor não validado.
- **Saída enxuta**: a serialização devolve só o que o contrato pede — campo a menos é superfície a menos (REG-SEC-011).

## Como verificar

- Buscar no código os sumidouros da stack e justificar cada ocorrência.
- Carga de teste em todo campo livre: `' OR 1=1 --`, `" OR ""="`, `'; DROP TABLE users; --`, `../etc/passwd`.
- Teste de regressão para toda injeção já corrigida (REG-QUA-001, REG-SEC-012); sem autorização para o teste novo, a lacuna é registrada e a correção não é dada como coberta.

## Ligado a

- [CSP nas Superfícies HTML](CSP%20nas%20Superf%C3%ADcies%20HTML.md)
- [Testes de Segurança no Backend](Testes%20de%20Seguran%C3%A7a%20no%20Backend.md)
- [Área 04 — Segurança](_%C3%81rea%2004%20%E2%80%94%20Seguran%C3%A7a.md)
