---
title: "Requisições, CORS e CSRF"
tipo: nucleo
status: ativo
quando: "Ao configurar CORS, proteger rotas de escrita, tratar entrada de request, ou investigar erro de origem cruzada."
tags:
  - segurança
  - cors
  - csrf
  - http
  - validação
  - REG-SEC-006
atualizado: 2026-11-29
---

# Requisições, CORS e CSRF

> **REG-SEC-006 — Entrada e resposta atravessam contrato explícito; CORS e CSRF configurados e mínimos.**

## CORS é proteção sua — mas só para o navegador

CORS diz ao navegador quais origens podem **ler** respostas da sua API. Duas consequências:

- CORS **não impede que a requisição chegue**: em requisição simples, o servidor **executa** e o navegador apenas bloqueia a leitura da resposta. Portanto CORS nunca substitui autorização (REG-SEC-004).
- `Access-Control-Allow-Origin: *` **não pode** ser combinado com credenciais. Se o cliente usa cookie, o servidor precisa ecoar a origem específica — allowlist, não curinga.

Com bearer token enviado explicitamente, o envio de credenciais no CORS normalmente fica
desligado. Com cookie cross-origin, precisa estar ligado e a origem deve ser exata.
Alterar o mecanismo de autenticação exige rever CORS e CSRF em conjunto. Qualquer
afrouxamento da allowlist é decisão de segurança (OWASP A05).

## CSRF

CSRF explora o envio automático de credencial: um site hostil dispara uma
requisição e o navegador anexa cookies sozinho. Bearer token enviado explicitamente
no header não é anexado automaticamente; por
isso o risco e a defesa diferem da autenticação por cookie. Se o projeto migrar
para cookie/sessão, token anti-CSRF e configuração stateful passam a ser obrigatórios.

Defesas, em camadas:

1. **`SameSite` no cookie.** `Lax` é o padrão dos navegadores modernos e bloqueia a maior parte dos casos. Não é suficiente sozinho.
2. **Token anti-CSRF** para rotas de sessão e clientes que dependem de cookie.
3. **Verbo correto.** `GET` nunca altera estado. `GET` que apaga registro é CSRF por link.
4. **Limite de requisições.** Limita abuso de escrita e força bruta; confirme o limitador realmente aplicado no projeto.

## Validar a entrada

**O cliente pode estar errado — ou ser hostil.** O contrato de entrada declara campos, regras, tipos e mensagens no idioma do usuário. O ponto de entrada usa somente o dado validado e nunca relê entrada fora do contrato (REG-COD-001).

Ganhos: erro aparece no limite com mensagem clara, o dado tipado corresponde ao que a regra declarou, e entrada inesperada não se propaga para a camada de negócio (REG-SEC-001).

## Pontos obrigatórios da API

**HTTPS sempre.** Nunca construa URL com `http://`. Nenhum contorno de certificado, nem em desenvolvimento.

**Não vaze detalhe interno.** Rastreamento de pilha, SQL e caminho de arquivo não
vão na resposta. Respeite o formato JSON vigente de cada endpoint; detalhe interno
vai para o log com identificador de correlação.

**Não aceite dado sensível na URL.** Query string vai para histórico, log de servidor, log de proxy e cabeçalho `Referer`. Token, CPF e e-mail vão no corpo da requisição.

**Timeout e retry para integrações externas.** Chamada a e-mail ou outro serviço
externo sem timeout trava o request; retry sem política vira duplicação de efeito.

**Cuidado com redirecionamento.** Seguir redirecionamento para origem externa pode carregar cabeçalho de autorização junto. Ao chamar destino que possa redirecionar, envie credencial apenas para a origem esperada.

## Como verificar

- Enviar payload com campo inesperado e campo com tipo trocado: 422 nomeando o campo no formato de erro vigente.
- Chamar rota protegida sem token (401), autenticado sem a ability (403) e com recurso inexistente (404).
- Inspecionar as requisições reais: nenhum dado sensível em URL, nenhuma chamada em HTTP.
- Confirmar que headers expostos e origens permitidas são somente os necessários.

## Ligado a

- [Autenticação e Sessão no Backend](Autentica%C3%A7%C3%A3o%20e%20Sess%C3%A3o%20no%20Backend.md)
- [Autorização no Backend](Autoriza%C3%A7%C3%A3o%20no%20Backend.md)
- [Cadeia de Suprimentos e Dependências](Cadeia%20de%20Suprimentos%20e%20Depend%C3%AAncias.md)
