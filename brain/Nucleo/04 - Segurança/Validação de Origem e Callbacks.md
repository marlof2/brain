---
title: "Validação de Origem e Callbacks"
tipo: nucleo
status: ativo
quando: "Ao receber webhook, callback, redirect de terceiro, ou qualquer chamada que entra de fora do seu sistema."
tags:
  - segurança
  - origem
  - webhook
  - callback
  - REG-SEC-010
atualizado: 2026-11-29
---

# Validação de Origem e Callbacks

> **REG-SEC-010 — Origem externa sempre verificada; callback sem assinatura é payload forjado.**

## O que muda numa API JSON

Clickjacking e iframes exploram a renderização de página no navegador — em uma API que retorna apenas JSON, esses ataques **não se aplicam** aos endpoints de dados. O que se aplica ao backend é a outra metade do problema: **validar quem chama** e **proteger redirecionamentos**.

Se um dia o projeto servir páginas HTML (painel, relatório, view de e-mail no browser), clickjacking volta a ser relevante — nesse caso, `frame-ancestors 'none'` na CSP e `X-Frame-Options: DENY` são a defesa. Até lá, o foco desta nota é o que importa para a API.

## Webhook e callback

Toda chamada que **entra** de fora — webhook de provedor, callback de pagamento, notificação de serviço externo — é um vetor se a origem não for verificada.

### Assinatura obrigatória

Se o provedor assina a requisição (HMAC, `x-signature`, `x-hub-signature-256`), **verifique a assinatura antes de qualquer processamento**:

```text
corpo      = corpo bruto da requisição, antes de qualquer parse
assinatura = cabeçalho de assinatura do provedor
esperada   = HMAC-SHA256(corpo, segredo do webhook)
se não comparar_em_tempo_constante(esperada, assinatura): responder 403 e parar
```

Pontos críticos:

- **Comparação em tempo constante**, não igualdade comum: impede timing attack.
- **Segredo do webhook na configuração do ambiente**, nunca no código (REG-SEC-008).
- **Rejeite antes de processar.** Payload forjado não deve chegar à camada de negócio.

### Proteção contra replay

Assinatura válida pode ser reenviada. Para webhooks que alteram estado:

- Exigir timestamp no payload e rejeitar se estiver fora de uma janela (ex.: 5 minutos).
- Guardar o ID do evento processado e ignorar duplicatas (idempotência).

### Sem assinatura? Sem confiança

Provedor que não assina o webhook obriga você a buscar a informação no lado dele (polling) ou a tratar o webhook como **notificação não confiável**: recebe, confirma com uma chamada autenticada de volta ao provedor, e só então processa.

## Redirect e open redirect

Redirect pós-login ou pós-ação com destino vindo de parâmetro da query (`?redirect_to=...`) é open redirect se o destino não for validado. Open redirect é vetor de phishing convincente porque o domínio é o seu.

Defesa:

- **Allowlist de destinos** — comparação exata contra lista de URLs ou domínios permitidos.
- **Nunca `includes` ou `startsWith`** — `https://parceiro.exemplo.com.atacante.net` passa em prefixo.
- **Nunca ecoar** parâmetro de URL na resposta sem validar (REG-SEC-001).

Confira as rotas e controllers atuais antes de afirmar que a API não redireciona.
Todo redirect com destino externo ou controlável pelo cliente exige allowlist exata;
fluxos OAuth/callback também validam estado e origem.

## Como verificar

- Enviar webhook/callback com assinatura ausente ou inválida: precisa ser rejeitado (403).
- Enviar webhook com timestamp antigo: precisa ser rejeitado.
- Enviar webhook duplicado (mesmo ID): precisa ser ignorado ou idempotente.
- Inspecionar todo redirecionamento com parâmetro de destino: allowlist, não echo.

## Ligado a

- [Requisições, CORS e CSRF](Requisi%C3%A7%C3%B5es%2C%20CORS%20e%20CSRF.md)
- [Cabeçalhos de Segurança HTTP](Cabe%C3%A7alhos%20de%20Seguran%C3%A7a%20HTTP.md)
- [Segredos e Configuração](Segredos%20e%20Configura%C3%A7%C3%A3o.md)
