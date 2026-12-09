---
title: "Segurança em Laravel, Sanctum e MySQL"
tipo: nucleo
status: ativo
quando: "Ao aplicar as regras REG-SEC em aplicações Laravel com Sanctum e MySQL."
tags:
  - adaptador
  - laravel
  - sanctum
  - mysql
atualizado: 2026-11-29
---

# Segurança em Laravel, Sanctum e MySQL

> Tradução da área 04 para esta stack. Confirme dependências, rotas, middleware
> e configuração de banco e CORS nas fontes do projeto antes de aplicar exemplos.
> Comportamento específico de um produto fica na camada de projeto, não aqui.

## REG-SEC-001 — Injeção e saída

- Query builder e Eloquent fazem o binding: `where('coluna', 'like', '%' . $valor . '%')`.
- `whereRaw`, `selectRaw`, `orderByRaw`, `DB::raw` e `DB::statement` nunca concatenam
  input de request; use o segundo argumento de bindings.
- Ordenação dinâmica usa allowlist de colunas, não o valor do request.
- `exec`, `shell_exec`, `system` e `passthru` não recebem entrada externa.
- Blade escapa com `{{ }}`; `{!! !!}` exige conteúdo controlado e decisão explícita.
  Em e-mail HTML, o nome do usuário também passa por `{{ }}` ou `e()`.
- Diferenças de collation, `LIKE` e funções do MySQL devem ser verificadas no banco real.

```php
// Errado — valor concatenado:
$result = User::whereRaw("UPPER(name) LIKE '%$termo%'")->get();

// Certo — binding:
$result = User::whereRaw('UPPER(name) LIKE ?', ['%' . strtoupper($termo) . '%'])->get();
```

## REG-SEC-002 e REG-SEC-009 — CSP e cabeçalhos

- Cabeçalhos podem vir do servidor web ou de um middleware da aplicação; confira qual
  camada responde em cada ambiente.
- As superfícies HTML comuns são views Blade (por exemplo, a rota `/`), e-mails e
  páginas de erro do servidor web.
- CORS fica em `config/cors.php`.

## REG-SEC-003 — Autenticação

- Rotas protegidas usam `auth:sanctum`; com tokens, o cliente envia bearer token.
- A validade tem duas fontes: `expiration` em `config/sanctum.php` (minutos, para
  todos os tokens) e `expires_at` de cada token, passado no terceiro argumento de
  `createToken`. Com `expiration => null` e sem `expires_at`, o token não expira, o
  que exige decisão registrada.
- Logout revoga no servidor com `$request->user()->currentAccessToken()->delete()`.
- Senha usa `Hash::make` e `Hash::check`; o algoritmo vem de `HASH_DRIVER` ou de
  `config/hashing.php`, quando publicado.
- Senha, token e código de reset nunca vão para log.
- Rotas públicas de autenticação usam `throttle` com limitador nomeado.

## REG-SEC-004 — Autorização e empresa

- A ability exigida é declarada na rota por middleware, ou em policy/Gate:

```php
Route::prefix('users')->group(function () {
    Route::get('/', [UserController::class, 'index'])->middleware('ability:users.index');
    Route::post('/', [UserController::class, 'store'])->middleware('ability:users.create');
});
```

- Confira o alias real em `bootstrap/app.php`. Os middlewares do Sanctum conferem só
  as abilities gravadas no token: `abilities` exige todas as listadas e `ability`
  aceita qualquer uma. Nenhum deles considera a empresa ativa; em sistema
  multiempresa, o projeto precisa de middleware ou policy próprios.
- Em sistemas multiempresa, a permissão é avaliada no contexto da empresa ativa,
  resolvido no fluxo autenticado; empresa ausente ou não vinculada é recusada.

## REG-SEC-005 e REG-SEC-011 — Armazenamento e dado pessoal

- Arquivos ficam em `storage/`, servidos por rota controlada ou por `storage:link`
  apenas para conteúdo público; uploads não vão para `public/` diretamente.
