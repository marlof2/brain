---
title: "Checklist de Revisão de Segurança"
tipo: nucleo
status: ativo
quando: "Ao revisar código, fechar uma funcionalidade, preparar publicação, ou auditar um projeto herdado. Formato acionável da área 04."
tags:
  - segurança
  - checklist
  - code-review
atualizado: 2026-11-29
---

# Checklist de Revisão de Segurança

> Formato acionável da área 04. Cada item aponta para a nota que explica o porquê. Item marcado sem verificação vale menos que item não marcado.

## Por funcionalidade — antes de considerar pronta

Aplica-se a qualquer trabalho que toque dado, autenticação ou banco.

- [ ] Toda entrada vem do dado validado pelo contrato de entrada; nada é lido fora dele — REG-SEC-006
- [ ] Nenhuma query com valor concatenado; SQL cru só com valores fixos — REG-SEC-001
- [ ] Rota sensível declara a ability exigida no middleware de permissão da rota — REG-SEC-004
- [ ] O caminho **negado** tem teste, não só o permitido — REG-SEC-012
- [ ] Estados de `401`, `403`, `404`, `422` e `500` têm tratamento próprio no formato de erro vigente — REG-SEC-006
- [ ] Nenhum dado pessoal em log, URL ou mensagem de erro na resposta — REG-SEC-011
- [ ] Nenhuma dependência nova entrou sem decisão registrada — REG-SEC-007
- [ ] Migration tem rollback pensado; dado sensível novo na tabela tem auditoria considerada — REG-SEC-005

## Por sessão — ao mexer em autenticação

- [ ] Senha apenas em hash; nunca em log nem em e-mail em texto puro — REG-SEC-003
- [ ] Token com expiração definida e revogado no logout (servidor) — REG-SEC-003
- [ ] Erro de login com usuário inexistente e com senha errada são **idênticos** — REG-SEC-003
- [ ] Token de reset de senha: uso único, curto, nunca em log nem na URL — REG-SEC-003
- [ ] Abilities do token refletem o perfil atual (ou são reemitidas) — REG-SEC-003
- [ ] `Cache-Control: no-store` nas respostas autenticadas — REG-SEC-009
- [ ] Login e reset têm limitação de tentativas e proteção antiabuso — REG-SEC-003

## Por publicação — em cada ambiente, na resposta real

- [ ] `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy` presentes nos endpoints da API — REG-SEC-009
- [ ] `Cache-Control: no-store` nas respostas autenticadas — REG-SEC-009
- [ ] CSP servida nas superfícies HTML (páginas da aplicação e de erro), sem `unsafe-inline` nem `unsafe-eval` — REG-SEC-002
- [ ] Webhook/callback com verificação de assinatura — REG-SEC-010
- [ ] Auditoria de dependências sem achado alto ou crítico pendente — REG-SEC-007
- [ ] Nenhum segredo no `.env` de produção na imagem Docker, em log de boot ou em doc — REG-SEC-008

## Por projeto — ao iniciar ou herdar um repositório

- [ ] `.gitignore` cobre `.env*` com exceção do exemplo — REG-SEC-008
- [ ] Histórico do Git sem segredo; o que já vazou foi **rotacionado** — REG-SEC-008
- [ ] Varredura de segredo e auditoria de dependência rodando no CI — REG-SEC-007, REG-SEC-008
- [ ] Fixtures e seeds sem dado real — REG-SEC-011
- [ ] Retenção de dado pessoal definida (quanto tempo vive, como apaga) — REG-SEC-011
- [ ] Onde a credencial é guardada e como expira está registrado em ADR — REG-SEC-003

## Sinais de alerta em revisão de código

Os nomes concretos destes sinais na stack ficam no adaptador. Nenhum destes é automaticamente um bug, e todos exigem justificativa antes de aprovar:

| Sinal | Pergunta |
| --- | --- |
| SQL cru no diff | De onde vem o valor e por que não é binding? |
| Rota sem middleware de ability | É pública por decisão ou por omissão? |
| Objeto inteiro no log | Qual identificador deveria estar aí, em vez do objeto? |
| `catch {}` vazio | Qual falha está sendo silenciada? |
| Entrada bruta lida no ponto de entrada | Por que não o dado validado? |
| Comparação de origem com `includes` | Por que não é comparação exata? |
| Checagem de papel (`slug === 'admin'`) no controller | Por que não é a ability da rota? |
| Dependência nova no diff | Foi decidida ou veio junto? |
| Diff grande de lockfile em PR pequeno | O que entrou de novo? |
| Credencial em README ou documentação | Isso é real ou placeholder? |

## Ligado a

- [Área 04 — Segurança](_%C3%81rea%2004%20%E2%80%94%20Seguran%C3%A7a.md)
- [Testes de Segurança no Backend](Testes%20de%20Seguran%C3%A7a%20no%20Backend.md)
