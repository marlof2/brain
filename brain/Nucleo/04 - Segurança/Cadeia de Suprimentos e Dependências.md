---
title: "Cadeia de Suprimentos e Dependências"
tipo: nucleo
status: ativo
quando: "Ao adicionar, atualizar ou remover dependência; ao configurar CI; ao responder a alerta de vulnerabilidade."
tags:
  - segurança
  - dependências
  - supply-chain
  - REG-SEC-007
atualizado: 2026-11-29
---

# Cadeia de Suprimentos e Dependências

> **REG-SEC-007 — Dependência entra por decisão, com lockfile e auditoria.**

Toda dependência instalada executa com o mesmo privilégio do seu código: lê variáveis de ambiente, acessa o banco com a configuração do projeto e roda scripts na instalação com acesso à máquina do desenvolvedor e ao CI. Um projeto típico com framework tem centenas de pacotes transitivos — a maior superfície de ataque do backend moderno, e a menos revisada (OWASP A06 e A08).

## Antes de instalar

A [Política de Dependências](../01%20-%20Princ%C3%ADpios/Pol%C3%ADtica%20de%20Depend%C3%AAncias.md) do brain já pergunta o custo de atualização e aprendizagem. Segurança acrescenta:

1. **O framework resolve?** Validação, autenticação, filas e cache costumam vir no framework. Dependência não adicionada é a única com risco zero.
2. **O pacote é mantido?** Último lançamento, cadência de correção, número de mantenedores. Pacote de mantenedor único e inativo é risco de sequestro de conta.
3. **Qual o peso transitivo?** Um pacote que traz oitenta é oitenta superfícies.
4. **O nome está certo?** *Typosquatting* vive de erro de digitação e de pacote parecido com o oficial. Confira no registro oficial de pacotes, não no resultado de busca.
5. **Ele executa script de instalação?** Script de instalação do gerenciador roda com as suas permissões, antes de qualquer revisão de código.

## Instalação reprodutível

- **Lockfile versionado e obrigatório.** Sem lockfile, cada instalação resolve versões diferentes e ninguém sabe o que foi para produção.
- **Instalação no CI a partir do lockfile**, nunca resolvendo versões novas.
- **Revisar o diff do lockfile.** Mudança grande de lockfile num PR pequeno é sinal. É chato de ler e é exatamente ali que pacote inesperado entra.
- **Fixar versões de forma consciente.** Faixa aberta pega correção automaticamente e também pega versão comprometida automaticamente. Lockfile mais atualização revisada é o equilíbrio.
- **Pacote distribuído em vez de fonte**, quando o gerenciador permitir, reduz superfície.

## Auditoria contínua

- Rodar a auditoria de vulnerabilidades do gerenciador no CI e falhar o build em severidade alta ou crítica.
- Automatizar atualização (Dependabot, Renovate) — mas **revisar**, não fundir automaticamente. Fusão automática de dependência é a porta que o ataque de cadeia de suprimentos quer.
- Triar todo alerta: vulnerabilidade em dependência que só roda no build tem risco diferente da que vai para produção. Descarte com justificativa registrada, nunca por incômodo.

## Build e CI

O pipeline também é cadeia de suprimentos:

- Fixar versão das ações e imagens do CI; referência móvel pode ser trocada sob você.
- Dar ao job de build o mínimo de permissão; job de build não precisa de credencial de publicação.
- Segredo do CI nunca em log. Ver [Segredos e Configuração](Segredos%20e%20Configura%C3%A7%C3%A3o.md).
- Gerar inventário de dependências (SBOM) quando o cliente ou a auditoria exigir — cada vez mais comum em contrato corporativo.

## Como verificar

- Auditoria de vulnerabilidades limpa, ou com cada exceção justificada por escrito.
- Lockfile presente, versionado e coerente com o manifesto de dependências.
- Lista de dependências diretas revisada periodicamente: o que não é usado sai.

Os comandos e opções do gerenciador da stack ficam no adaptador.

## Ligado a

- [Segredos e Configuração](Segredos%20e%20Configura%C3%A7%C3%A3o.md)
- [Requisições, CORS e CSRF](Requisi%C3%A7%C3%B5es%2C%20CORS%20e%20CSRF.md)
- [Política de Dependências](../01%20-%20Princ%C3%ADpios/Pol%C3%ADtica%20de%20Depend%C3%AAncias.md)
