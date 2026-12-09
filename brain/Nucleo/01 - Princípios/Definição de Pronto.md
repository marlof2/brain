---
title: "Definição de Pronto"
tipo: guia
status: ativo
quando: "Antes de declarar um trabalho terminado, abrir PR, ou marcar tarefa como concluída."
tags:
  - checklist
  - pronto
  - done
atualizado: 2026-11-29
---

# Definição de Pronto

> "Pronto" é um acordo, não uma sensação. Sem esta lista, cada pessoa tem a sua definição — e a diferença aparece em produção.

## Checklist

- [ ] Critérios de aceite atendidos, incluindo os casos-limite acordados
- [ ] Estilo, testes configurados e build/otimização aplicáveis **executados**, sem erro
- [ ] Erros tratados: status code e formato de erro por caminho, conforme [Estado, Erro e Transações](../02%20-%20Arquitetura/Estado%2C%20Erro%20e%20Transa%C3%A7%C3%B5es.md)
- [ ] Permissões verificadas: toda rota protegida exige a ability certa (REG-SEC-004)
- [ ] Dado sensível protegido: nada indevido em log, cache ou resposta da API (REG-SEC-005, REG-SEC-011)
- [ ] Testes proporcionais ao risco; regressão de bug coberta ou lacuna registrada (REG-QUA-001)
- [ ] Cobertura automatizada segue o risco e a política local do projeto (REG-QUA-004)
- [ ] Migração e rollback de banco considerados, quando há mudança de schema
- [ ] Trilha de auditoria considerada onde o dado é sensível
- [ ] Dependência nova justificada (ver [Política de Dependências](Pol%C3%ADtica%20de%20Depend%C3%AAncias.md))
- [ ] Decisão não óbvia registrada em ADR
- [ ] Especificação atualizada quando o comportamento mudou
- [ ] Sem log de depuração, código morto ou comentário temporário
- [ ] Monitoramento disponível no projeto e reversão considerados, quando aplicável

## Executado, não presumido

O segundo item carrega o erro mais comum e mais caro: **afirmar que passa sem ter rodado**.

Antes de dizer que está pronto, rode o comando e leia a saída. Se não rodou, o estado correto a comunicar é "implementado, não verificado" — que é uma informação útil e honesta. "Pronto" sem verificação não é otimismo, é informação errada, e quem recebe toma decisão em cima dela.

## Escala com o risco

A lista é o teto, não a burocracia mínima. Correção de mensagem de erro não precisa de migração nem de teste de permissão; fluxo de autenticação precisa da lista inteira. O critério é a consequência do erro, não o tamanho do diff.

## Ligado a

- [Princípios de Engenharia](Princ%C3%ADpios%20de%20Engenharia.md)
- [Qualidade Backend](../03%20-%20Qualidade/Qualidade%20Backend.md)
- [Checklist de Revisão de Segurança](../04%20-%20Seguran%C3%A7a/Checklist%20de%20Revis%C3%A3o%20de%20Seguran%C3%A7a.md)
