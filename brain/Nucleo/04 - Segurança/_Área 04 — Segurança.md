---
title: "_Área 04 — Segurança"
tipo: contrato-de-área
status: ativo
quando: "Ao decidir o que documentar sobre segurança, criar nota de segurança nova, ou revisar uma fronteira de segurança ou localizar a regra aplicável a dados, identidade e integrações."
tags:
  - contrato-de-área
  - segurança
  - owasp
atualizado: 2026-12-07
---

# Área 04 — Segurança

> Contrato desta área. Define o que pertence aqui.

## Assunto

Como o backend protege dado, identidade e integridade. A premissa central: **o servidor é o último limite de segurança** e trata dados enviados pelo cliente como externos, sujeitos a alteração e repetição. As proteções devem ser aplicadas no servidor.

As regras desta área são agnósticas de framework. A tradução para a stack concreta fica no adaptador da stack (ver [Sobre os Adaptadores](../Adaptadores/_Sobre%20os%20Adaptadores.md)); o Núcleo não aponta para um adaptador específico.

## Pertence aqui

- Injeção e escapamento de saída (SQL, XSS, command injection)
- Autenticação: credencial, hash, token, expiração, revogação
- Autorização: abilities, RBAC, IDOR, menor privilégio
- Armazenamento: banco, cache, log, arquivo, backup — o que vai onde
- Requisições: CORS, CSRF, validação de entrada, contrato de resposta
- Cadeia de suprimentos: dependências, lockfile, auditoria
- Segredos e configuração: `.env`, imagem Docker, log de boot
- Cabeçalhos de segurança HTTP e CSP
- Clickjacking, iframes e origem cruzada
- Dados pessoais e LGPD
- Testes de segurança: regressão de risco conhecido
- Checklist de revisão de segurança

## Não pertence aqui

- Sintaxe ou API de framework → `Adaptadores/`
- Decisão de autenticação específica deste projeto → `Projeto/Decisões/` (ADR)
- Regra de permissão específica de um recurso → `Projeto/Especificações/`
- Estratégia de testes genérica → `03 - Qualidade`

## Responsabilidades

| Responsabilidade | Quem garante | Papel do backend |
| --- | --- | --- |
| Autorização | **Backend** | Cada rota protegida verifica a ability exigida; nada é autorizado por dado do cliente |
| Validação de entrada | **Backend** | Contrato de entrada em todo limite; o que não está no contrato não existe |
| Integridade do dado | **Backend** | Transações, constraints de banco, contratos de saída |
| Proteção do dado em trânsito | Infraestrutura | HTTPS, TLS, nunca degradar |
| Superfície de execução no servidor | **Backend** | Injeção, auth, autorização, dependências, segredos e banco |

## Modelo de ameaça mínimo

Antes de qualquer implementação que toque dado sensível, responda quatro perguntas:

1. **De onde vem esse dado?** Request, rota, cookie, cabeçalho, fila, integração externa. Todo dado de origem externa é hostil até ser validado.
2. **Onde ele vai parar?** Banco, resposta, log, e-mail, cache, fila. Cada destino tem uma regra própria.
3. **Quem mais consegue ver?** Outro usuário do sistema, quem lê o log, quem lê a resposta, quem lê o backup, quem lê o repositório.
4. **O que acontece se vazar?** Se a resposta for "nada", relaxe as regras. Se for "conta comprometida" ou "dado pessoal exposto", trate como crítico.

## Catálogo REG-SEC

Todos os códigos desta área estão no [Catálogo de Regras](../00%20-%20Protocolo/Cat%C3%A1logo%20de%20Regras.md), fonte única do enunciado; cada nota dona explica a regra. Ao aplicar, **cite o código**.

## Correspondência com o OWASP Top 10 (API)

Referência para relacionar categorias do OWASP Top 10 de 2021 às regras do Brain.

| OWASP Top 10 (2021) | Onde aparece no backend | Regra |
| --- | --- | --- |
| A01 — Broken Access Control | Rota protegida por middleware esquecido; ability não verificada; id de outro usuário | REG-SEC-004 |
| A02 — Cryptographic Failures | Senha em texto puro; token eterno; dado pessoal em log | REG-SEC-003, REG-SEC-005 |
| A03 — Injection | SQL concatenado, payload não validado, XSS via saída de API | REG-SEC-001 |
| A05 — Security Misconfiguration | Ausência de cabeçalhos; CORS aberto; credencial em README | REG-SEC-009, REG-SEC-008 |
| A06 — Vulnerable and Outdated Components | Dependência transitiva vulnerável no lockfile | REG-SEC-007 |
| A07 — Identification and Authentication Failures | Token que não expira; logout que não revoga | REG-SEC-003 |
| A08 — Software and Data Integrity Failures | Pacote comprometido; script de instalação hostil | REG-SEC-007 |

## Precedência

1. **Restrição legal ou contratual** (LGPD, cliente, auditoria) vence tudo.
2. **Configuração real do repositório** (versões instaladas, fluxo de auth existente, banco) vence a regra do brain — divergência deve ser exposta, nunca resolvida por suposição.
3. **Este brain** governa o resto.

Segurança é requisito, não etapa final (REG-QUA-002): entra no desenho, não na revisão.

## Notas desta área

- [Injeção e Escapamento de Saída](Inje%C3%A7%C3%A3o%20e%20Escapamento%20de%20Sa%C3%ADda.md) — REG-SEC-001
- [CSP nas Superfícies HTML](CSP%20nas%20Superf%C3%ADcies%20HTML.md) — REG-SEC-002
- [Autenticação e Sessão no Backend](Autentica%C3%A7%C3%A3o%20e%20Sess%C3%A3o%20no%20Backend.md) — REG-SEC-003
- [Autorização no Backend](Autoriza%C3%A7%C3%A3o%20no%20Backend.md) — REG-SEC-004
- [Armazenamento no Backend](Armazenamento%20no%20Backend.md) — REG-SEC-005
- [Requisições, CORS e CSRF](Requisi%C3%A7%C3%B5es%2C%20CORS%20e%20CSRF.md) — REG-SEC-006
- [Cadeia de Suprimentos e Dependências](Cadeia%20de%20Suprimentos%20e%20Depend%C3%AAncias.md) — REG-SEC-007
- [Segredos e Configuração](Segredos%20e%20Configura%C3%A7%C3%A3o.md) — REG-SEC-008
- [Cabeçalhos de Segurança HTTP](Cabe%C3%A7alhos%20de%20Seguran%C3%A7a%20HTTP.md) — REG-SEC-009
- [Validação de Origem e Callbacks](Valida%C3%A7%C3%A3o%20de%20Origem%20e%20Callbacks.md) — REG-SEC-010
- [Dados Pessoais e LGPD no Backend](Dados%20Pessoais%20e%20LGPD%20no%20Backend.md) — REG-SEC-011
- [Testes de Segurança no Backend](Testes%20de%20Seguran%C3%A7a%20no%20Backend.md) — REG-SEC-012
- [Checklist de Revisão de Segurança](Checklist%20de%20Revis%C3%A3o%20de%20Seguran%C3%A7a.md) — formato acionável

Volta para [MANIFESTO](../../MANIFESTO.md) · regras em [Catálogo de Regras](../00%20-%20Protocolo/Cat%C3%A1logo%20de%20Regras.md).
