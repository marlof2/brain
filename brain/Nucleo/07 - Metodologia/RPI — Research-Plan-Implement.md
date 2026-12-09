---
title: "RPI — Research-Plan-Implement"
tipo: nucleo
status: ativo
quando: "Em toda solicitação não trivial. Define o ciclo obrigatório antes de escrever código: pesquisar, planejar, implementar."
tags:
  - metodologia
  - rpi
  - processo
  - ciclo
atualizado: 2026-12-07
---

# RPI — Research-Plan-Implement

> Ciclo de investigação, planejamento e implementação para mudanças não triviais. A extensão de cada etapa e o caminho de investigação em leitura vêm dos [Workflows por Risco](Workflows%20por%20Risco.md).

## Consulta obrigatória antes de qualquer etapa

Consulte a especificação, as regras compartilhadas, o design técnico ou os
ADRs que possam afetar a tarefa. O índice orienta a seleção dessas fontes.

**Repositório real** — manifesto de dependências, lockfile e código — é fonte do estado observado, não aprovação de comportamento. Requisitos aprovados definem o exigido. Conflito é para ser **exposto**, nunca resolvido por suposição. Ver [Como Usar Este Brain](../00%20-%20Protocolo/Como%20Usar%20Este%20Brain.md).

## 0. Triagem — antes de tudo

Todo pedido passa por três movimentos antes de virar trabalho. É a etapa mais barata do ciclo e a que evita o retrabalho mais caro: implementar corretamente a coisa errada.

### 0.1 Registrar o pedido literal

Use o pedido na conversa para conferir objetivo, restrições e aceite. Em uma
retomada, mantenha um resumo das decisões e aprovações na especificação pertinente
ou na compactação do cliente.

### 0.2 Verificar conflito

Confronte o pedido com as quatro fontes, **nesta ordem de autoridade**:

| Fonte | Pergunta |
| --- | --- |
| Restrição legal ou contratual | O pedido viola LGPD, contrato, exigência de auditoria? |
| Repositório real | A versão instalada, o código existente ou a configuração contradizem o pedido? |
| `Projeto/` | Existe ADR ou especificação que decide o contrário? |
| `Nucleo/` | Alguma regra REG é contrariada? |

**Conflito encontrado é exposto, nunca resolvido por conta própria.** Nomeie a fonte e o código da regra: *"o pedido pede X; o ADR-002 decidiu Y; como você quer proceder?"*.

Isso vale inclusive quando o pedido é bom e o conflito é com uma regra desatualizada — nesse caso o que muda é a regra, e a mudança fica registrada. O que não pode acontecer é a regra ser contrariada em silêncio.

### 0.3 Reformular o pedido

Devolva o pedido reescrito de forma precisa, **visível para quem pediu**:

- ambiguidade resolvida por escolha explícita, não por adivinhação;
- premissas declaradas;
- escopo delimitado — o que **não** será feito, quando isso não for óbvio;
- critério de pronto, quando o pedido não trouxer um.

**A reformulação é exibida, não aplicada em silêncio.** Melhorar o pedido e agir sobre a própria interpretação sem mostrar é decidir pelo outro; exibir devolve a ele a chance de corrigir antes que custe código.

### Quanto da triagem aparece na resposta

A classificação do fluxo e as etapas exigidas vêm de [Workflows por Risco](Workflows%20por%20Risco.md); esta seção trata só da comunicação. A verificação de conflito (0.2) acontece **sempre** — custa olhar o brain e o repositório. O que escala é o que aparece na resposta:

| Pedido | O que exibir |
| --- | --- |
| Trivial, sem ambiguidade ("continue", "rode os testes") | Nada; siga direto |
| Claro, com escopo definido | Uma frase de entendimento |
| Ambíguo, arriscado ou conflitante | Triagem completa, e **pare** para confirmar |

Triagem completa num pedido trivial é cerimônia vazia — e cerimônia vazia treina quem lê a ignorá-la, justamente quando ela importaria.

## 1. Research — pesquisar

- Reler a especificação e o design técnico relevantes ao pedido.
- **Inspecionar o código que já existe.** Não assumir a partir da memória: o repositório é a verdade sobre o que existe.
- Levantar comportamento atual, dados envolvidos, restrições, casos-limite.
- Identificar o que o pedido **não** diz — a ambiguidade descoberta aqui custa uma pergunta; descoberta na etapa 3 custa retrabalho.

Sinal de que esta etapa foi pulada: a implementação surpreende quem pediu.

## 2. Plan — planejar

- Descrever a abordagem escolhida **e as alternativas consideradas**, com o motivo de cada descarte.
- Avaliar impacto nas fronteiras de arquitetura (REG-ARQ-001) e na política de dependências.
- Passar pelo **gate de segurança, privacidade e desempenho** (abaixo).
- Quando a decisão for estrutural ou não óbvia, **registrar um ADR antes de implementar**, com [Template — ADR](../_Templates/ADR.md).

