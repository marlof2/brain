# Catálogo Kiro — Model Routing

Use esta referência com o [roteamento do Brain](../../../../Nucleo/08%20-%20Trabalho%20com%20IA/Model%20Routing.md) ligado. Para cada etapa, confirme o modelo e o esforço atuais quando houver evidência e escolha a menor capacidade suficiente entre os fornecedores que o Kiro oferece à sessão.

## Recomendações por etapa

| Atividade | Candidatos iniciais | Critério de escolha |
| --- | --- | --- |
| Leitura delimitada, classificação, extração ou Markdown de escopo fechado | `claude-haiku-5.5` ou `gpt-5.6-luna`, ambos em `medium` | Haiku para alto volume com contexto curto. Luna para manter um fluxo OpenAI quando ele já atende à tarefa. |
| Implementação rotineira, correção localizada, testes ou revisão curta | `claude-sonnet-5.5` ou `gpt-5.6-terra`, ambos em `medium`. Considere `minimax-m2.5` no esforço que o Kiro oferecer. | Sonnet para um diff delimitado. Terra para implementação guiada por especificação. MiniMax para tarefas bem delimitadas com validação objetiva. |
| Mapeamento entre componentes, especificação existente, hooks ou diagnóstico com várias fontes | `claude-sonnet-5.5` ou `gpt-5.6-terra`, ambos em `high`. Considere `glm-5` no esforço que o Kiro oferecer. | Escolha pela qualidade da evidência já obtida e pelos recursos de que a etapa precisa. GLM-5 é opção para mapeamento ou refatoração entre arquivos quando o contexto cabe no modelo. |
| Arquitetura, revisão difícil, refatoração complexa ou diagnóstico inconclusivo | `claude-opus-5.5` ou `gpt-5.6-sol`, ambos em `high` | Opus para trabalho prolongado com revisão e autoverificação. Sol para planejamento e implementação de muitos passos no terminal. Escalone esforço se a dificuldade justificar. |

