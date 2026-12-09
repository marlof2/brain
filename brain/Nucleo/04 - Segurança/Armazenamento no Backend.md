---
title: "Armazenamento no Backend"
tipo: nucleo
status: ativo
quando: "Ao persistir dado, configurar cache, escrever em arquivo, planejar backup, ou decidir o que vai para log."
tags:
  - segurança
  - armazenamento
  - banco
  - cache
  - log
  - REG-SEC-005
atualizado: 2026-11-29
---

# Armazenamento no Backend

> **REG-SEC-005 — Nada sensível fora do lugar devido: banco, log, cache, arquivo, backup.**

No backend, "armazenamento" não é uma caixa só: é banco, cache, fila, arquivo, log, backup e imagem de contêiner — cada um com regime próprio de acesso, retenção e vazamento. Dado pessoal no lugar errado vaza por canal que ninguém monitora.

## Comparativo

| Mecanismo | Acesso | Persistência | Uso adequado |
| --- | --- | --- | --- |
| Banco da aplicação | Quem tem credencial; trilha de auditoria quando adotada | Definitiva | **Único** lugar de dado de negócio; senha só em hash |
| Cache (arquivo, Redis) | Processo e quem lê o storage | Até expirar | Dado derivado, não a fonte de verdade |
| Log | Quem lê arquivo/ferramenta | Retenção definida | Identificador e contexto, **nunca conteúdo sensível** |
| Arquivo da aplicação | Permissão de filesystem | Definitiva | Upload com extensão/permissão controlada |
| Backup | Quem tem acesso ao backup | Definitiva | Cópia do banco — herda todas as regras dele |

## O que nunca guardar

- **Senha em texto puro** — em qualquer lugar, incluindo log e e-mail de "boas-vindas" com senha visível.
- **Token de acesso ou de reset em log.** Código de reset aparece em log se a mensagem for logada — nunca logar o conteúdo.
- **Dado pessoal em log.** CPF, e-mail e endereço não vão para log de debug nem para ferramenta de monitoramento. Log leva identificador opaco (`user_id`, `correlation_id`).
- **Resposta completa "de brinde".** Serialização que devolve o objeto inteiro com campos que o contrato não pede é dado pessoal viajando para o cliente sem decisão (REG-SEC-011).

Regra prática: **persista o campo que você precisa, não o objeto que você recebeu.**

## Os dois mitos

**"Está codificado, então está protegido."** Base64 e JSON são codificação, não criptografia. Reversível por qualquer leitor.

**"Vou criptografar antes de gravar."** Criptografia protege contra leitura do dado bruto (backup roubado, arquivo extraviado) — nunca contra quem tem acesso ao servidor e à chave. Onde a chave vive com o dado, a criptografia protege o vazamento físico, não o lógico.

## Chaves e colisão

Cache e arquivo compartilhados entre aplicações na mesma máquina enxergam as mesmas chaves.

- Prefixe as chaves com a aplicação: `app:perfil:42`.
- Versione o formato: `app:v2:perfil:42`. Migração sem versão vira leitura de estrutura antiga com código novo.

## Toda leitura é entrada não confiável

Valor lido de cache ou de arquivo foi gravado em algum momento por algum processo — e pode ter sido editado à mão. É entrada externa (REG-SEC-001): valide com schema ao ler, e trate a falha caindo para o padrão.

Isso protege contra três coisas ao mesmo tempo: dado corrompido, formato de versão antiga e valor manipulado.

## Fronteiras que vazam

- **Trilha de auditoria** grava mudanças em tabela própria — é dado de negócio e precisa das mesmas regras de acesso do dado original.
- **Backup** herda todas as regras do que copia: backup de banco com dado pessoal é dado pessoal em repouso — criptografia e acesso restrito se aplicam.
- **Imagem Docker** pode carregar `.env` copiado no build — segredo na imagem é segredo vazado (REG-SEC-008).
- **Fila** carrega payload em memória e em storage; mensagem com dado pessoal é dado pessoal em trânsito.

## Como verificar

- Após um fluxo completo, ler os logs: nenhum CPF, e-mail ou token aparece.
- Conferir o que o backup contém e quem tem acesso a ele.
- Verificar permissão do diretório de arquivos e dos uploads (extensão permitida, fora do diretório público).
- Conferir que o cache expira e não guarda dado de negócio como fonte de verdade.

## Ligado a

- [Autenticação e Sessão no Backend](Autentica%C3%A7%C3%A3o%20e%20Sess%C3%A3o%20no%20Backend.md)
- [Dados Pessoais e LGPD no Backend](Dados%20Pessoais%20e%20LGPD%20no%20Backend.md)
- [Injeção e Escapamento de Saída](Inje%C3%A7%C3%A3o%20e%20Escapamento%20de%20Sa%C3%ADda.md)
