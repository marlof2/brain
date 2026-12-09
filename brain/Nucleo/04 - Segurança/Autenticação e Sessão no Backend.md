---
title: "Autenticação e Sessão no Backend"
tipo: nucleo
status: ativo
quando: "Ao implementar login, logout, token, sessão, reset de senha ou integração OAuth/OIDC."
tags:
  - segurança
  - autenticação
  - sessão
  - token
  - REG-SEC-003
atualizado: 2026-11-29
---

# Autenticação e Sessão no Backend

> **REG-SEC-003 — Credencial nunca em log; senha apenas em hash; token expira e é revogável.**

A pergunta que define a postura de segurança de uma API inteira é: *como a
credencial é emitida, armazenada, renovada e revogada?* O backend continua sendo
a fonte de verdade da identidade e das permissões, seja o transporte um bearer
token explícito ou um cookie de sessão.

## Onde a credencial pode estar

| Local | Alcançável por terceiros | Enviado a cada request | Veredito |
| --- | --- | --- | --- |
| Hash no banco (senha) | Não, nunca reversível | Não | **Único** lugar para senha |
| Token de acesso | Depende do armazenamento do cliente | Via header explícito | Revogável no servidor; nunca registrar |
| Registro do token no servidor | Quem tem acesso ao banco | — | Fonte de revogação e abilities emitidas |
| Token ou header em log | Quem lê o log | — | **Nunca.** Achado de revisão |

## Senha: o que o servidor garante

- **Hash, nunca texto puro.** Use o hash de senha do framework (bcrypt ou argon2); nada de MD5/SHA1 "com sal".
- **Nunca logar senha, hash, bearer token ou código de reset.** A mensagem de login não distingue usuário inexistente de senha errada.
- **Throttle no login.** As rotas públicas de autenticação têm limite de tentativas.
- **Reset com token de uso único e curto.** Token de reset é credencial: nunca em log nem na URL.

## Sessão de acesso

| Propriedade | Regra | Exemplo da origem |
| --- | --- | --- |
| Identidade | Resolvida no servidor | Middleware de autenticação |
| Escopo/permissão | Validado no servidor | Middleware/policy, nunca dado declarado pelo cliente |
| Expiração | Credencial tem validade definida | Token sem expiração é credencial permanente se vazar |
| Renovação | Emite nova credencial com ciclo explícito | Emitir a nova antes de revogar a anterior, para não interromper o acesso no meio da troca |
| Revogação | Encerra a credencial no servidor | Logout não pode ser só limpeza no cliente |
| CSRF | Depende do transporte | Cookie exige defesa; bearer explícito não é anexado automaticamente |

Regras que valem independente da ferramenta:

- **Logout revoga no servidor.** Só apagar a credencial no cliente não encerra o acesso.
- **Validade definida.** Token expira; a duração é decisão registrada, não o padrão da ferramenta por omissão.
- **Ciclo de vida explícito.** Emissão, expiração, renovação e revogação precisam ser testáveis.
- **Permissão nunca vem do cliente.** O servidor valida escopo e contexto em cada request protegida.

## Fluxo mínimo

1. Login valida credenciais sem revelar se a identidade existe.
2. O cliente apresenta a credencial no transporte escolhido.
3. Renovação emite a nova credencial, preserva o contexto autorizado e só então invalida a anterior.
4. Logout revoga a credencial no servidor.
5. Esquecimento e reset usam token curto, de uso único e nunca registrado em log.

## OAuth 2.0 e OIDC (quando vier)

- **Authorization Code + PKCE** é o fluxo correto para aplicação pública. PKCE impede que um código interceptado seja trocado por token.
- **Fluxo implícito está obsoleto.** Devolve token na URL — que vai para histórico, log de servidor e cabeçalho `Referer`. Encontrá-lo em código novo é achado de revisão.
- **Validar `state`** em todo retorno: é a proteção contra CSRF no fluxo de autorização.
- **Validar `nonce`** no token de identidade do OIDC, contra reuso.

## Como verificar

- Fazer login e inspecionar logs: nenhuma credencial ou bearer token aparece.
- Fazer logout e tentar reusar o token: 401.
- Usar um token vencido: 401.
- Renovar a credencial e confirmar o ciclo de vida esperado para a anterior.
- Alterar permissões e confirmar que o servidor reflete a regra atual no contexto correto.
- Erro de login com usuário inexistente e com senha errada devolvem a **mesma** mensagem.

## Ligado a

- [Autorização no Backend](Autoriza%C3%A7%C3%A3o%20no%20Backend.md)
- [Armazenamento no Backend](Armazenamento%20no%20Backend.md)
- [Requisições, CORS e CSRF](Requisi%C3%A7%C3%B5es%2C%20CORS%20e%20CSRF.md)
