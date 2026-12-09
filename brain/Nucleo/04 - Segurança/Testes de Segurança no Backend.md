---
title: "Testes de Segurança no Backend"
tipo: nucleo
status: ativo
quando: "Ao implementar funcionalidade que envolve autenticação, autorização, campo livre ou dado sensível; ao corrigir vulnerabilidade; ao montar o pipeline de CI."
tags:
  - segurança
  - testes
  - ci
  - REG-SEC-012
atualizado: 2026-11-29
---

# Testes de Segurança no Backend

> **REG-SEC-012 — Risco de segurança conhecido tem teste automatizado.**

Regra de segurança que não é verificada por máquina volta a ser violada. O objetivo aqui não é substituir teste de intrusão, é impedir **regressão**: o que já foi corrigido não volta.

Isso é a aplicação de "testes proporcionais ao risco" (REG-QUA-001) à área 04 — e como autenticação, autorização e dado pessoal estão entre os maiores riscos do produto, eles ficam no topo da lista.

## Camadas

| Camada | Verifica | Custo |
| --- | --- | --- |
| Estático (lint, análise estática) | Query com concatenação, tipo frouxo no limite de dado | Baixo, roda a cada commit |
| Unidade | Validador, hash, regra de domínio de permissão | Baixo |
| Feature | Fluxo de auth, acesso negado, validação de entrada, injeção | Médio |
| Pipeline | Auditoria de dependências, varredura de segredo, cabeçalho publicado | Baixo, roda no CI |

## Estático

- Análise estática que aponta SQL cru com valor da requisição — cada ocorrência exige justificativa (REG-SEC-001).
- Tipagem estrita (REG-COD-001): tipo genérico (`any`, `mixed`) no limite de dados apaga toda a checagem que protegeria contra entrada inesperada.
- Varredura de padrão de segredo em todo arquivo versionado, **incluindo markdown** — documentação também é repositório (REG-SEC-008, em [Segredos e Configuração](Segredos%20e%20Configura%C3%A7%C3%A3o.md)).

## Unidade

Alvos de melhor retorno, porque são funções puras e determinísticas:

- **Validador**: CPF inválido, campo faltando, tipo trocado, tamanho estourado.
- **Hash**: senha nunca armazenada em texto puro; a verificação do hash funciona; hash não é reversível.
- **Regra de permissão**: ability desconhecida é negada, lista vazia nega tudo.

## Feature

Cenários que merecem existir em todo projeto com autenticação. Cada um cobre um risco nomeado:

**Autenticação**
- Login com credenciais corretas emite token com as abilities do perfil.
- Login com senha errada e com usuário inexistente devolvem a **mesma** resposta.
- Logout revoga o token: reusar devolve 401.
- Token expirado é recusado.
- Reset de senha: token inválido é recusado; token válido troca a senha e invalida o antigo.

**Autorização** (o mais esquecido — o caminho negado, não o permitido)
- Perfil de menor privilégio chamando rota restrita: 403.
- Ação sem a ability exigida: 403.
- Recurso de outro usuário por id na rota: 403/404, não os dados (IDOR).

**Entrada**
- Payload com campo inesperado ou tipo trocado: 422 nomeando o campo no formato de erro vigente.
- Carga de injeção em campo livre (`' OR 1=1 --`): a consulta retorna vazio ou erro controlado, nunca dado vazado.

Todo XSS, injeção ou falha de acesso corrigido ganha um teste de regressão nomeado pela vulnerabilidade (criar o teste segue REG-QUA-004; sem autorização para o teste novo, a lacuna é registrada e a correção não é dada como coberta) — é o que garante que a correção sobrevive à próxima refatoração.

## Pipeline

Barreiras mecânicas, porque dependem de disciplina que ninguém sustenta manualmente:

- Auditoria de dependências falhando o build em severidade alta ou crítica.
- Varredura de segredo no código e no histórico.
- Verificação dos cabeçalhos **na resposta publicada** de cada ambiente — configuração pretendida não conta (ver [Cabeçalhos de Segurança HTTP](Cabe%C3%A7alhos%20de%20Seguran%C3%A7a%20HTTP.md)).

## Limites deste conjunto

Estes testes cobrem regressão de risco conhecido. **Não** substituem teste de intrusão nem revisão de arquitetura — e a maior parte das falhas de controle de acesso só é comprovável do lado do servidor. Quando o teste indicar que o servidor aceitou algo que deveria recusar, isso é achado a corrigir no servidor, não a esconder no cliente.

## Ligado a

- [Checklist de Revisão de Segurança](Checklist%20de%20Revis%C3%A3o%20de%20Seguran%C3%A7a.md)
- [Autorização no Backend](Autoriza%C3%A7%C3%A3o%20no%20Backend.md)
- [Injeção e Escapamento de Saída](Inje%C3%A7%C3%A3o%20e%20Escapamento%20de%20Sa%C3%ADda.md)
