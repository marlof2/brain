---
title: "Testes em Laravel e PHPUnit"
tipo: nucleo
status: ativo
quando: "Ao rodar ou corrigir testes existentes do backend Laravel com PHPUnit."
tags:
  - adaptador
  - laravel
  - phpunit
  - testes
atualizado: 2026-11-29
---

# Testes em Laravel e PHPUnit

> Tradução de [Estratégia de Testes](../../03%20-%20Qualidade/Estrat%C3%A9gia%20de%20Testes.md)
> e [Qualidade Backend](../../03%20-%20Qualidade/Qualidade%20Backend.md) para a
> stack Laravel. Confirme o manifesto do projeto e `phpunit.xml`.

## Como executar

Use a partir da raiz da aplicação com a versão de PHP do projeto.
Em ambientes Docker, execute dentro do serviço correspondente.

```bash
php artisan test
php artisan test --filter=NomeDoTesteExistente
```

Confirme as suítes, o driver de banco e a versão do PHPUnit na configuração local.
Se a suíte usa SQLite em memória e a aplicação usa MySQL, verifique diferenças
de dialeto e DDL antes de concluir que uma migration funciona em produção.

## Estrutura e isolamento

- Em um Laravel convencional, `tests/Unit/` cobre regra isolada e `tests/Feature/`
  cobre comportamento observável com a aplicação carregada.
- Factories e `RefreshDatabase` devem ser usados conforme o padrão do teste existente.
- Nunca use dado real de produção em factory, fixture ou seed de teste.

## Verificações da stack

- Estilo: `./vendor/bin/pint --test`.
- Factories Eloquent em `database/factories`, com estados que expressam a intenção do caso.
- Dependências: `composer audit` no pipeline.

## Regras locais

- Siga as convenções e a autorização do projeto para novos testes.
- Quando autorizado, cubra o risco e o contrato, não detalhes internos.
- O caminho negado importa: sem token, sem ability, empresa incorreta e payload inválido.
- Teste não depende de ordem, retry ou `sleep()` para passar.
- Antes de teste que possa tocar banco, confirme o ambiente e o isolamento.

## Armadilhas

| Armadilha | Consequência |
| --- | --- |
| Assumir que SQLite prova compatibilidade com MySQL | DDL ou consulta pode falhar fora da suíte |
| Rodar fora do container | Versão de PHP/extensões pode divergir do projeto |
| Testar apenas o caminho feliz | Regressão de autorização passa despercebida |
| Criar teste sem autorização | Viola a política local do repositório |
| Usar dado fixo único | Casos podem colidir entre execuções |

## Ligado a

- [Estratégia de Testes](../../03%20-%20Qualidade/Estrat%C3%A9gia%20de%20Testes.md)
- [Qualidade Backend](../../03%20-%20Qualidade/Qualidade%20Backend.md)
- [Arquitetura em Laravel](Arquitetura%20em%20Laravel.md)
- [_Sobre os Adaptadores](../_Sobre%20os%20Adaptadores.md)
