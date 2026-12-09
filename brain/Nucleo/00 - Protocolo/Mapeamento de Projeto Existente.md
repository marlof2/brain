---
title: "Mapeamento de Projeto Existente"
tipo: protocolo
status: ativo
quando: "Ao instalar o brain num projeto que já tem código, ao popular a camada Projeto/ do zero, ou ao decidir o que documentar primeiro."
tags:
  - protocolo
  - mapeamento
  - inventário
  - engenharia-reversa
atualizado: 2026-12-09
---

# Mapeamento de Projeto Existente

> Como levar o brain para um projeto que já roda há meses e popular `Projeto/` com o que existe — sem inventar regra e sem inflar o brain.

## O aviso que governa este protocolo

**Engenharia reversa produz documentação, não especificação.**

[Spec-Driven Development](../07%20-%20Metodologia/Spec-Driven%20Development.md) define especificação como o comportamento **exigido**, escrito **antes** do código, onde divergência com o código é **defeito**. Ao derivar do código, isso inverte: o que está lá vira a regra — **inclusive o bug**. Uma validação faltando deixa de ser defeito e passa a ser "comportamento documentado".

Por isso tudo que nasce do código é marcado, e a marca só sai quando uma pessoa confirma que aquilo é o comportamento **desejado**, não apenas o observado:

```yaml
origem: engenharia-reversa     # derivado do código, não decidido
status: a-validar              # ninguém confirmou que é o comportamento certo
```

Nota validada troca para `origem: decidido` e `status: ativo`. Enquanto estiver `a-validar`, ela informa — mas não decide nada, e não serve de argumento contra uma mudança.

## Onde está o procedimento

A inicialização do conhecimento, em projeto novo ou existente, é a skill
`brain-init`; a revisão de um projeto em andamento é a skill `brain-audit`. Esta
nota guarda só os princípios que as duas aplicam.

## O inventário é o mapa

`./brain/brain.sh sincronizar` escreve `Projeto/_Inventário do Projeto.md`:
rotas, módulos, modelos, testes, dependências e a **tabela de cobertura**, que
mostra qual módulo tem especificação no brain e qual tem teste identificado. É
determinístico, sem IA, e roda antes de qualquer mapeamento. O extrator
reconhece a aplicação Laravel na raiz do repositório ou em `api/`.

**A cobertura casa por caminho declarado**, não por nome. A especificação
declara no campo `arquivos:` do frontmatter os arquivos que cobre, com caminhos
relativos à raiz. Casar por nome não funcionaria: o código usa domínio em inglês
(REG-COD-002) e as notas têm título em português. Especificação sem `arquivos:`
fica invisível na cobertura e aparece numa seção própria do inventário. Numa
fonte compartilhada por muitas notas, como um arquivo de rotas, use o vínculo
por trecho `caminho#padrão`: cada nota acompanha só as linhas que descrevem, e
uma nota estrutural mantém o arquivo inteiro.

O inventário é **gerado**: rodar de novo sobrescreve, e o diff no Git mostra o
desvio. Rode-o de novo quando entrar módulo, rota ou migration, quando mudar
dependência relevante e nas revisões periódicas. Hashes de conteúdo detectam
fontes alteradas; tocar um Markdown não substitui revisar os vínculos.

## Fundação antes de recurso

PRD, Design Técnico e ADR de fundação vêm antes de qualquer especificação de
recurso, porque todo recurso depende deles. O PRD é o único que **não** se
deriva do código: o código mostra o que foi construído, nunca para quem nem por
quê. PRD escrito por engenharia reversa é ficção com aparência de requisito.

## Especificações sob demanda

**Não gere uma especificação por recurso de uma vez.** Num projeto de quarenta
recursos isso são quarenta notas sem revisão humana, todas indexadas e
injetadas. Ninguém revisa quarenta notas, então elas nascem e permanecem não
confiáveis. Uma especificação é escrita quando alguém vai tocar no recurso,
quando o recurso é crítico (autenticação, autorização, dado pessoal, integração)
ou quando foi pedida. A fila fica visível na tabela de cobertura: o débito é
conhecido, não escondido.

Em projetos grandes, mapeie a camada `Projeto/` por etapas que o desenvolvedor
consiga revisar. Comece pela fundação e pelos fluxos de maior impacto. A cada
etapa, documente as especificações do recorte e as regras de domínio que elas
usam. Mantenha a fila dos demais módulos no inventário. Use as fontes de
produto e o desenvolvedor para confirmar a intenção.

O valor está tanto no que o código faz quanto **no que ele não faz**: o que não
existir (tratamento de erro, validação, permissão) é anotado como ausente, não
omitido.

## O que nunca fazer

- **Marcar como `decidido` o que ninguém validou.** Destrói a única defesa contra bug virar regra.
- **Gerar todas as especificações de uma vez** para "terminar logo". Ver "Especificações sob demanda".
- **Escrever PRD a partir do código.** Intenção de produto não está no código.
- **Copiar dado real** para exemplo em nota (REG-SEC-011).
- **Deixar o inventário desatualizado.** Inventário errado é pior que nenhum: ele parece autoridade.

## Ligado a

- [Protocolo de Cópia para Novo Projeto](Protocolo%20de%20C%C3%B3pia%20para%20Novo%20Projeto.md)
- [Spec-Driven Development](../07%20-%20Metodologia/Spec-Driven%20Development.md)
- [Máquina do Brain — Hooks e Índice](M%C3%A1quina%20do%20Brain%20%E2%80%94%20Hooks%20e%20%C3%8Dndice.md)