O plano existe para ser contestado antes de virar código. Plano que aparece junto com a implementação não é plano, é justificativa.

### Gate de segurança, privacidade e desempenho

Estruturado como a triagem: **a checagem acontece sempre porque é barata; a validação profunda é acionada por gatilho.** Segurança e privacidade são requisitos, não opcionais (REG-QUA-002) — o que é condicional é a profundidade, nunca a existência.

**Checagem rápida — em toda feature, três perguntas:**

1. Entra, sai ou é serializado algum **dado de usuário**?
2. Envolve **sessão, permissão ou identidade**?
3. Acrescenta **dependência, script de terceiro ou chamada de rede** nova?

Todas "não" → registre isso em uma linha e siga. Qualquer "sim" → validação profunda na frente correspondente.

**Gatilhos de validação profunda de segurança:**

| Gatilho | O que validar |
| --- | --- |
| Campo livre em query ou filtro | REG-SEC-001 — binding, nunca concatenação |
| Login, logout, sessão, token, reset de senha | REG-SEC-003 — hash, expiração, revogação, throttle |
| Rota nova ou permissão nova | REG-SEC-004 — ability no middleware; teste do caminho negado |
| Persistência nova (tabela, cache, arquivo) | REG-SEC-005 — o que é gravado e onde; auditoria |
| Endpoint ou contrato novo | REG-SEC-006 — contrato de entrada no limite; CORS/CSRF conforme o caso |
| Dependência nova | REG-SEC-007 — decisão registrada, auditoria, lockfile |
| Variável de ambiente, deploy ou Docker | REG-SEC-008 — nada de segredo no repositório, na imagem ou no log |
| Dado pessoal, mesmo que só retornado | REG-SEC-011 — minimização na serialização, no log e na URL |

Fechar com [Checklist de Revisão de Segurança](../04%20-%20Seguran%C3%A7a/Checklist%20de%20Revis%C3%A3o%20de%20Seguran%C3%A7a.md) na seção "por funcionalidade".

**Gatilhos de validação de desempenho** — aqui "caso necessário" está certo, porque REG-QUA-003 proíbe otimizar sem medir:

| Gatilho | O que medir |
| --- | --- |
| Lista que pode passar de algumas centenas de itens | N+1, paginação real, índices no banco da aplicação |
| Endpoint novo | Custo de consulta por request; coluna carregada que a resposta não usa |
| Filtro ou busca nova | consulta e plano no banco da aplicação com volume realista |
| Integração nova | Latência e timeout com o serviço real |

Sem gatilho, **não otimize** — registre que não havia motivo. Otimização sem medida acrescenta complexidade e remove clareza em troca de nada.

Nos endpoints que retornam dados pessoais, confira a minimização na resposta
conforme REG-SEC-011 e o adaptador da stack.

## 3. Implement — implementar

- Codificar seguindo as convenções do projeto e a tipagem estrita (REG-COD-001), com nomes de domínio em inglês (REG-COD-002).
- Verificar critérios proporcionalmente ao risco (REG-QUA-001) e executar os testes existentes. Teste novo segue REG-QUA-004; lacunas ficam registradas.
- **Atualizar o brain quando o comportamento mudar**: especificação de recurso, regra de domínio ou ADR.
- Verificar antes de declarar pronto. Afirmar que algo funciona sem ter rodado é o defeito mais caro deste ciclo.

## 4. Verify, Review e Learn

Conferir diff e critérios contra domínio/spec; executar verificações autorizadas, registrar resultado e limites. Consolidar conhecimento na nota vigente e propor melhorias recorrentes conforme [Avaliação e Aprendizado](../08%20-%20Trabalho%20com%20IA/Avalia%C3%A7%C3%A3o%20e%20Aprendizado.md).

## Registro proporcional

Use [Workflows por Risco](Workflows%20por%20Risco.md). A checagem de conflito vale em qualquer pedido. Em trabalho complexo, use o quadro na seção de execução da [especificação vigente](../_Templates/Especificacao.md) ou em registro temporário quando a divisão ajudar.

| Etapa | O que registrar |
| --- | --- |
| Triagem | Pedido original, conflitos com regras e repositório, reformulação, premissas, escopo, autorização e decisões pendentes. |
| Pesquisa | Documentos e código consultados, comportamento observado, restrições, casos-limite e ambiguidades. |
| Plano | Abordagem, alternativas e motivo do descarte, impactos em arquitetura, segurança, privacidade e desempenho, necessidade de ADR. |
| Execução e verificação | Arquivos alterados, verificações executadas e resultados, lacunas, fontes do Brain atualizadas e pendências. |

## Ligado a

- [Spec-Driven Development](Spec-Driven%20Development.md)
- [Como Usar Este Brain](../00%20-%20Protocolo/Como%20Usar%20Este%20Brain.md)
