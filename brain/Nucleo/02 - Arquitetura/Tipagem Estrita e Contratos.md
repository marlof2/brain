---
title: "Tipagem Estrita e Contratos"
tipo: guia
status: ativo
quando: "Ao definir tipo, modelar contrato de entrada/saída, ou quando aparecer um escape de tipagem (mixed, cast, anotação mentirosa)."
tags:
  - tipagem
  - contratos
  - mixed
  - cast
  - estrito
  - REG-COD-001
atualizado: 2026-11-29
---

# Tipagem Estrita e Contratos

> **REG-COD-001 — Tipagem estrita, sem escape no limite de dados.**

A configuração concreta (strict types, análise estática) fica no adaptador da stack; aqui está o que vale independente da ferramenta.

## Por que estrito

Tipagem frouxa não é ausência de verificação: é verificação **adiada para produção**. O tipo declarado vira uma promessa que ninguém checa, e o erro aparece longe da origem — quando o dado errado já se espalhou.

O limite de dados é onde isso mais dói: entrada de request, retorno de banco, payload de API externa, retorno de biblioteca sem tipos.

## Princípios

**Dado não confiável entra como desconhecido**, não como o tipo que você espera. Ele só ganha tipo depois de ser validado. Declarar o tipo esperado sem validar é ficção — o tipo avisa, o dado real não obedece.

**O contrato de entrada é declarado e único.** O ponto de entrada usa somente o dado validado; não relê a entrada bruta nem acessa campo fora do contrato. Validação declarada em dois lugares diverge em silêncio.

**O contrato de saída é a serialização.** A serialização declara o formato; o banco não vaza colunas cruas para a API (REG-ARQ-001).

**Cast só depois de validação.** Forçar o tipo é dizer à linguagem para parar de ajudar. Aceitável apenas quando algo em tempo de execução já garantiu a forma — como a conversão de atributo declarada no modelo.

**Modelo não depende do transporte.** Se o domínio importa request, serialização ou middleware, a fronteira foi violada (REG-ARQ-001).

## Os escapes

| Escape | O que ele diz | Quando é aceitável |
| --- | --- | --- |
| Tipo genérico (`mixed`, `any`) ou ausência de tipo | "pare de verificar" | Raramente; limite de dado que ainda não foi validado |
| Conversão forçada de tipo | "eu sei melhor que você" | Depois de validação explícita |
| Anotação de tipo sem garantia | "confie que existe" | Quando uma verificação anterior garante, no mesmo escopo |
| Supressão de análise estática | "esconda o erro" | Nunca sem comentário explicando a causa e um plano |

Nenhum é proibido em absoluto. Todos exigem justificativa no código. **SQL cru com valor concatenado é achado de segurança**, não só de estilo: apaga a verificação que impediria injeção de SQL (REG-SEC-001).

## Contrato explícito nos limites

Todo ponto onde o dado atravessa uma fronteira tem contrato declarado:

- **Request** — contrato de entrada com regras e mensagens no idioma do usuário; o que não está no contrato não existe
- **Response** — serialização com formato declarado
- **Banco** — construtor de consultas com binding; conversão de atributo no modelo; SQL cru só com valores fixos
- **Módulo** — classes e interfaces públicas; o resto é detalhe interno

Erro de contrato deve aparecer **no limite**, com mensagem que nomeia a operação. Erro que aparece três camadas adiante custa uma sessão de depuração para achar a origem.

## Ligado a

- [Camadas e Fronteiras](Camadas%20e%20Fronteiras.md)
- [Requisições, CORS e CSRF](../04%20-%20Seguran%C3%A7a/Requisi%C3%A7%C3%B5es%2C%20CORS%20e%20CSRF.md)
- [Nomenclatura de Domínio](Nomenclatura%20de%20Dom%C3%ADnio.md)
