---
title: "Economia de Contexto"
tipo: nucleo
status: ativo
quando: "Ao iniciar sessão com agente de IA, ao decidir o que carregar, ou ao perceber que a sessão ficou lenta, cara ou imprecisa."
tags:
  - ia
  - contexto
  - tokens
  - sessão
atualizado: 2026-11-29
---

# Economia de Contexto

> Token é recurso finito, mas o objetivo real não é economia: é **precisão**. Contexto cheio de material irrelevante produz resposta pior, não só mais cara.

## O problema

Todo modelo de IA tem uma janela de contexto. Quando ela enche:

- Material antigo é esquecido ou resumido com perda.
- Material irrelevante compete com o relevante por atenção.
- O modelo começa a inventar em vez de consultar.
- O custo financeiro sobe linearmente com o volume.

A solução não é "falar menos". É **carregar o que importa e não carregar o que não importa**.

## Regras práticas

### 1. Especificação carrega o contexto, não a conversa

Repetir regra de negócio em cada mensagem é desperdício. Se a especificação do recurso está escrita ([Spec-Driven Development](../07%20-%20Metodologia/Spec-Driven%20Development.md)), basta apontar: *"Implemente conforme `<especificação do recurso>`."* O agente lê o arquivo uma vez — a conversa fica curta e o contexto fica preciso.

Consequência: **investir na especificação economiza token em toda sessão futura.**

### 2. Leia trecho, não arquivo inteiro

Carregar um arquivo de 2.000 linhas para mudar uma função de 30 é desperdício. Indique a região: *"Leia `<arquivo>` linhas 45–80."* Quando o agente precisar do resto, ele pede — e essa decisão é dele, não sua.

Exceção: arquivo curto (< 200 linhas) ou quando você não sabe onde está o trecho.

### 3. Um assunto por sessão

Sessão que mistura "corrigir o bug do login" com "refatorar outro módulo" com "atualizar a documentação" degrada rapidamente. Cada assunto traz seu próprio contexto, e a soma ultrapassa o limite útil.

Uma sessão, um objetivo. Se o objetivo mudou, considere sessão nova.

### 4. Não repita — referencie

Em vez de colar o conteúdo de uma nota do brain na mensagem, diga qual nota consultar. O agente tem acesso ao sistema de arquivos. Repetição gasta token e introduz risco de divergência entre o que você colou e o que o arquivo diz.

### 5. Resultado intermediário sai da conversa sem virar memória paralela

Lista, plano ou diagnóstico longo vai para o documento responsável (a especificação
ou a seção de execução dela). Quando ainda não há dono, use artefato temporário e
consolide ou descarte ao concluir. Na próxima sessão, o agente lê a fonte em vez de
reconstruir do histórico.

## Compactação intencional e contexto por etapa

Ao mudar de pesquisa para planejamento ou implementação, consolide somente:
objetivo, fatos com fonte, domínio e especificação aplicáveis, decisões, aceite,
arquivos permitidos e dúvidas. Em trabalho longo, a nova sessão lê essas referências
e o diff em vez de reprocessar a conversa.

Sugestão de hook não prova leitura. Meça a precisão da recuperação e o custo por
tarefa aceita conforme [Avaliação e Aprendizado](Avalia%C3%A7%C3%A3o%20e%20Aprendizado.md).

## Sinais de que a sessão degradou

- O agente repete algo que você já explicou.
- Ele contradiz uma instrução anterior na mesma sessão.
- As respostas ficam genéricas ("geralmente", "é recomendável") em vez de específicas ao projeto.
- Ele começa a inventar nomes de arquivo, função ou variável que não existem.

Quando dois ou mais desses sinais aparecerem, **inicie sessão nova** com o contexto correto carregado. Continuar é mais caro do que recomeçar.

## Ligado a

- [Decomposição de Tarefa](Decomposi%C3%A7%C3%A3o%20de%20Tarefa.md)
- [Spec-Driven Development](../07%20-%20Metodologia/Spec-Driven%20Development.md)
- [Como Usar Este Brain](../00%20-%20Protocolo/Como%20Usar%20Este%20Brain.md)
- [Delegação e Subagentes](Delega%C3%A7%C3%A3o%20e%20Subagentes.md)
- [Avaliação e Aprendizado](Avalia%C3%A7%C3%A3o%20e%20Aprendizado.md)
