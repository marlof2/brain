---
name: brain-init
description: Preenche a camada Projeto de um Brain já instalado com a documentação e o código do repositório atual. Use quando as pastas iniciais existem e o usuário pede para mapear Produto, Domínio, Especificações, Design Técnico, Decisões e Registros.
---

# Inicialização do conhecimento do projeto

**Resultado:** a estrutura deixada pelo `brain-setup` ganha o conhecimento do
repositório em atendimento. `Produto/` recebe a visão e o escopo sustentados por
fontes de produto. `Domínio/` recebe os conceitos e regras de negócio compartilhadas.
As especificações documentam os recursos críticos ou pedidos.

**Pré-condições:** Brain instalado, `./brain/brain.sh verificar` passando e
escopo de escrita autorizado em `brain/Projeto/`. Use `brain-setup` quando
faltarem a estrutura inicial ou as integrações. Use `brain-audit` para revisão
de um Brain que já tenha conhecimento preenchido.

## Regras que governam a skill

- Não invente requisito, justificativa arquitetural ou regra de negócio. Nota
  de fato derivado do código recebe `origem: engenharia-reversa` e
  `status: a-validar`; ADR proposto fica `rascunho`, com a mesma `origem`. Só o
  desenvolvedor promove para `ativo`. Princípio em **Mapeamento de Projeto
  Existente**, localizado pelo índice.
- Intenção de produto (para quem, por quê, fora de escopo) não está no código:
  pergunte ou registre como lacuna.
- Use os modelos de `brain/Nucleo/_Templates/`. Toda nota que descreve fontes
  do repositório declara seus caminhos reais em `arquivos:`.
- Crie poucas notas, cada uma com fonte. Uma regra mora em um lugar; regra
  compartilhada por vários recursos vai para `Domínio/`.

## Procedimento

1. **Identifique o tipo de projeto.** Rode `./brain/brain.sh sincronizar` e leia
   `brain/Projeto/_Inventário do Projeto.md`, que extrai rotas, controllers,
   modelos, testes e dependências da aplicação Laravel (raiz ou `api/`). Sem
   código de aplicação → **projeto novo**. Com rotas, módulos ou modelos → **projeto
   existente**. Comece pelos guias e rascunhos do setup. Se a camada já tiver
   conhecimento preenchido, use `brain-audit` para revisar ou completar as lacunas.
   Antes de mapear um projeto existente, avalie os sinais de porte com o
   inventário. Muitos módulos ou contextos independentes, vários serviços
   ou volume que inviabilize uma rodada de revisão humana são razões para
   aplicar o recorte gradual da etapa 4 já na primeira rodada.
2. **Projeto novo:**
   1. Pergunte ao desenvolvedor, em uma única rodada: problema, público,
      proposta de valor, escopo inicial, fora de escopo e stack escolhida.
   2. Preencha `Produto/PRD.md` só com as respostas e a nota de contexto em
      `Design Técnico/` com a stack declarada.
   3. Proponha o ADR de fundação (stack, persistência, autenticação, testes)
      com `./brain/brain.sh adr fundacao-da-stack` (slug em minúsculas com
      hífens). Ajuste título, `quando` e tags gerados; fica em rascunho até a
      aprovação.
   4. Registre as respostas faltantes em `Registros/Pendencias-produto.md`
      (o instalador cria a nota; crie-a se faltar).
3. **Projeto existente,** por engenharia reversa proporcional ao recorte, nesta ordem:
   1. **Design Técnico:** stack, camadas, convenções, comandos de build e teste
      e integrações externas, extraídos dos manifestos, da configuração e da
      estrutura real. Atualize a nota de contexto em `Design Técnico/` e, se
      útil, crie uma nota de arquitetura.
   2. **Decisões:** escolhas já materializadas (autenticação, persistência,
      multiempresa, filas) viram uma proposta de ADR de fundação em `rascunho`,
      com o fato observado e a justificativa como lacuna, salvo se estiver
      documentada.
   3. **Produto:** use PRD, BRD, documentação de produto e decisões do projeto
      para preencher o PRD inicial. Use as respostas do desenvolvedor para
      completar a intenção. Módulos, rotas e telas observados no código ficam
      no inventário ou em nota de mapeamento marcada `a-validar`. Registre
      lacunas de intenção em `Registros/Pendencias-produto.md`.
   4. **Domínio:** identifique os contextos de negócio pelos módulos e modelos.
      Para cada regra que atravessa recursos ou canais (unicidade, isolamento
      por empresa, estados compartilhados), crie ou complete
      `Domínio/<Contexto>.md` com regras identificadas (ex.: `RES-001`), a
      fonte `arquivo:linha` e a marcação de engenharia reversa. Regra de um
      único recurso fica na especificação dele. A especificação que depende de
      um domínio declara `dominios:` com o caminho da nota.
   5. **Especificações:** somente para recursos críticos (autenticação,
      autorização, dados pessoais, pagamentos, integrações) ou pedidos pelo
      desenvolvedor. Siga a [engenharia reversa de recurso](references/especificacao-por-engenharia-reversa.md).
      Os demais ficam visíveis como fila na tabela de cobertura do inventário.
   6. **Registros:** dúvidas, divergências e comportamentos suspeitos (possível
      bug documentado como observado) em `Registros/Pendencias-produto.md`.
4. **Projetos grandes:** recomende ao desenvolvedor documentar
   `brain/Projeto/` em rodadas, com uma fundação inicial curta e um módulo
   ou fluxo crítico por vez. Use o inventário para explicar o porte e
   sugerir o primeiro recorte. Priorize impacto para o negócio, acesso e
   isolamento, dados pessoais, pagamentos, integrações ou dependências
   de outros módulos. Comece pelos itens críticos já autorizados e
   combine os próximos com o desenvolvedor. Cada rodada liga as
   especificações às regras compartilhadas em `Domínio/`, registra
   evidências e mantém a cobertura dos demais módulos visível no
   inventário. Derive do código apenas o comportamento observado e
   valide a intenção de Produto com o desenvolvedor. Se houver delegação
   autorizada, um leitor por contexto pode levantar fatos com
   `arquivo:linha` para a rodada atual.
5. **Feche:** execute `./brain/brain.sh verificar` e siga `brain-registrar`
   para revisar e registrar as notas com `arquivos:`, inclusive as novas.
   Encerre com `./brain/brain.sh finalizar`.

## Pontos de decisão

- Informação de produto ausente e desenvolvedor indisponível: registre a
  pendência e prossiga com o que é verificável.
- Código contradiz um documento existente: registre a divergência. Não escolha
  um lado sem o desenvolvedor.
- Recurso crítico sem nenhum teste ou validação visível: anote como achado na
  especificação. Não crie testes sem pedido explícito.

## Critérios de aceite

- PRD e nota de contexto com fonte ou pendência explícita para cada item.
- Pelo menos um ADR de fundação proposto ou a ausência justificada.
- Contextos de domínio do recorte identificados, com regras compartilhadas
  ligadas a fontes reais. Em projeto grande, recomendação de rodadas e fila
  de cobertura entregues ao desenvolvedor.
- Especificações apenas dos recursos críticos ou pedidos, com `arquivos:`.
- Toda inferência marcada `a-validar`; dúvidas registradas.
- `finalizar` sem pendências ou com as restantes explicadas.

## Próxima etapa

Apresente ao desenvolvedor as perguntas pendentes e as notas `a-validar` mais
importantes para validação. Depois, prossiga com o pedido original. Para
revisões futuras do conhecimento, use `brain-audit`; para especificar uma
mudança, `brain-especificar`.
