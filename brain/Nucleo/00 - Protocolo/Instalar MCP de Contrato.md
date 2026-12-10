---
title: "Instalar MCP de Contrato"
tipo: protocolo
status: ativo
quando: "Ao configurar um MCP local para consultar o contrato OpenAPI da API do projeto."
tags:
  - mcp
  - openapi
  - contrato
  - instalação
atualizado: 2026-12-09
---

# Instalar MCP de Contrato

O Brain inclui um gerador opcional para criar `mcp/` na raiz do projeto.
O servidor é local, usa stdio e consulta a especificação OpenAPI e os
documentos configurados. É útil quando um agente, como o do front-end,
precisa consultar um endpoint sem carregar a especificação inteira.
Para mudar o contrato, revise a spec, as notas do projeto e o código que a
sustenta. [Economia de Contexto](../08%20-%20Trabalho%20com%20IA/Economia%20de%20Contexto.md)

## Gerar e validar

Use Git, Node.js 20 ou superior, npm e uma spec OpenAPI do projeto em JSON ou
YAML. Confirme a fonte do contrato com a equipe. Quando não houver uma spec,
identifique primeiro como exportá-la a partir do código.

Execute o gerador na raiz do projeto com os caminhos dos documentos escolhidos.

```sh
node brain/skills/brain-setup/scripts/gerar-mcp.cjs \
  --openapi docs/openapi.json \
  --regras docs/regras-de-negocio.md \
  --auth docs/autenticacao.md
```

| Opção | Uso |
| --- | --- |
| `--openapi` | Caminho da spec, com padrão `docs/openapi.json`. |
| `--regras` e `--auth` | Documentos Markdown opcionais de regras e autenticação. |
| `--destino` | Diretório novo dentro do projeto, com padrão `mcp`. Um destino existente é preservado. |
| `--nome` | Nome do servidor, com padrão `<projeto>-mcp`. |

Os caminhos dos documentos são relativos à raiz do projeto. O gerador
incorpora esses valores como padrões. Para ajustes locais, use as variáveis
`OPENAPI_FILE`, `BUSINESS_RULES_FILE` e `AUTH_CONTRACT_FILE` no ambiente ou em
`mcp/.env`, conforme o `.env.example`. O ambiente tem prioridade.

No diretório gerado, instale as dependências, compile e teste.

```sh
npm install
npm audit
npm run build
npm run smoke
```

O smoke test inicia o servidor stdio e verifica as cinco ferramentas e os
limites de leitura. Versione o código gerado, as configurações de exemplo e
o `package-lock.json`. Use `npm ci` para reproduzir a instalação. Mantenha
`.env`, `dist/` e `node_modules/` fora do Git.
[Cadeia de Suprimentos e Dependências](../04%20-%20Seguran%C3%A7a/Cadeia%20de%20Suprimentos%20e%20Depend%C3%AAncias.md)

## Registrar no cliente de IA

Cadastre um servidor stdio no cliente que vai consultar a API. Use o comando
`node` e passe o caminho absoluto do `dist/index.js` gerado como argumento.
Clientes que usam `mcpServers` em JSON aceitam esta estrutura.

```json
{
  "mcpServers": {
    "contrato-api": {
      "command": "node",
      "args": ["/caminho/absoluto/do/projeto/mcp/dist/index.js"]
    }
  }
}
```

Abra uma nova sessão e peça uma chamada a `list_endpoints`. Confirme se a
resposta apresenta as rotas da spec escolhida. A API pode permanecer desligada
durante a consulta ao contrato.
[Transporte stdio do SDK MCP](https://ts.sdk.modelcontextprotocol.io/server#stdio)

| Ferramenta | Consulta |
| --- | --- |
| `list_endpoints` | Lista método, caminho e resumo. Aceita filtros por tag ou texto. |
| `get_endpoint` | Exibe parâmetros, corpo, respostas e schemas de um método e caminho. |
| `search_api` | Busca na spec por texto, caminho, tag ou identificador da operação. |
| `get_business_rules` | Lê o documento de regras de negócio opcional. |
| `get_auth_contract` | Lê o documento de autenticação opcional e identifica rotas de autenticação na spec. |

## Manutenção e limites

- Use documentos do próprio projeto apropriados para o agente. O servidor
  confina a leitura à raiz, inclusive ao resolver links simbólicos, e rejeita
  servir `.env*` como documento. Mantenha segredos fora dos documentos.
  [Segredos e Configuração](../04%20-%20Seguran%C3%A7a/Segredos%20e%20Configura%C3%A7%C3%A3o.md)
- Ao mudar uma rota ou resposta, regenere a spec e revise as notas de
  contrato. O servidor atualiza o cache quando o arquivo muda. Se mudar os
  caminhos configurados, reinicie o cliente.
- A pasta gerada pertence ao projeto. Ao atualizar o Brain, compare a pasta
  existente com uma geração em outro destino e preserve as adaptações locais.
- O ponto de extensão `src/data-tools.ts` fica vazio por padrão. Para
  consultar dados da API, defina e aprove o ambiente, os recursos e o escopo
  de acesso no projeto. Use rotas `GET`, credencial de consulta, campos
  permitidos, paginação limitada e dados fictícios ou anonimizados nos testes.
  [Dados Pessoais e LGPD](../04%20-%20Seguran%C3%A7a/Dados%20Pessoais%20e%20LGPD%20no%20Backend.md)

Procedimento e gerador adaptados do MCP de contrato do Cofre da HGE-API.
