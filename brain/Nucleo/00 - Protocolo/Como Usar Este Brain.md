---
title: "Como Usar Este Brain"
tipo: protocolo
status: ativo
quando: "Ao definir precedência e resolver divergências entre requisitos e fatos observados."
tags:
  - protocolo
  - precedência
atualizado: 2026-11-29
---

# Como Usar Este Brain

> A nota mais importante do brain. Define quem manda quando duas fontes discordam.

## O que este brain é

Base de conhecimento e regras de engenharia **backend (API)**, versionada junto com o código, consultada por pessoas e por agentes de IA antes de implementar.

**O que ele não é:** não é documentação da API (isso é o Postman/Swagger), não é changelog, não é anotação de reunião, e não é substituto do código. O código é a verdade sobre o que existe; o brain é a verdade sobre **como as coisas devem ser feitas e por quê**.

## Precedência — a regra que resolve conflito

Instruções da sessão e do usuário e a adaptação explícita do projeto governam
a aplicação desta orientação. Quando fontes documentais discordam, diferencie
restrições instaladas, comportamento observado e requisito desejado:

1. **Restrição legal ou contratual** — LGPD, contrato de cliente, exigência de auditoria.
2. **O repositório real** — manifesto de dependências, lockfile, configurações, código já escrito, versões efetivamente instaladas.
3. **`Projeto/`** — as decisões tomadas neste projeto (ADR, especificação de recurso).
4. **`Nucleo/`** — a base geral.

**Divergência deve ser exposta com sua fonte.** Código e manifestos provam o que
existe e quais versões estão instaladas; não aprovam por si mesmos o comportamento.
Uma especificação aprovada define o resultado exigido e pode revelar defeito no
código. Resolva decisões rotineiras dentro do escopo autorizado; pergunte somente
quando realmente faltar requisito ou autorização. Não aplicar exemplo genérico
às cegas nem atualizar requisitos para esconder defeito.

Divergência que se repete é sinal de que o brain está desatualizado. Corrija o brain.

## Como consultar

**Etapa 0 — triagem.** Compreender o pedido, verificar conflitos e deixar premissas
relevantes explícitas, proporcionalmente ao impacto. Não exigir confirmação
repetida do que já foi autorizado. Detalhe da triagem em [RPI — Research-Plan-Implement](../07%20-%20Metodologia/RPI%20%E2%80%94%20Research-Plan-Implement.md);
classificação e etapas em [Workflows por Risco](../07%20-%20Metodologia/Workflows%20por%20Risco.md).

**Depois da triagem:**

1. Ler o [MANIFESTO](../../MANIFESTO.md) para saber o que existe.
2. Abrir as notas cujo campo `quando:` bate com o pedido.
3. Se o pedido é sobre um recurso/endpoint específico, a nota dele em `Projeto/Especificações/` é a fonte de verdade — mais específica que qualquer coisa no Núcleo.
4. Inspecionar o repositório real antes de afirmar qualquer coisa sobre ele.
5. Ao aplicar uma regra, **citar o código** (`REG-SEC-003`) na resposta.

**Nunca** responder a partir da lembrança do que o brain dizia. As notas mudam.

## Como escrever no brain

- **Uma nota, um assunto.** Se precisa de dois títulos no plural, são duas notas.
- **Frontmatter obrigatório**, com `quando:` preenchido — é o que decide se a nota é encontrada.
- **Sem duplicação.** A regra mora em um lugar; os outros apontam com links Markdown relativos. Regra duplicada diverge.
- **Toda regra tem um porquê.** Regra sem justificativa é ignorada na primeira pressão de prazo.
- **Nada de segredo, credencial ou dado pessoal real** em nota alguma — o brain é versionado e copiado (REG-SEC-008, REG-SEC-011).

## O que vai para qual camada

Pergunta única: **"isso continuaria verdadeiro em outro projeto?"**

| Sim | Não |
| --- | --- |
| "Toda entrada de API é validada por contrato antes do uso" | "Nosso login emite bearer token do Sanctum" |
| "Rota protegida verifica a ability exigida" | "A rota de usuários exige `users.index`" |
| "Dependência entra por decisão" | "Escolhemos Sanctum em vez de Passport" |
| → `Nucleo/` | → `Projeto/` |

Na dúvida, comece em `Projeto/`. Promover para o Núcleo depois é fácil; retirar do Núcleo o que era específico de um projeto exige descobrir quantos projetos já copiaram.

## Ligado a

- [MANIFESTO](../../MANIFESTO.md)
- [Protocolo de Cópia para Novo Projeto](Protocolo%20de%20C%C3%B3pia%20para%20Novo%20Projeto.md)
