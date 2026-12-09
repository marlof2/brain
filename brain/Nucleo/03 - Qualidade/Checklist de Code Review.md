---
title: "Checklist de Code Review"
tipo: nucleo
status: ativo
quando: "Ao revisar ou ter código revisado. Formato acionável das áreas 02 e 03 — complementa o checklist de segurança (área 04)."
tags:
  - qualidade
  - code-review
  - checklist
atualizado: 2026-11-29
---

# Checklist de Code Review

> Formato acionável da qualidade de código. Segurança tem checklist próprio em [Checklist de Revisão de Segurança](../04%20-%20Seguran%C3%A7a/Checklist%20de%20Revis%C3%A3o%20de%20Seguran%C3%A7a.md) — os dois se complementam.

## Clareza e convenções

- [ ] Nomes em inglês, descritivos e consistentes com o domínio existente — REG-COD-002
- [ ] Sem abreviação obscura; sem nome genérico (`$data`, `$item`, `$result`) quando o domínio tem nome melhor
- [ ] Tipagem estrita: parâmetros e retorno tipados; `mixed` só no contorno de biblioteca — REG-COD-001
- [ ] Estilo: o formatador configurado no projeto não acusa diferença

## Arquitetura e fronteiras

- [ ] Cada camada faz o seu papel: transporte orquestra, aplicação aplica regra, persistência persiste — REG-ARQ-001
- [ ] Nenhuma camada pula a outra (controller não acessa a persistência direto, por exemplo)
- [ ] O ORM não vaza para o controller: o que sai da aplicação é dado tipado ou modelo, não consulta aberta
- [ ] Transação no service quando a operação altera mais de um registro — REG-ARQ-003
- [ ] Efeito colateral externo (e-mail, job, HTTP) fora da transação — gancho pós-commit ou após o commit

## Entrada e saída

- [ ] Diff que toca entrada, dado, autenticação ou banco passou pela seção "por funcionalidade" do [Checklist de Revisão de Segurança](../04%20-%20Seguran%C3%A7a/Checklist%20de%20Revis%C3%A3o%20de%20Seguran%C3%A7a.md)
- [ ] A serialização formata a saída; campo não exigido pelo contrato não viaja — REG-SEC-011
- [ ] Resposta de erro segue o formato vigente, sem detalhe interno — [Estado, Erro e Transações](../02%20-%20Arquitetura/Estado%2C%20Erro%20e%20Transa%C3%A7%C3%B5es.md)

## Consultas e desempenho

- [ ] Nenhuma query N+1 em listagem (carregamento antecipado onde há relação)
- [ ] Paginação em toda listagem que pode crescer
- [ ] Seleção explícita de colunas quando a tabela tem muitas e a saída usa poucas
- [ ] Índice considerado quando filtro ou ordenação atinge volume significativo

## Testes

- [ ] Funcionalidade nova tem verificação no mesmo trabalho; teste novo conforme a política local, ou lacuna registrada — REG-QUA-004
- [ ] Teste é independente: não depende de outro, não depende de ordem, preparação completa
- [ ] Factory com dado aleatório, nunca dado fixo que colide entre execuções

## Sinais de alerta

Nenhum é automaticamente um problema — todos exigem justificativa:

| Sinal | Pergunta |
| --- | --- |
| Arquivo com mais de 300 linhas | Há responsabilidades que podem ser extraídas? |
| Método com mais de 30 linhas | Há passos que viram métodos privados ou service? |
| `if` aninhado em 3+ níveis | Pode ser achatado com early return? |
| Dependência nova no diff | Foi decidida e registrada? |
| Comentário explicando **o que** o código faz | O código pode ser reescrito para não precisar do comentário? |
| `catch {}` vazio | Qual falha está sendo silenciada? |
| `sleep()` em teste | Condição de corrida escondida — asserte sobre estado observável |

## Ligado a

- [Checklist de Revisão de Segurança](../04%20-%20Seguran%C3%A7a/Checklist%20de%20Revis%C3%A3o%20de%20Seguran%C3%A7a.md)
- [Qualidade Backend](Qualidade%20Backend.md)
- [Camadas e Fronteiras](../02%20-%20Arquitetura/Camadas%20e%20Fronteiras.md)
