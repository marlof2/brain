---
title: "Máquina do Brain — Hooks e Índice"
tipo: protocolo
status: ativo
quando: "Ao ligar o brain num projeto, diagnosticar hook que não dispara, ajustar o orçamento de contexto, ou entender por que uma nota foi (ou não foi) injetada."
tags:
  - protocolo
  - hooks
  - índice
  - máquina
atualizado: 2026-11-22
---

# Máquina do brain

A máquina mantém estrutura; agentes mantêm significado. Conhecimento deve
continuar legível sem plugin, daemon ou infraestrutura de busca adicional.

## Responsabilidades reutilizáveis

| Mecanismo | Responsabilidade e limite |
| --- | --- |
| Leitura de notas/frontmatter | Descoberta por título, quando, maturidade e fontes |
| Índice | Navegação derivada, sem duplicar contratos |
| Inventário | Levantamento heurístico; não é cobertura funcional nem requisito |
| Verificação | Links e metadados; não certifica prosa ou aplicação |
| Hashes de nota/fontes | Detectar alteração posterior; não significam aprovação |
| Hooks | Acionar consulta/manutenção quando suportados pelo cliente |

Os nomes de eventos, esquemas JSON, comandos e necessidade de confiança pertencem
à configuração de cada cliente/projeto e precisam de documentação oficial atual.
Não copiar uma configuração Kiro, Claude, Codex ou Devin como se fosse universal.
Manter somente adaptadores com consumidor configurado ou compatibilidade comprovada;
o Git preserva implementações retiradas sem deixá-las na máquina ativa.

## Organização da máquina

`brain.sh` é a única entrada pública; os utilitários de `_bin/` ficam por papel:

| Pasta | Conteúdo |
| --- | --- |
| `comandos/` | Ações do `brain.sh` (manutenção, verificação, harness, classificação de risco, nova especificação e ADR) e a avaliação de piloto, executada direto. |
| `geradores/` | Derivados regenerados pela manutenção: índice e inventário. |
| `hooks/` | Adaptador dos eventos dos clientes de IA. |
| `lib/` | Funções compartilhadas. |
| `testes/` | Contratos executados pelo `harness`. |

Utilitário novo entra na pasta do seu papel; teste nunca fica ao lado do código.

## Contexto mínimo

No início, fornecer identificação, precedência e localização das fontes. No pedido,
recuperar caminhos e descrições relevantes; abrir trechos/nota apenas quando úteis.
Evitar mapas completos, duplicações e reinjeção do mesmo conteúdo inalterado.
Resetar recomendações após compactação quando o cliente perder contexto.

Metadados devem discriminar o domínio. Não recuperar uma nota só porque contém
uma palavra genérica do projeto. Empates e ausência de correspondência exigem
fallback ao índice, sem inventar relevância. Cortes por tamanho devem preservar
caminho para o restante e não apresentar trecho truncado como contrato completo.

## Execução segura e idempotente

Usar comandos explícitos, timeout e locks com prazo; manutenção concorrente deve
compartilhar proteção também entre chamadas manuais. Escrita atômica evita arquivos
parciais; lock evita perda de atualização. Reescrever gerados somente se mudarem.
Cache deve considerar entradas reais e versão do gerador e ser reproduzível.
Não executar o inventário completo a cada consulta trivial.

Falhas de infraestrutura geram aviso e alternativa manual. Encerramento não deve
entrar em loop de continuação. Pendências herdadas são reportadas, preservando
trabalho alheio. Tocar qualquer Markdown não resolve deriva de conteúdo.

## Medição

Medir caracteres, estimativa de tokens claramente identificada, caminhos sugeridos,
frequência dos eventos, duração, falhas e repetições evitadas. Sugestão de caminho
não comprova leitura. Não guardar prompts, transcrições, segredos ou dados pessoais
para medir operação. Limitar retenção e volume do registro operacional.
Comparar pedidos equivalentes antes/depois; não afirmar economia sem evidência.

[Economia de Contexto](../08%20-%20Trabalho%20com%20IA/Economia%20de%20Contexto.md) ·
[Mapeamento](Mapeamento%20de%20Projeto%20Existente.md)
