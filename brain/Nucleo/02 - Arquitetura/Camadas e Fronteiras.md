---
title: "Camadas e Fronteiras"
tipo: guia
status: ativo
quando: "Ao criar módulo novo, decidir onde um arquivo mora, revisar acoplamento, ou quando um controller começa a persistir direto."
tags:
  - arquitetura
  - camadas
  - fronteiras
  - REG-ARQ-001
atualizado: 2026-11-29
---

# Camadas e Fronteiras

> **REG-ARQ-001 — Camadas com fronteiras explícitas: transporte orquestra, aplicação aplica regra, persistência persiste, serialização formata — e nenhuma pula a outra.**

Vale em qualquer framework: os nomes dos arquivos mudam, a separação não.

```mermaid
flowchart LR
 R[Rota + contrato de entrada] --> C[Transporte]
 C --> S[Aplicação]
 S --> R1[Persistência]
 R1 --> M[Modelo / banco]
 S --> E[Integrações: e-mail, fila]
 C --> RC[Serialização]
 RC --> RES[Resposta JSON]
```

## As camadas

| Camada | Responsabilidade | Não faz |
| --- | --- | --- |
| **Transporte (route, controller)** | Receber request, orquestrar, devolver response | Persistir, conter regra de negócio, serializar |
| **Validação (contrato de entrada)** | Campos, regras, mensagens no idioma do usuário | Conter regra de negócio de domínio |
| **Aplicação (service)** | Aplicar regra de negócio, coordenar repositórios e integrações | Conhecer formato de request, serializar |
| **Domínio (modelo)** | Regra de negócio, relações, mutações | Conhecer formato de request/resposta |
| **Persistência (repositório ou ORM)** | Persistência e queries; camada própria só quando a convenção local a adota | Conter regra de negócio |
| **Serialização** | Formato de saída da API | Consultar banco, aplicar regra |

## A regra que sustenta tudo

**O domínio não depende do transporte nem da persistência.** O modelo não conhece o contrato de entrada nem a serialização; a persistência não conhece o formato da resposta. Isso é o que torna a regra de negócio testável sem simular HTTP, e o que permite trocar o banco ou o formato da API sem tocar na regra.

Consequência prática: se um modelo importa algo da camada de transporte ou um controller acessa o banco direto para regra, a fronteira foi violada.

## Onde a fronteira quebra primeiro

Sinais que aparecem em revisão, em ordem de frequência:

1. **Controller fazendo query ou regra direto.** Passa a conhecer persistência, formato de erro do banco e regra de negócio — três responsabilidades numa camada que deveria ter uma.
2. **Formato do banco vazando para a resposta.** Serialização devolvendo colunas cruas significa que o contrato externo virou contrato interno; quando o banco mudar, muda-se a API.
3. **Regra de negócio no meio do fluxo HTTP.** Checar `perfil == 'admin'` dentro do controller é regra escondida onde nenhum teste de domínio alcança.
4. **Persistência com regra escondida em query.** SQL cru com valor concatenado é regra e é risco de injeção ao mesmo tempo (REG-SEC-001).

## Validar na entrada

A fronteira com o mundo externo é onde o dado é validado — uma vez, com contrato — e a partir dali o resto do sistema trabalha com dado já garantido. Isso é arquitetura e é segurança ao mesmo tempo (REG-SEC-006, REG-COD-001).

## Organização no projeto

Os nomes de pasta e de classe de cada camada na stack ficam no adaptador. O que mantém a verticalidade é o fluxo: uma funcionalidade atravessa
as camadas na ordem certa e cada arquivo tem um papel. Não presuma geradores
personalizados nem crie camadas ausentes apenas para completar um exemplo.

A alternativa — organização por domínio com pastas por módulo — funciona e é coberta em projetos que a adotam; a convenção real do repositório tem precedência.

## Ligado a

- [Tipagem Estrita e Contratos](Tipagem%20Estrita%20e%20Contratos.md)
- [Nomenclatura de Domínio](Nomenclatura%20de%20Dom%C3%ADnio.md)
- [Princípios de Engenharia](../01%20-%20Princ%C3%ADpios/Princ%C3%ADpios%20de%20Engenharia.md)
