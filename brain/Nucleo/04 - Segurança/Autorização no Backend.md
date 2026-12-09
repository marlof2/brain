---
title: "Autorização no Backend"
tipo: nucleo
status: ativo
quando: "Ao proteger rota, definir permissão por perfil, criar ability nova, ou revisar quem pode acessar o quê."
tags:
  - segurança
  - autorização
  - abilities
  - rbac
  - idor
  - REG-SEC-004
atualizado: 2026-11-29
---

# Autorização no Backend

> **REG-SEC-004 — O servidor é a autoridade: rota protegida verifica a ability exigida.**

Broken Access Control é a categoria número 1 do OWASP Top 10. No backend ela quase sempre aparece com a mesma forma: **alguém tratou "omitido" como "protegido"** — a rota existe, foi omitida da documentação, e o servidor aceita a chamada.

## A distinção que resolve a maior parte dos casos

| | Propósito | Onde vive |
| --- | --- | --- |
| **Omitir** | Não expor ao consumidor o que ele não pode usar. É usabilidade. | Cliente / documentação |
| **Impedir** | Garantir que a ação não aconteça. É segurança. | **Servidor** |

O cliente pode fazer o primeiro. Só o servidor faz o segundo. Uma rota omitida da documentação continua acessível via `curl`.

Teste mental antes de qualquer implementação de permissão: *"se o usuário chamar essa rota direto, com a sessão dele, o que acontece?"* Se a resposta não for "o servidor recusa", a proteção não existe.

## Abilities por perfil e escopo

- Perfis e abilities podem usar relação N:N; em sistemas multiempresa, o vínculo
  com a empresa define o perfil aplicável.
- A identidade vem do mecanismo de autenticação; a permissão é validada no servidor
  para o escopo ativo.
- Cada rota sensível declara a ability exigida no middleware/policy adotado.

| Rota | Ability exigida |
| --- | --- |
| `GET /users` | `users.index` |
| `POST /users` | `users.create` |
| `DELETE /users/{id}` | `users.delete` |

O middleware ou a policy resolve o perfil do usuário no escopo ativo e responde
`403` quando a ability não está nele. A declaração concreta fica no adaptador da stack.

Regras que mantêm isso saudável:

- **Toda rota sensível tem ability.** Rota sem middleware é rota pública — por omissão, não por decisão.
- **Verificar ability, não papel.** Exigir `users.create` sobrevive a mudança de organograma; checar `slug === 'admin'` no controller não.
- **Negar por padrão.** Ability inexistente no perfil é acesso negado (403), nunca permitido.
- **Abilities sempre do servidor.** Nunca aceite permissão declarada pelo cliente.
- **Empresa explícita.** O middleware deve resolver o contexto da empresa e negar quando ele estiver ausente ou não pertencer ao usuário.

## IDOR — o erro de acesso mais comum

Referência direta a objeto sem verificação de dono: `/users/1042` funciona, então `/users/1043` mostra o registro de outra pessoa.

- **Nunca assuma que o id da rota pertence ao chamador.** Recurso de outro usuário devolve `403`/`404`, não os dados.
- **Não decida permissão pelo id.** Comparar o id do usuário com o id da rota no controller é dica de usabilidade; a decisão é a ability da rota e a regra de domínio.
- **Ao testar, troque o id.** É a verificação mais barata contra IDOR e a mais esquecida.

## Falhas de autorização que viram falha de segurança

- **Vazamento por mensagem de erro.** "Usuário não existe" versus "sem permissão" entrega informação sobre o dado. Em recurso protegido, `404` e `403` devem ser indistinguíveis na resposta.
- **Vazamento por listagem.** Busca que retorna registro que o usuário não pode abrir confirma a existência do dado. O filtro por ability é do servidor, não do cliente.
- **Vazamento por tempo de resposta** entre "não existe" e "sem permissão" — vale reportar e tratar quando medido.
- **Endpoint de auditoria.** Rotas de restauração, log e relatório costumam nascer sem ability — são as primeiras a esquecer o middleware.

## Como verificar

- Autenticar com o perfil de menor privilégio e tentar acessar rota restrita direto pela URL.
- Chamar com `curl` a rota omitida da documentação; o servidor precisa recusar com 403.
- Trocar o id de recurso na rota por um de outro usuário.
- Cobrir com teste de feature o caminho negado, não só o permitido (REG-SEC-012).

## Ligado a

- [Autenticação e Sessão no Backend](Autentica%C3%A7%C3%A3o%20e%20Sess%C3%A3o%20no%20Backend.md)
- [Requisições, CORS e CSRF](Requisi%C3%A7%C3%B5es%2C%20CORS%20e%20CSRF.md)
- [Testes de Segurança no Backend](Testes%20de%20Seguran%C3%A7a%20no%20Backend.md)
