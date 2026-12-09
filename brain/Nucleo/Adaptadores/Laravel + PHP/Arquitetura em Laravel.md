---
title: "Arquitetura em Laravel"
tipo: nucleo
status: ativo
quando: "Ao aplicar REG-ARQ, REG-COD e o processo de diagnóstico em aplicações Laravel: camadas, transações, erros, tipagem e ferramentas."
tags:
  - adaptador
  - laravel
  - arquitetura
  - REG-ARQ-001
  - REG-ARQ-003
  - REG-COD-001
atualizado: 2026-11-29
---

# Arquitetura em Laravel

> Tradução das áreas 01 e 02 para esta stack. A convenção real do repositório e as
> versões instaladas têm precedência; confirme em `composer.json` e no código.

## REG-ARQ-001 — Camadas

| Camada do Núcleo | Em Laravel |
| --- | --- |
| Transporte | `routes/api.php`, `app/Http/Controllers` |
| Contrato de entrada | `app/Http/Requests` (FormRequest) |
| Aplicação | `app/Services` |
| Domínio | `app/Models` (Eloquent) |
| Persistência | Eloquent no model; `app/Repositories` só quando a convenção local os adota |
| Serialização | `app/Http/Resources` (Resource e Collection) |

- Model não importa nada de `app/Http`.
- Controller não chama `DB::` para regra.
- O ORM não vaza para o controller: o service devolve model ou dado tipado, não um
  query builder aberto.
- Não crie repository, gerador ou camada ausente só para completar um exemplo.

## REG-ARQ-003 — Transações, erros e idempotência

```php
public function store(array $data): User
{
    return DB::transaction(function () use ($data) {
        $user = $this->createWithRelations($data);
        // despachado dentro da transação, mas só enfileirado após o commit
        SendWelcomeMail::dispatch($user)->afterCommit();

        return $user;
    });
}
```

- Efeito externo usa `DB::afterCommit()`, `->afterCommit()` no dispatch ou
  `after_commit` na conexão de fila.
- `ValidationException` (FormRequest) vira 422; `AuthenticationException`, 401;
  `AuthorizationException`, 403; `ModelNotFoundException`, 404.
- O tratador de exceções fica em `bootstrap/app.php` (`withExceptions`, Laravel 11+)
  ou em `app/Exceptions/Handler.php` nas versões anteriores. `QueryException` é
  traduzida antes de chegar à resposta.
- Idempotência: `firstOrCreate` ou `updateOrCreate` pela chave natural; jobs com
  `ShouldBeUnique` e `uniqueId()`.
- MySQL não reverte DDL dentro de transação: valide `up`/`down` de migrations em
  ambiente isolado.

## REG-COD-001 — Tipagem

- `declare(strict_types=1);` quando a convenção do projeto adota.
- Parâmetros e retornos tipados; `mixed` só no contorno de biblioteca.
- `$request->validated()` é a entrada; casts de atributo do model (`casts()`)
  convertem o que vem do banco.
- Análise estática (PHPStan ou Larastan), quando configurada, roda no CI.

## Ferramentas de diagnóstico

- Logs em `storage/logs` e ferramentas de inspeção configuradas no projeto.
- `php artisan tinker` para explorar estado e reproduzir caso mínimo.
- `DB::enableQueryLog()` ou o log de queries do banco para N+1 e plano de execução.
- Xdebug com breakpoints quando o fluxo não está claro.
- Ambiente: `.env`, `php artisan config:clear` antes de concluir que a configuração
  mudou, versões de PHP e extensões dentro do container do projeto.

## Armadilhas

| Armadilha | Consequência |
| --- | --- |
| E-mail disparado dentro de `DB::transaction` | Sai mesmo com rollback |
| `catch (\Throwable) {}` vazio | Falha silenciosa e estado desconhecido |
| Resource devolvendo `$this->resource->toArray()` | Contrato externo preso ao banco |
| Relação carregada em loop sem `with()` | Consulta N+1 |
| Config cacheada após mudar `.env` | Valor antigo continua valendo |

## Ligado a

- [Camadas e Fronteiras](../../02%20-%20Arquitetura/Camadas%20e%20Fronteiras.md)
- [Estado, Erro e Transações](../../02%20-%20Arquitetura/Estado%2C%20Erro%20e%20Transa%C3%A7%C3%B5es.md)
- [Tipagem Estrita e Contratos](../../02%20-%20Arquitetura/Tipagem%20Estrita%20e%20Contratos.md)
- [Processo de Solução de Problemas](../../01%20-%20Princ%C3%ADpios/Processo%20de%20Solu%C3%A7%C3%A3o%20de%20Problemas.md)
- [_Sobre os Adaptadores](../_Sobre%20os%20Adaptadores.md)
