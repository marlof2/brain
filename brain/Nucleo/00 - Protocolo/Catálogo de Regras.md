---
title: "Catálogo de Regras"
tipo: protocolo
status: ativo
quando: "Ao citar um código de regra, ao procurar qual regra governa uma decisão, ou ao criar uma regra nova. Índice único de todos os códigos do brain."
tags:
  - índice
  - regras
  - catálogo
atualizado: 2026-11-29
---

# Catálogo de Regras

> Índice único de todas as regras do brain. **Todo código citado em qualquer nota resolve aqui** — o brain é autossuficiente e não depende de nenhuma base externa.

## Como usar

Ao aplicar uma regra numa resposta ou num code review, **cite o código**. Isso torna a decisão rastreável: quem lê sabe de onde veio a exigência e pode discordar da regra em vez de discutir a opinião de quem a aplicou.

Regra tem um dono: a nota indicada na coluna de referência. É lá que ela é definida, e é lá que se muda.

## Geral — REG-GER

| Código | Regra | Referência |
| --- | --- | --- |
| REG-GER-001 | Entender antes de implementar | [Processo de Solução de Problemas](../01%20-%20Princ%C3%ADpios/Processo%20de%20Solu%C3%A7%C3%A3o%20de%20Problemas.md) |
| REG-GER-002 | Corrigir a causa raiz, não o sintoma | [Processo de Solução de Problemas](../01%20-%20Princ%C3%ADpios/Processo%20de%20Solu%C3%A7%C3%A3o%20de%20Problemas.md) |

## Arquitetura — REG-ARQ

| Código | Regra | Referência |
| --- | --- | --- |
| REG-ARQ-001 | Camadas com fronteiras explícitas: transporte orquestra, aplicação aplica regra, persistência persiste, serialização formata — e nenhuma pula a outra | [Camadas e Fronteiras](../02%20-%20Arquitetura/Camadas%20e%20Fronteiras.md) |
| REG-ARQ-003 | Transação envolve a operação inteira; erro atravessa as camadas com tipo e sem detalhe interno | [Estado, Erro e Transações](../02%20-%20Arquitetura/Estado%2C%20Erro%20e%20Transa%C3%A7%C3%B5es.md) |

## Código — REG-COD

| Código | Regra | Referência |
| --- | --- | --- |
| REG-COD-001 | Tipagem estrita, sem escape no limite de dados | [Tipagem Estrita e Contratos](../02%20-%20Arquitetura/Tipagem%20Estrita%20e%20Contratos.md) |
| REG-COD-002 | Identificadores de domínio em inglês | [Nomenclatura de Domínio](../02%20-%20Arquitetura/Nomenclatura%20de%20Dom%C3%ADnio.md) |

## Qualidade — REG-QUA

| Código | Regra | Referência |
| --- | --- | --- |
| REG-QUA-001 | Testes proporcionais ao risco | [Qualidade Backend](../03%20-%20Qualidade/Qualidade%20Backend.md) |
| REG-QUA-002 | Segurança e privacidade desde o início | [Qualidade Backend](../03%20-%20Qualidade/Qualidade%20Backend.md) |
| REG-QUA-003 | Medir antes de otimizar | [Qualidade Backend](../03%20-%20Qualidade/Qualidade%20Backend.md) |
| REG-QUA-004 | Funcionalidade nova tem verificação no mesmo trabalho; teste novo segue a política local e, sem autorização, a lacuna é registrada | [Estratégia de Testes](../03%20-%20Qualidade/Estrat%C3%A9gia%20de%20Testes.md) |

## Segurança — REG-SEC

