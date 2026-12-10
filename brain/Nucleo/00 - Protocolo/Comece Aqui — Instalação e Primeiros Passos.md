---
title: "Comece Aqui — Instalação e Primeiros Passos"
tipo: protocolo
status: ativo
quando: "Primeira vez que você recebe este brain. Explica o que ele é, como instalá-lo num projeto e por onde começar a ler."
tags:
  - protocolo
  - instalação
  - onboarding
  - começar
atualizado: 2026-12-09
---

# Instalação e primeiros passos

O brain mantém conhecimento versionado para pessoas e agentes. Código informa o
que existe; especificações registram comportamento exigido e decisões explicam
por quê. Scripts não aprovam requisitos.

Os procedimentos são skills conduzidas pelo próprio agente de IA:

| Skill | Quando |
| --- | --- |
| `brain-setup` | Instalar o Brain, adotar um cliente de IA, diagnosticar ou reparar hooks e integrações. |
| `brain-update` | Atualizar a base de um projeto existente a partir do Git. |
| `brain-init` | Inicializar a camada de Projeto, em projeto novo ou existente. |
| `brain-audit` | Revisar o conhecimento de um projeto em andamento contra o código. |

Para instalar pela primeira vez, peça ao agente que siga o README do
[repositório oficial do Brain](https://gitlab.saude.ba.gov.br/ndia/brain).
O setup pergunta se você quer abrir `brain/` no Obsidian. As mesmas notas
funcionam em Markdown com ou sem o aplicativo. Após a instalação, o
`AGENTS.md` orienta a leitura das skills em `brain/skills/`.

Para um projeto com OpenAPI, consulte [Instalar MCP de Contrato](Instalar%20MCP%20de%20Contrato.md)
se quiser oferecer consultas ao contrato da API no cliente de IA.

Garantias que valem para qualquer instalação:

- Não apagar conhecimento de um projeto existente para reinstalar o brain.
- A máquina exige Git, shell POSIX e Node 20 ou superior no host. Não presuma
  framework, banco ou ferramenta de testes por causa de um exemplo.
- Invocação direta de um hook não prova disparo automático, e falha silenciosa
  não é validação. Sem hooks, o fallback é manual.
- Não carregar toda a base: recuperar conteúdo sob demanda pelo índice.

Modelo de cópia e versões em [Protocolo de Cópia](Protocolo%20de%20C%C3%B3pia%20para%20Novo%20Projeto.md);
princípio da engenharia reversa em [Mapeamento](Mapeamento%20de%20Projeto%20Existente.md);
consulta em [Como Usar](Como%20Usar%20Este%20Brain.md) e manutenção em
[Máquina do Brain](M%C3%A1quina%20do%20Brain%20%E2%80%94%20Hooks%20e%20%C3%8Dndice.md).
