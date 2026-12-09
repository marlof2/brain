---
title: "Princípios de Engenharia"
tipo: nucleo
status: ativo
quando: "Ao decidir entre duas abordagens defensáveis, ou ao justificar por que uma solução foi preferida. Camada mais estável do brain."
tags:
  - princípios
  - fundamentos
atualizado: 2026-09-08
---

# Princípios de Engenharia

> Os dez princípios que governam o resto do brain. Quando duas regras específicas parecem conflitar, decide-se por aqui.

1. **Clareza antes de esperteza.** Código é lido muito mais vezes do que é escrito. Solução engenhosa que exige explicação é dívida.
2. **Causa raiz antes de remendo.** Ver [Processo de Solução de Problemas](Processo%20de%20Solu%C3%A7%C3%A3o%20de%20Problemas.md).
3. **Contratos explícitos nos limites.** Onde o dado entra ou sai — request, response, banco, fila, módulo vizinho — o formato é declarado e validado. Ver [Tipagem Estrita e Contratos](../02%20-%20Arquitetura/Tipagem%20Estrita%20e%20Contratos.md).
4. **Estado mínimo e previsível.** Todo estado a mais é uma cópia que pode divergir. Derive em vez de duplicar.
5. **Efeitos colaterais isolados.** Rede, banco, fila e relógio ficam nas bordas; o miolo é previsível e testável sem simulação.
6. **Falhas fazem parte do fluxo.** Sucesso, erro, parcial e ausência de dado são estados de primeira classe, desenhados junto com o caminho feliz — não tratados depois.
7. **Segurança, privacidade e desempenho são requisitos.** Não são fase final nem "quando sobrar tempo" (REG-QUA-002).
8. **Medição supera opinião.** Otimização sem medida é adivinhação com custo (REG-QUA-003).
9. **Abstração nasce de repetição real.** Três ocorrências, não duas hipóteses. Abstração prematura custa mais para desfazer do que a duplicação que ela evitava.
10. **O stack é ferramenta estratégica.** Conhecer o que o framework já entrega muda o que se instala. Ver [Política de Dependências](Pol%C3%ADtica%20de%20Depend%C3%AAncias.md).

## Como usar quando há conflito

Princípio não resolve tudo sozinho — ele diz **o que priorizar quando não dá para ter os dois**.

- Clareza contra desempenho → clareza, até a medição provar que importa (1 e 8).
- Abstração contra duplicação → duplique, até a terceira ocorrência (9).
- Prazo contra segurança e privacidade → são requisitos, não escopo negociável (7). Se de fato forem cortados, isso é decisão registrada em ADR, com o risco explícito — não um silêncio.

## Ligado a

- [Processo de Solução de Problemas](Processo%20de%20Solu%C3%A7%C3%A3o%20de%20Problemas.md)
- [Política de Dependências](Pol%C3%ADtica%20de%20Depend%C3%AAncias.md)
- [Definição de Pronto](Defini%C3%A7%C3%A3o%20de%20Pronto.md)
- [Catálogo de Regras](../00%20-%20Protocolo/Cat%C3%A1logo%20de%20Regras.md)
