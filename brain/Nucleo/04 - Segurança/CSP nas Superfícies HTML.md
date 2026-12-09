---
title: "CSP nas Superfícies HTML"
tipo: nucleo
status: ativo
quando: "Ao servir qualquer HTML pelo backend (view welcome, e-mail, página de erro), ou ao auditar cabeçalhos de resposta."
tags:
  - segurança
  - csp
  - cabeçalhos
  - REG-SEC-002
atualizado: 2026-11-29
---

# CSP nas Superfícies HTML

> **REG-SEC-002 — Superfícies HTML servidas pelo backend têm CSP restritiva.**

## O que é e quando se aplica

CSP declara ao navegador quais recursos uma página pode carregar e executar. **Só tem efeito em respostas HTML** — endpoints que retornam `application/json` não são interpretados como página, então CSP não se aplica a eles.

Antes de configurar CSP, inventarie as superfícies HTML reais do projeto, por exemplo:

- **Página de status ou boas-vindas** servida pela própria aplicação.
- **E-mails HTML** — renderizados no cliente de e-mail, que tem regras próprias de CSP.
- **Páginas de erro do servidor web ou do proxy** — 502/504 servidos quando a aplicação não responde.

As superfícies reais de um projeto ficam na arquitetura da camada de projeto.

Para essas superfícies, CSP é a segunda linha de defesa depois do escapamento (REG-SEC-001): se um XSS escapar do escape automático do template, a CSP bloqueia a execução do script injetado.

## Política de partida para as superfícies HTML

```
Content-Security-Policy:
  default-src 'none';
  style-src 'self';
  img-src 'self' data:;
  frame-ancestors 'none';
  base-uri 'none';
  form-action 'self'
```

Essa política é mais simples que a de um frontend porque as superfícies HTML do backend não carregam scripts, fontes externas nem fazem chamadas de rede. `script-src` é omitido de propósito — se a página de status não tem JavaScript, não precisa de diretiva para ele.

Se um dia o projeto servir páginas HTML com scripts (painel admin, relatório), acrescente `script-src 'self' 'nonce-{ALEATORIO}'` e registre em ADR.

## O que invalida a proteção

| Valor | Efeito |
| --- | --- |
| `'unsafe-inline'` em `script-src` | Anula a proteção contra XSS — é o que o atacante quer |
| `'unsafe-eval'` | Reabre `eval()` e `new Function()` |
| `*` ou host curinga | Qualquer conteúdo naquele host vira confiável |

Se uma dependência exige `unsafe-eval`, isso é decisão de arquitetura e merece ADR.

## Onde configurar

CSP é cabeçalho de resposta HTTP, servido pelo servidor web ou por middleware
da aplicação. Configure nas rotas que realmente servem HTML e confira separadamente o
servidor do frontend; endpoints JSON não são a superfície principal.

## Como verificar

- `curl -I https://dominio/` — confirmar que o cabeçalho `Content-Security-Policy` está presente na resposta.
- `curl -I https://dominio/<rota JSON>` — confirmar que CSP **não** está presente (ou está, sem prejudicar nada — mas não é necessária).
- Console do navegador na página HTML: violação de CSP aparece com a diretiva que bloqueou.

## Ligado a

- [Injeção e Escapamento de Saída](Inje%C3%A7%C3%A3o%20e%20Escapamento%20de%20Sa%C3%ADda.md)
- [Cabeçalhos de Segurança HTTP](Cabe%C3%A7alhos%20de%20Seguran%C3%A7a%20HTTP.md)
