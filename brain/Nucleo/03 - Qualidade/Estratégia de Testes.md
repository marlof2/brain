---
title: "Estratégia de Testes"
tipo: guia
status: ativo
quando: "Ao escrever, revisar ou corrigir teste de feature; ao decidir o que merece cobertura de teste; ao investigar teste instável."
tags:
  - qualidade
  - testes
  - factory
  - feature
  - REG-QUA-004
atualizado: 2026-11-29
---

# Estratégia de Testes

> Princípios de teste de uma API independentes de ferramenta. O mapeamento para a ferramenta concreta fica no adaptador da stack; a realidade de um projeto específico fica em `Projeto/`.

## O que merece teste de feature

O teste de feature é o teste mais caro e mais lento do backend — cobre o que só se prova com a aplicação de pé, falando HTTP:

- Fluxo completo de um recurso (criar, editar, excluir, restaurar uma entidade)
- Regra de negócio observável na resposta (unicidade, bloqueio, cálculo)
- Caminho **negado**: sem token, sem ability, dado de outro usuário (REG-SEC-012)
- Erros que o cliente realmente recebe: 401, 403, 404, 422, 500, no formato de erro vigente

Não merece teste de feature o que um teste de unidade cobre melhor e mais rápido: cálculo puro, regra de domínio isolada, formatação. Testes proporcionais ao risco (REG-QUA-001).

## Regra de cobertura — REG-QUA-004

**Funcionalidade nova deve ter verificação no mesmo trabalho.** Executar testes existentes apropriados e criar ou atualizar testes conforme autorização e política local. Se novos testes não estiverem autorizados, documentar critérios, evidências alternativas e lacunas; não afirmar cobertura inexistente. Nunca criar spec duplicado. Vale para código humano ou de IA.

Teste adiado é teste que não acontece: quando o prazo aperta, o que ficou para depois é o primeiro a cair.

## O contrato que o teste fala

O teste de feature fala com a **API**: rota, método, payload, status code, formato da resposta. Esse é o contrato estável — o que não muda por refatoração interna.

- **Payload usa o formato do contrato de entrada**, com os campos reais do recurso.
- **Asserção é sobre a resposta** (status, corpo, formato serializado), não sobre chamada de método interno.
- **Renomear rota ou campo é mudança de contrato**: atualiza-se o spec no mesmo trabalho.

## Factory de dados

Uma factory por domínio, com métodos que expressam a intenção do caso: válido, inválido, e as variações que o teste realmente precisa.

- **Sempre permitir sobrescrita** dos campos, para o teste fixar só o que importa para ele.
- **Nada de dado fixo no spec.** Nome e código fixos colidem entre execuções e entre casos do mesmo arquivo — inclua sufixo aleatório nos campos únicos.
- **Nunca dado real de produção** em fixture ou seed (REG-SEC-011).

## Escrita de spec

- Um caso de teste, uma asserção principal.
- Nome do caso descreve o comportamento esperado, não a mecânica da chamada.
- Preparação completa no início de cada caso: o teste não depende de estado deixado por outro.
- **Isolamento é responsabilidade do arranjo, não do caso.** Estado limpo e conhecido a cada teste — transação com rollback ou banco recriado por suíte.
- O teste passa **de primeira**, sem depender de nova tentativa. Retry existe para instabilidade de infraestrutura, não para esconder condição de corrida.

## Anti-padrões

| Anti-padrão | Por quê | No lugar |
| --- | --- | --- |
| Espera por tempo fixo (`sleep`) | Esconde condição de corrida e torna o teste lento e frágil | Asserção sobre estado observável |
| Teste que depende de outro | Falha em ordem diferente ou em paralelo | Preparação própria |
| Dado fixo no spec | Colide entre execuções | Factory com dado aleatório |
| Funcionalidade sem verificação | A regra de cobertura acima | Verificação no mesmo trabalho; lacuna registrada se o teste novo não for autorizado |
| Spec duplicado ao alterar fluxo | Duas verdades divergem | Atualizar o spec existente |
| Asserção sobre implementação | Quebra em refatoração sem mudança de comportamento | Asserção sobre a resposta da API |

## Comando compartilhado

Só extraia um helper reutilizável quando **três ou mais specs** repetirem o mesmo bloco. Antes disso, o comportamento é parte do caso. Abstração criada cedo demais custa mais para entender do que a repetição que ela evitava.

## Checklist para um teste novo (quando autorizado)

1. Criar ou atualizar a factory do domínio.
2. Escrever o caso no spec de feature, com preparação completa.
3. Cobrir o caminho feliz e o caminho negado (auth/ability).
4. Rodar local e passar de primeira.
5. Se era alteração de fluxo existente: spec existente atualizado, não duplicado.

## Ligado a

- [_Área 03 — Qualidade](_%C3%81rea%2003%20%E2%80%94%20Qualidade.md)
- [Testes de Segurança no Backend](../04%20-%20Seguran%C3%A7a/Testes%20de%20Seguran%C3%A7a%20no%20Backend.md)
- [Spec-Driven Development](../07%20-%20Metodologia/Spec-Driven%20Development.md)
