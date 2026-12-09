---
title: "Cabeçalhos de Segurança HTTP"
tipo: nucleo
status: ativo
quando: "Ao publicar a aplicação, configurar servidor web, ou auditar um ambiente existente."
tags:
  - segurança
  - cabeçalhos
  - headers
  - hsts
  - cache
  - REG-SEC-009
atualizado: 2026-11-29
---

# Cabeçalhos de Segurança HTTP

> **REG-SEC-009 — Cabeçalhos de segurança configurados e verificados.**

Linhas de configuração, sem mudança de código, que fecham classes inteiras de ataque. Ausência de cabeçalho é achado comum em auditoria (OWASP A05 — Security Misconfiguration).

## Cabeçalhos para API JSON (exemplo de backend)

Estes são os cabeçalhos que fazem diferença real em endpoints que retornam `application/json`:

| Cabeçalho | Valor | Por que importa na API |
| --- | --- | --- |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | Impede downgrade para HTTP e interceptação de token |
| `X-Content-Type-Options` | `nosniff` | Impede que o navegador trate resposta JSON como HTML executável |
| `Cache-Control` | `no-store` (em respostas autenticadas) | Impede cache compartilhado de vazar dado entre usuários |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Impede vazar caminho com token ou id para terceiros |
| Cabeçalhos CORS | Conforme a configuração de CORS da aplicação | Controla quais origens leem respostas da API |

### O que **não** precisa nos endpoints JSON

| Cabeçalho | Por que não se aplica |
| --- | --- |
| `Permissions-Policy` (câmera, microfone, geolocalização) | Controla acesso a APIs do navegador em **páginas** — JSON não aciona nenhuma |
| `Cross-Origin-Opener-Policy` | Protege a **janela** de manipulação por outra origem — API não tem janela |
| `Cross-Origin-Resource-Policy` | Controla se **páginas** de outra origem podem carregar o recurso como sub-recurso |
| `Content-Security-Policy` | Só tem efeito em **HTML** — ver [CSP nas Superfícies HTML](CSP%20nas%20Superf%C3%ADcies%20HTML.md) para as superfícies HTML que existem |

Esses cabeçalhos devem ser configurados apenas nas rotas que servem HTML (página de status, páginas de erro do servidor web).

## HSTS — detalhes que importam

`Strict-Transport-Security` só é honrado quando servido sobre HTTPS, e o navegador só memoriza após a primeira visita. `includeSubDomains` alcança todos os subdomínios — confirme que nenhum precisa de HTTP antes de ligar.

O diretivo `preload` embute o domínio na lista dos navegadores. É eficaz e **difícil de reverter** — só depois de HTTPS estável em todo o domínio.

## Cache: o cabeçalho de segurança que ninguém chama assim

Resposta autenticada guardada em cache compartilhado é vazamento entre usuários — um proxy ou CDN mal configurado entrega a resposta do usuário A para o usuário B.

```
Cache-Control: no-store
```

em toda resposta que contenha dado de usuário autenticado. `no-cache` **não** é sinônimo: ele permite armazenar e exige revalidação; `no-store` proíbe armazenar.

## Referrer-Policy

Sem ele, um link ou redirect para domínio externo carrega a URL completa. Se a URL tem id de pedido ou token de recuperação, isso vaza para terceiros no cabeçalho `Referer`.

Regra prática que resolve na origem: **URL não é lugar de dado sensível** (REG-SEC-011).

## Onde configurar

Identifique a camada responsável em cada ambiente. Ela pode ser o proxy reverso,
o servidor web ou o middleware da aplicação.

- Ambiente local **não** reproduz a configuração de produção. Testar cabeçalho só em dev dá falso positivo.
- Cada ambiente precisa da mesma configuração. Divergência entre homologação e produção é onde o problema aparece tarde.
- A configuração precisa estar versionada (arquivo do servidor web ou do proxy no repositório), não só no painel do provedor.

## Como verificar

```bash
# Verificar cabeçalhos na resposta real
curl -I https://dominio/<rota JSON>

# Conferir que respostas autenticadas têm no-store (use um token de teste)
curl -H 'Authorization: Bearer TOKEN_DE_TESTE' -I https://dominio/<rota autenticada>
```

- Repetir em **todos** os ambientes.
- Registrar o resultado no [Checklist de Revisão de Segurança](Checklist%20de%20Revis%C3%A3o%20de%20Seguran%C3%A7a.md).

## Ligado a

- [CSP nas Superfícies HTML](CSP%20nas%20Superf%C3%ADcies%20HTML.md)
- [Validação de Origem e Callbacks](Valida%C3%A7%C3%A3o%20de%20Origem%20e%20Callbacks.md)
- [Autenticação e Sessão no Backend](Autentica%C3%A7%C3%A3o%20e%20Sess%C3%A3o%20no%20Backend.md)
