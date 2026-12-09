---
title: "Qualidade Backend"
tipo: nucleo
status: ativo
quando: "Ao decidir o que testar e em que nível, ao tratar segurança e privacidade, ao otimizar consultas, ou ao definir o que registrar em log."
tags:
  - qualidade
  - testes
  - segurança
  - desempenho
  - observabilidade
  - REG-QUA-001
  - REG-QUA-002
  - REG-QUA-003
atualizado: 2026-11-29
---

# Qualidade Backend

> Porta de entrada da área 03. Três regras vivem aqui.

## REG-QUA-001 — Testes proporcionais ao risco

Cobertura não é meta; **risco coberto** é. O critério é a consequência do erro, não a linha do relatório.

| Alvo | Nível | Por quê |
| --- | --- | --- |
| Regra de domínio | Unidade | Pura, rápida, e é onde o erro custa mais |
| Service / regra de aplicação | Unidade ou feature | Orquestração, transação, integração com e-mail |
| Endpoint | Feature | Contrato: status, validação, permissão, formato |
| Fluxo crítico (auth, reset de senha) | Feature completa | Só se prova falando HTTP de ponta a ponta |
| Bug corrigido | Regressão | Sem isso, volta na próxima refatoração |

**Todo bug corrigido merece teste de regressão.** É a regra de maior retorno da lista. Criar o teste segue a política local; sem autorização, registre a lacuna em vez de afirmar cobertura.

Detalhe de feature em [Estratégia de Testes](Estrat%C3%A9gia%20de%20Testes.md) (REG-QUA-004).

## REG-QUA-002 — Segurança e privacidade desde o início

São requisitos, não fase final. Acrescentados depois, custam reescrita; considerados no desenho, custam quase nada.

**Segurança:** a área 04 inteira, resumida em [Checklist de Revisão de Segurança](../04%20-%20Seguran%C3%A7a/Checklist%20de%20Revis%C3%A3o%20de%20Seguran%C3%A7a.md). No desenho de um endpoint novo, decide-se antes: quem pode (ability), o que valida (FormRequest), o que retorna (Resource — nada além do necessário).

**Privacidade:** dado pessoal (CPF, e-mail) só onde o contrato exige; nunca em log, resposta desnecessária ou exemplo de nota (REG-SEC-011).

O ponto de encontro das duas: **mensagens de erro**. Erro deve dizer o que o usuário precisa saber e, ao mesmo tempo, não vazar detalhe interno (REG-SEC-006).

## REG-QUA-003 — Medir antes de otimizar

Otimização sem medida é adivinhação com custo: acrescenta complexidade, remove clareza e frequentemente não muda nada.

1. **Meça** com ferramenta, em condição realista — o banco da aplicação, não apenas o banco simplificado de teste.
2. **Identifique o gargalo.** Quase nunca é onde a intuição aponta.
3. **Mude uma coisa.** Meça de novo.
4. **Registre o número**, antes e depois. Sem isso ninguém sabe se valeu.

Práticas que costumam valer, ainda assim medidas: eliminar N+1 com `with()`, índices nas colunas de filtro, paginação real e evitar carregar coluna que a resposta não usa.

## Observabilidade

- Log com contexto: rota, operação, identificador de correlação
- **Nunca dado pessoal em log** (REG-SEC-011)
- Erro capturado com informação suficiente para reproduzir sem o usuário
- Ferramentas de logs e inspeção configuradas no projeto; auditoria onde o dado é sensível

## Ligado a

- [Estratégia de Testes](Estrat%C3%A9gia%20de%20Testes.md)
- [Checklist de Revisão de Segurança](../04%20-%20Seguran%C3%A7a/Checklist%20de%20Revis%C3%A3o%20de%20Seguran%C3%A7a.md)
- [Definição de Pronto](../01%20-%20Princ%C3%ADpios/Defini%C3%A7%C3%A3o%20de%20Pronto.md)
- [Princípios de Engenharia](../01%20-%20Princ%C3%ADpios/Princ%C3%ADpios%20de%20Engenharia.md)
