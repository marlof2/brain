---
title: "Segredos e Configuração"
tipo: nucleo
status: ativo
quando: "Ao criar variável de ambiente, configurar deploy ou Docker, escrever documentação de configuração, ou preparar .gitignore."
tags:
  - segurança
  - segredos
  - env
  - deploy
  - REG-SEC-008
atualizado: 2026-11-29
---

# Segredos e Configuração

> **REG-SEC-008 — Nenhum segredo no repositório, na documentação, na imagem ou no log.**

## A regra que não tem exceção

**Segredo mora fora do repositório**: no `.env` local não versionado ou injetado pelo ambiente em tempo de execução. Credencial de banco, chave de API, senha de e-mail e token de serviço nunca vão para código, documentação, imagem Docker, log ou resposta da API, e o `.env` nunca é copiado para a imagem.

## Público × secreto

| Pode ir para o repositório | Nunca pode |
| --- | --- |
| `.env.example` com chaves e valores fictícios | `.env` real |
| URL pública da API | Senha de banco ou de e-mail |
| Identificador de cliente OAuth (público por desenho) | Segredo de cliente OAuth |
| Nome do ambiente, versão, flag de recurso | Token de serviço, credencial de FTP/SSH, chave privada |
| Chave pública | `*.pem`, `*.key`, `*.p12` |

## Regras de prevenção

Três consequências práticas:

1. **Documentação é código para efeito de vazamento.** README, doc de deploy e exemplo de configuração é onde credencial aparece "porque é só documentação".
2. **`.gitignore` que cobre só `.env` é o mínimo; o `.env.*` inteiro precisa estar fora** — com o `.env.example` liberado explicitamente.
3. **Remover do arquivo não desfaz o vazamento.** Segredo que já esteve em repositório é segredo vazado: a única correção real é **rotacionar**.

## `.gitignore` de partida

```gitignore
.env
.env.*
!.env.example
*.pem
*.key
*.p12
```

Versione um `.env.example` com as chaves e valores fictícios — documenta a configuração necessária sem carregar valor real.

## Prevenção automatizada

Segredo vaza por descuido, então a barreira precisa ser mecânica:

- **Hook de pré-commit** que rejeita padrões de credencial (`_PASSWORD`, `_SECRET`, `_TOKEN`, `_KEY`, `BEGIN PRIVATE KEY`, host interno) antes do commit.
- **Varredura de segredos no CI**, incluindo histórico, falhando o build.
- **Antes de escrever ou revisar qualquer documentação de ambiente ou deploy**, procurar por esses mesmos padrões.

## Imagem e deploy

- **Nunca `COPY .env` na imagem Docker.** A imagem é distribuída; o `.env` dela é vazamento em repouso.
- **Segredo entra em tempo de execução**: variável de ambiente injetada pelo orquestrador, não embutida no build.
- **Log de boot não imprime configuração.** Cache de configuração e logs de inicialização podem ecoar valores — confira o que sai no primeiro boot.
- **Painéis e ferramentas de inspeção não são públicos.** Rotas de inspeção exigem autenticação; em produção, restrição adicional ou desligamento.

## Como verificar

- `git ls-files | grep -iE 'env|pem|key'` — nenhum `.env` real versionado.
- Buscar no repositório e no histórico por padrões de credencial, **incluindo markdown**.
- Inspecionar a imagem Docker: nenhum `.env`, nenhum segredo em camada de build.
- Conferir que a resposta de erro e o log não ecoam configuração.

## Ligado a

- [Cadeia de Suprimentos e Dependências](Cadeia%20de%20Suprimentos%20e%20Depend%C3%AAncias.md)
- [Dados Pessoais e LGPD no Backend](Dados%20Pessoais%20e%20LGPD%20no%20Backend.md)
- [Checklist de Revisão de Segurança](Checklist%20de%20Revis%C3%A3o%20de%20Seguran%C3%A7a.md)
