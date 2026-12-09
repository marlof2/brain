---
title: "Política de Dependências"
tipo: guia
status: ativo
quando: "Antes de instalar qualquer pacote novo, ou ao revisar um PR que adiciona dependência."
tags:
  - dependências
  - biblioteca
atualizado: 2026-11-29
---

# Política de Dependências

> Dependência não é gratuita: entra no manifesto de dependências, no ciclo de atualização, na superfície de ataque e na cabeça de quem mantém.

## Antes de instalar

1. **O framework ou o stack atual já resolve?** Validação, cache, filas, autenticação e autorização o framework costuma entregar — conferir antes de buscar pacote.
2. **O problema é complexo o bastante para justificar uma biblioteca?** Trinta linhas próprias que você entende costumam valer mais que um pacote de trezentas que você não leu.
3. **A biblioteca é mantida, testada e compatível?** Último lançamento, cadência de correção, número de mantenedores, compatibilidade com a versão do framework e da linguagem em uso.
4. **Qual o custo?** Segurança, atualização, compatibilidade e aprendizagem — os quatro, não só o primeiro.
5. **Existe risco de aprisionamento?** Se sair depois for caro, o custo real é maior do que parece agora.
6. **Quantas dependências transitivas ela traz?** Um pacote que traz oitenta é oitenta superfícies (REG-SEC-007).

## Quando cada caminho vence

| Use o framework quando | Use pacote quando |
| --- | --- |
| A capacidade é estável e já está no framework | Há complexidade consolidada que não vale reescrever |
| O escopo é pequeno e o fallback é viável | As diferenças entre versões/ambientes são muitas e relevantes |
| A dependência resolveria só uma fração do que traz | O padrão já foi adotado pela equipe |

Domínios maduros como validação, autenticação e auditoria podem justificar um
pacote consolidado. A decisão continua local: confirme a necessidade, a manutenção
e as dependências já instaladas antes de escolher uma biblioteca (REG-QUA-002).

## Depois de instalar

- Lockfile, instalação reprodutível e auditoria de vulnerabilidade seguem [Cadeia de Suprimentos e Dependências](../04%20-%20Seguran%C3%A7a/Cadeia%20de%20Suprimentos%20e%20Depend%C3%AAncias.md) (REG-SEC-007).
- Dependência direta não usada é removida. A lista cresce sozinha; encolher é trabalho deliberado.

## Registrar

Dependência que muda a arquitetura, cria aprisionamento ou substitui capacidade do framework merece ADR — com as alternativas consideradas e o custo aceito. Sem isso, daqui a um ano ninguém sabe por que ela está lá, e ninguém se sente autorizado a tirá-la.

## Ligado a

- [Princípios de Engenharia](Princ%C3%ADpios%20de%20Engenharia.md)
- [Cadeia de Suprimentos e Dependências](../04%20-%20Seguran%C3%A7a/Cadeia%20de%20Suprimentos%20e%20Depend%C3%AAncias.md)
