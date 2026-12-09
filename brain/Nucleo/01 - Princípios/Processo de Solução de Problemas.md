---
title: "Processo de Solução de Problemas"
tipo: guia
status: ativo
quando: "Ao investigar bug, falha de teste ou comportamento inesperado. Define o que fazer antes de propor correção."
tags:
  - debug
  - causa-raiz
  - investigação
  - REG-GER-001
  - REG-GER-002
atualizado: 2026-11-29
---

# Processo de Solução de Problemas

## REG-GER-001 — Entender antes de implementar

Antes de escrever qualquer linha, registre:

- comportamento **atual** e comportamento **esperado**, separados;
- passos de reprodução, com dados concretos;
- quem é afetado e com que frequência;
- restrições: versões instaladas, banco, ambiente, configuração e prazo;
- critérios de aceite e casos-limite.

Não dá para corrigir o que não se sabe reproduzir. Correção proposta sem reprodução é palpite — às vezes acerta, e é aí que o problema volta em outro lugar.

## REG-GER-002 — Corrigir a causa raiz

```mermaid
flowchart TD
 A[Reproduzir] --> B[Reduzir o caso]
 B --> C[Coletar evidências]
 C --> D[Formular hipóteses]
 D --> E[Testar uma variável por vez]
 E --> F[Corrigir a causa]
 F --> G[Teste de regressão]
```

**Reduzir o caso** é o passo mais pulado e o de maior retorno: remova tudo que não é necessário para o problema aparecer. Um teste mínimo que reproduz a falha geralmente revela a causa sozinho.

**Uma variável por vez.** Mudar três coisas e ver o erro sumir não diz qual delas resolveu — e as outras duas viram dívida que ninguém consegue justificar depois.

**Bug corrigido merece teste de regressão.** Sem ele, a correção sobrevive até a próxima refatoração (REG-QUA-001, que define a ressalva da política local).

## Remendos que escondem a causa

Nenhum destes é proibido em absoluto; todos exigem explicar a causa antes de serem aceitos. Aplicados sem explicação, são o sintoma sendo escondido:

| Remendo | O que costuma esconder |
| --- | --- |
| Espera por tempo (`sleep`, timeout) | Condição de corrida ou ordem de inicialização |
| Reiniciar o serviço / limpar cache | Estado ou configuração que não foi sincronizada |
| Consulta extra em loop (N+1) | Carregamento relacional mal planejado |
| Tipo genérico, conversão forçada, anotação de tipo sem garantia | Contrato que não corresponde ao dado real |
| Duplicar dado/estado | Fonte de verdade mal definida |
| `try/catch` vazio | Falha real que continua acontecendo, invisível |
| Desligar validação para "passar" | Entrada que nunca foi realmente tratada |

## Ferramentas esperadas

- Logs da aplicação e ferramentas de inspeção configuradas no projeto
- Console interativo da stack para explorar estado e reproduzir caso mínimo
- Teste automatizado reduzido ao caso mínimo, com o runner configurado no projeto
- Consultas no banco real da aplicação: log de queries, plano de execução, índices
- Depurador com breakpoints quando o fluxo não está claro
- Ambiente e configuração: variáveis de ambiente, cache de configuração, contêineres, versões instaladas

Os nomes concretos dessas ferramentas na stack ficam no adaptador.

## Ligado a

- [Princípios de Engenharia](Princ%C3%ADpios%20de%20Engenharia.md)
- [Qualidade Backend](../03%20-%20Qualidade/Qualidade%20Backend.md)
- [RPI — Research-Plan-Implement](../07%20-%20Metodologia/RPI%20%E2%80%94%20Research-Plan-Implement.md)