1. Filtre os candidatos pela conta, região, política da organização e recursos exigidos pela etapa. O seletor da sessão prevalece sobre esta lista. No CLI, `kiro-cli chat --v3 --list-models --format json` mostra os IDs disponíveis na conta.
2. Entre os modelos capazes, considere contexto necessário, esforço, tempo e custo até encerrar a tarefa. Preserve a seleção atual se ela já for adequada. Os multiplicadores são tarifas relativas ao `auto`, com base 1×. Expresse a comparação como diferença de tarifa e reserve afirmações de custo por tarefa para consumo medido, incluindo tokens e retrabalho. O [KiroBench](https://kiro.dev/blog/kirobench/) mede tarefas próprias e mostra como aumentar esforço pode elevar acertos e consumo.
3. Se a opção inicial faltar, procure alternativas compatíveis na tabela abaixo. Use variantes anteriores de Haiku, Sonnet e Opus quando couberem no contexto e estiverem disponíveis. Use `auto` quando o roteamento nativo do Kiro atender à tarefa. Se a seleção for `auto`, registre esse valor e identifique o modelo que executou o turno apenas quando o cliente o informar.
4. Use previews e modelos experimentais como opções pontuais, segundo disponibilidade e adequação. Um piloto delimitado com aceite verificável ajuda a decidir se vale promovê-los para uso recorrente. Siga a política da organização para modelos marcados pelo Kiro como *Excluded Models*, inclusive Kimi K3. Se o modelo ou esforço da sessão estiver desconhecido, siga a triagem de `brain-fluxo` e confirme quando isso for necessário para recomendar uma mudança.

## Modelos e disponibilidade

Preço inicial e contexto nominal publicados pelo Kiro em 14/12/2026. IDs na tabela foram observados na sonda da conta pelo Kiro CLI 2.35.2, motor V3, sem turno de modelo. A sonda listou 22 modelos e `auto`. Para modelos que não apareceram, confirme o nome e o ID no seletor da conta elegível. A listagem do CLI pode expor outro limite de contexto. A sonda retornou 986 mil tokens para GPT-5.6, 164 mil para DeepSeek 3.2 e 196 mil para MiniMax. Use o limite da sessão ao preparar a entrada e a tabela pública para interpretar a tarifa publicada.

| Modelo | ID observado no CLI | Contexto público | Tarifa inicial | Uso e acesso |
| --- | --- | --- | --- | --- |
| **OpenAI** | | | | |
| GPT 6.2 Astra | — | 1M | 7,2× | Projetos multietapas de alta complexidade. Preview Enterprise nos EUA. |
| GPT 6 Luna | — | 1M | 0,2× | Candidato econômico para piloto delimitado. Preview Enterprise nos EUA. |
| GPT-5.6 Sol | `gpt-5.6-sol` | 1M | 4,4× | Arquitetura, refatoração complexa e tarefas longas no terminal. |
| GPT-5.6 Terra | `gpt-5.6-terra` | 1M | 2,2× | Desenvolvimento em vários passos e implementação de especificações. |
| GPT-5.6 Luna | `gpt-5.6-luna` | 1M | 0,6× | Trabalho repetitivo e de baixa complexidade. |
| **Anthropic** | | | | |
| Claude Fable 5.2 | — | 1M | 6× | Candidato para trabalho longo e difícil. Preview Enterprise nos EUA, com governança. |
| Claude Fable 5.1 | — | 1M | 6× | Candidato para trabalho longo e difícil. Ativo no Enterprise dos EUA, com governança. |
| Claude Opus 5.5 | `claude-opus-5.5` | 1M | 2× | Arquitetura, diagnóstico difícil e revisão de mudanças complexas. |
| Claude Opus 5 | `claude-opus-5` | 1M | 2,2× | Alternativa para trabalho prolongado. |
| Claude Opus 4.8 | `claude-opus-4.8` | 1M | 2,2× | Alternativa para trabalho prolongado. |
| Claude Opus 4.7 | `claude-opus-4.7` | 1M | 2,2× | Alternativa para trabalho prolongado. |
| Claude Opus 4.6 | `claude-opus-4.6` | 1M | 2,2× | Alternativa para diagnóstico e revisão. |
| Claude Opus 4.5 | `claude-opus-4.5` | 200K | 2,2× | Alternativa para problemas complexos com contexto mais curto. |
| Claude Sonnet 5.5 | `claude-sonnet-5.5` | 1M | 1,3× | Correções, testes, revisão e documentação de escopo definido. |
| Claude Sonnet 5 | `claude-sonnet-5` | 1M | 1,3× | Alternativa em implementação por especificação. |
| Claude Sonnet 4.6 | `claude-sonnet-4.6` | 1M | 1,3× | Alternativa em desenvolvimento iterativo. |
| Claude Sonnet 4.5 | `claude-sonnet-4.5` | 200K | 1,3× | Alternativa para implementação delimitada. |
| Claude Sonnet 4.0 | — | 200K | 1,3× | Histórico. Fim de vida em 14/10/2026. Fora das recomendações. |
| Claude Haiku 5.5 | `claude-haiku-5.5` | 1M | 0,06× | Extração, triagem e leitura de alto volume. |
| Claude Haiku 4.5 | `claude-haiku-4.5` | 200K | 0,4× | Alternativa para tarefas rápidas com contexto mais curto. |
| **Outros fornecedores** | | | | |
| Grok 4.7 · xAI | `grok-4.7` | 500K | 2,7× | Experimental nos EUA. Piloto em sessões longas de código e revisão. |
| Kimi K3 · Moonshot AI | — | 1M | 2,4× | Trabalho longo com texto ou imagem. Ativo nos EUA e sujeito à governança Enterprise e às condições de *Excluded Model*. |
| Amazon Ergo · Amazon | `amazon-ergo` | 1M | 1,2× | Experimental. Piloto de engenharia de software. Perfis da UE dependem de acesso Enterprise e roteamento global. |
| GLM-5 · Zhipu AI | `glm-5` | 200K | 0,5× | Ativo nos EUA. Código e mapeamento entre arquivos com escopo que caiba no contexto. |
| DeepSeek 3.2 · DeepSeek | `deepseek-3.2` | 128K | 0,25× | Experimental nos EUA. Piloto para tarefas com várias chamadas a ferramentas. |
| MiniMax M2.5 · MiniMax | `minimax-m2.5` | 200K | 0,25× | Ativo. Alternativa econômica para implementação e revisão com aceite verificável. |
| MiniMax M2.1 · MiniMax | `minimax-m2.1` | 200K | 0,15× | Experimental. Piloto para interface ou código em várias linguagens. |
| Qwen3 Coder Next · Alibaba | `qwen3-coder-next` | 256K | 0,05× | Experimental. Piloto econômico para código iterativo com verificações locais. |

**Faixas de tarifa.** Acima de 272K tokens, a tarifa dos GPT da tabela dobra. No Haiku 5.5, passa a 0,3× acima de 100K. No Grok 4.7, passa a 5,4× acima de 200K. Os valores da tabela são a primeira faixa de cada modelo.

## Seleção e retomada

- CLI: use `/model` para ver as opções da sessão. Por exemplo, `/model claude-sonnet-5.5` seguido de `/effort high` escolhe modelo e esforço separadamente. Para abrir uma nova sessão com essa combinação, use `kiro-cli chat --v3 --model claude-sonnet-5.5 --effort high`.
- IDE: selecione o modelo no painel de chat e ajuste **Effort** quando disponível. Web: use os seletores que a sessão oferecer. Os ajustes valem para as próximas mensagens.
- Os níveis aceitos dependem do modelo e da superfície. Se o seletor oferecer apenas o comportamento padrão, use `padrão do Kiro (sem ajuste disponível)` no campo de raciocínio recomendado ao indicar esse modelo. Se os níveis ainda não foram confirmados, indique que o esforço está a confirmar no seletor. Os hooks v1 do Brain no Kiro não fornecem modelo e esforço efetivos de forma verificável. Use evidência da sessão ou confirmação do usuário.
- Recomendar uma troca de modelo ou só de esforço encerra o turno com o bloco de `brain-fluxo`. Preencha os campos de modelo com o ID ou nome do modelo e informe o esforço no campo de raciocínio. Para alterar só o esforço, repita o mesmo ID nos dois campos de modelo. A pessoa aplica o ajuste ou autoriza a configuração atual. Se o Kiro indicar fallback no turno, considere a seleção e o modelo que respondeu como informações distintas.

Fontes oficiais verificadas em 14/12/2026. [Catálogo, contexto e tarifas](https://kiro.dev/docs/models/) · [Acesso, ciclo de vida e condições dos modelos](https://kiro.dev/docs/models/available-models/) · [Esforço](https://kiro.dev/docs/models/effort/) · [Comandos da sessão](https://kiro.dev/docs/cli/reference/slash-commands/).