| Código | Regra | Referência |
| --- | --- | --- |
| REG-SEC-001 | Todo dado externo é hostil até ser validado e tratado; consulta só com binding | [Injeção e Escapamento de Saída](../04%20-%20Seguran%C3%A7a/Inje%C3%A7%C3%A3o%20e%20Escapamento%20de%20Sa%C3%ADda.md) |
| REG-SEC-002 | CSP restritiva, sem `unsafe-inline` nem `unsafe-eval` | [CSP nas Superfícies HTML](../04%20-%20Seguran%C3%A7a/CSP%20nas%20Superf%C3%ADcies%20HTML.md) |
| REG-SEC-003 | Credencial nunca em log; senha apenas em hash; token expira e é revogável | [Autenticação e Sessão no Backend](../04%20-%20Seguran%C3%A7a/Autentica%C3%A7%C3%A3o%20e%20Sess%C3%A3o%20no%20Backend.md) |
| REG-SEC-004 | O servidor é a autoridade: rota protegida verifica a ability exigida | [Autorização no Backend](../04%20-%20Seguran%C3%A7a/Autoriza%C3%A7%C3%A3o%20no%20Backend.md) |
| REG-SEC-005 | Nada sensível fora do lugar devido: banco, log, cache, arquivo, backup | [Armazenamento no Backend](../04%20-%20Seguran%C3%A7a/Armazenamento%20no%20Backend.md) |
| REG-SEC-006 | Entrada e resposta atravessam contrato explícito; CORS e CSRF configurados e mínimos | [Requisições, CORS e CSRF](../04%20-%20Seguran%C3%A7a/Requisi%C3%A7%C3%B5es%2C%20CORS%20e%20CSRF.md) |
| REG-SEC-007 | Dependência entra por decisão, com lockfile versionado e auditoria | [Cadeia de Suprimentos e Dependências](../04%20-%20Seguran%C3%A7a/Cadeia%20de%20Suprimentos%20e%20Depend%C3%AAncias.md) |
| REG-SEC-008 | Nenhum segredo no repositório, na documentação, na imagem ou no log | [Segredos e Configuração](../04%20-%20Seguran%C3%A7a/Segredos%20e%20Configura%C3%A7%C3%A3o.md) |
| REG-SEC-009 | Cabeçalhos de segurança configurados e verificados | [Cabeçalhos de Segurança HTTP](../04%20-%20Seguran%C3%A7a/Cabe%C3%A7alhos%20de%20Seguran%C3%A7a%20HTTP.md) |
| REG-SEC-010 | Origem externa sempre verificada; callback sem assinatura é payload forjado | [Validação de Origem e Callbacks](../04%20-%20Seguran%C3%A7a/Valida%C3%A7%C3%A3o%20de%20Origem%20e%20Callbacks.md) |
| REG-SEC-011 | Minimização de dado pessoal por padrão | [Dados Pessoais e LGPD no Backend](../04%20-%20Seguran%C3%A7a/Dados%20Pessoais%20e%20LGPD%20no%20Backend.md) |
| REG-SEC-012 | Risco de segurança conhecido tem teste automatizado | [Testes de Segurança no Backend](../04%20-%20Seguran%C3%A7a/Testes%20de%20Seguran%C3%A7a%20no%20Backend.md) |

## Criar uma regra nova

Uma regra entra no catálogo quando passa nos quatro critérios:

1. **É verificável.** Dá para dizer, olhando o código, se foi seguida. "Escrever bom código" não é regra.
2. **Vale em mais de um projeto.** Se só vale aqui, é decisão de projeto — vira ADR, não regra.
3. **Tem dono.** Uma nota a define e explica o porquê.
4. **Tem custo conhecido.** Regra sem contrapartida declarada é slogan; a nota diz o que se perde ao segui-la.

O prefixo indica a área: `GER`, `ARQ`, `COD`, `QUA`, `SEC`. Numeração sequencial e **nunca reaproveitada** — código aposentado fica na tabela marcado como revogado, porque ele já foi citado em ADRs e em histórico de revisão.

## Códigos revogados ou reservados

| Código | Situação |
| --- | --- |
| REG-ARQ-002 | Reservado: não há registro da origem no histórico disponível; não reutilizar |
| REG-WEB-001 | Revogado na conversão 1.0.0 → 2.0.0 (frontend → backend), com a área 06 — Plataforma Web |
| REG-WEB-002 | Revogado na conversão 1.0.0 → 2.0.0 (frontend → backend), com a área 06 — Plataforma Web |

Na mesma conversão, as `REG-SEC-*` foram reescritas para o backend mantendo os códigos.

## Ligado a

- [Como Usar Este Brain](Como%20Usar%20Este%20Brain.md)
- [MANIFESTO](../../MANIFESTO.md)