- `owen-it/laravel-auditing`, quando adotado, grava em tabela própria com as mesmas
  regras de acesso do dado auditado.
- `Log::info($user)` despeja o model inteiro; registre identificadores no contexto.
- O tratador de exceções fica em `bootstrap/app.php` (`withExceptions`, Laravel 11+)
  ou em `app/Exceptions/Handler.php` nas versões anteriores.
- `fakerphp/faker` alimenta factories e seeds sem dado real.

## REG-SEC-006 — Entrada, CORS e CSRF

- FormRequest é o contrato preferencial; o controller usa `$request->validated()` e
  não `$request->all()`.

```php
public function store(StoreUserRequest $request)
{
    $this->service->store($request->validated());
}
```

- `config/cors.php` mantém allowlist e `supports_credentials => false` no fluxo bearer.
- Com SPA stateful por cookie, `sanctum/csrf-cookie` e os domínios stateful passam a
  ser obrigatórios; CSRF precisa ser reavaliado se a autenticação migrar.
- `throttle:api` limita o grupo `api` quando aplicado; confira o middleware real.
- Respostas não expõem SQL, stack trace, caminho de arquivo ou segredo (`APP_DEBUG=false`).

## REG-SEC-007 — Dependências com Composer

- `composer.lock` versionado; o CI roda `composer install`, nunca `composer update`.
- `composer audit` no CI, falhando em severidade alta ou crítica.
- Scripts `post-install-cmd` e `post-autoload-dump` rodam com as suas permissões:
  revise os de pacotes novos.
- `preferred-install: dist` reduz instalação a partir de fonte.
- Confira o nome do pacote no Packagist antes de instalar.

## REG-SEC-008 — Segredos

- `.env` fica fora do repositório; `.env.example` contém apenas valores fictícios.
- A imagem Docker não recebe `.env`; segredos entram em tempo de execução.
- `config:cache` grava a configuração resolvida em `bootstrap/cache`; não versione e
  não exponha esse arquivo.
- Logs de boot, erro e integrações não imprimem configuração sensível.

## REG-SEC-010 — Callbacks assinados

```php
$payload    = $request->getContent();
$assinatura = (string) $request->header('x-signature');
$esperada   = hash_hmac('sha256', $payload, config('services.provedor.webhook_secret'));

if (! hash_equals($esperada, $assinatura)) {
    abort(403, 'Assinatura inválida.');
}
```

## REG-SEC-012 — Verificação

- Estático: `./vendor/bin/pint --test` e análise estática, quando configurada.
- Unidade: `Hash::check` confirma o hash; ability desconhecida é negada.
- Pipeline: `composer audit` e varredura de segredos.

## Armadilhas

| Armadilha | Consequência |
| --- | --- |
| `whereRaw` com valor concatenado | SQL injection, independentemente do driver |
| `$request->all()` no controller | Campo fora do contrato chega à regra |
| Token ou payload completo em log | Vazamento de credencial ou dado pessoal |
| Rota sem `ability:` quando exigida | Broken Access Control |
| `expiration => null` sem `expires_at` e sem decisão | Token vazado vale para sempre |
| Alias do Sanctum em sistema multiempresa | Permissão sem o escopo da empresa ativa |
| Confiar apenas na empresa enviada pelo cliente | Acesso cruzado entre empresas |
| Abrir CORS sem necessidade | Origem não autorizada passa a ler respostas |
| `APP_DEBUG=true` em produção | Stack trace e configuração na resposta |
| Assumir DDL transacional no MySQL | Rollback pode não desfazer mudança de schema |

## Ligado a

- [Área 04 — Segurança](../../04%20-%20Seguran%C3%A7a/_%C3%81rea%2004%20%E2%80%94%20Seguran%C3%A7a.md)
- [_Sobre os Adaptadores](../_Sobre%20os%20Adaptadores.md)
- [Arquitetura em Laravel](Arquitetura%20em%20Laravel.md)
- [Testes em Laravel e PHPUnit](Testes%20em%20Laravel%20e%20PHPUnit.md)
