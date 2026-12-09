---
name: brain-audit
description: Revisa o conhecimento de um projeto em andamento contra o código e a configuração reais. Aponta lacunas, divergências, duplicidades e notas obsoletas em Produto, Domínio, Especificações, Design Técnico, Decisões e Registros, e corrige dentro do escopo autorizado. Use quando o Brain já tiver conhecimento estruturado e houver suspeita de deriva, em revisões periódicas ou quando brain-setup ou o desenvolvedor indicarem.
---

# Auditoria do conhecimento do projeto

**Objetivo:** que o conhecimento descreva o estado real do projeto, com uma
fonte por regra, sem repetir a inicialização.

**Pré-condições:** `brain/Projeto/` com conhecimento estruturado (se não, use
`brain-init`). Defina com o desenvolvedor o recorte (projeto inteiro, uma pasta
ou um contexto) e se a auditoria é só leitura ou pode corrigir notas. Sem
resposta, o recorte é a camada inteira e a escrita vale só se o pedido a
autorizou; sem autorização de escrita, entregue só o relatório.

## Procedimento

1. **Diagnóstico determinístico.**
   - `./brain/brain.sh conferir`: fontes alteradas sem revisão das notas.
   - `./brain/brain.sh verificar`: estrutura, metadados e links.
   - Consulte a tabela de cobertura do inventário para localizar módulos sem
     especificação e notas sem `arquivos:`. Com escrita autorizada, atualize-a
     por `./brain/brain.sh sincronizar`. Em leitura, use a versão existente e
     confirme as lacunas nas fontes atuais.
   - Confira evidências dos hooks. `./brain/brain.sh metricas status` informa
     se a coleta está ligada. Para consultar os registros disponíveis sem gerar
     o HTML, use `./brain/brain.sh metricas --resumo --json`. A coleta pode
     estar desligada ou o histórico em outro ambiente. Encaminhe falhas
     confirmadas para `brain-setup` e continue a auditoria do conhecimento.
2. **Planeje por pasta,** em ordem de impacto: Domínio, Especificações dos
   recursos críticos, Design Técnico, Decisões, Produto e Registros. Em recorte
   amplo, se o cliente oferecer subagentes de leitura e o usuário aceitar,
   delegue uma pasta ou um contexto por revisor. No Claude Code, o workflow
   `/brain-auditoria <tema>` cobre a investigação de um tema; proponha-o e
   aguarde o pedido.
3. **Revise cada nota contra as fontes**, lendo os arquivos de `arquivos:` e os
   pontos citados:
   - **divergência:** a nota afirma algo que o código não faz, ou o inverso;
   - **lacuna:** comportamento crítico ou regra compartilhada sem nota;
   - **duplicidade:** a mesma regra em duas notas; escolha a fonte e troque a
     outra por um link;
   - **obsolescência:** nota sobre código removido ou substituído;
   - **maturidade:** `a-validar` antiga, `ativo` sem fonte ou `rascunho`
     esquecido;
   - **Decisões:** ADR contrariado pelo código sem ADR posterior;
   - **Produto:** escopo do PRD que o código não sustenta, ou o inverso;
   - **Registros:** pendências resolvidas que continuam abertas.
4. **Classifique cada achado** com fonte (`arquivo:linha` e nota), prioridade e
   ação: corrigir a nota, perguntar ao desenvolvedor (intenção ou decisão) ou
   registrar como possível defeito do código. Divergência em que não se sabe
   se a nota ou o código está certo é decisão do desenvolvedor: mantenha o
   requisito e o status, marque o trecho como divergente com o comportamento
   observado (`arquivo:linha`) e o ID da pendência.
5. **Corrija dentro do escopo:** atualize prosa, `atualizado:`, `arquivos:` e
   links; remova a duplicidade apontando para a fonte única; marque como
   removido o que for obsoleto. Não promova `a-validar` sem confirmação. Não
   altere código: defeitos viram pendência em `Registros/Pendencias-produto.md`.
6. **Feche:** em leitura, relate os achados e a saída de `conferir`. Quando
   houver correções, use `brain-registrar` para revisar os vínculos e finalizar;
   execute também `./brain/brain.sh harness` se a infraestrutura do Brain mudou.

## Critérios de aceite

- Cada pasta do recorte revisada ou declarada fora do recorte.
- Cada achado com fonte, prioridade e ação. Os corrigidos aparecem no diff; os
  demais ficam registrados como pendência ou pergunta.
- Nenhuma regra com duas fontes vigentes no recorte.
- Problemas de configuração encaminhados para `brain-setup`, com a evidência.
- Pendências explicadas conforme o modo da auditoria, com `conferir` em leitura
  ou `finalizar` após as correções.

## Saída

Relatório curto: recorte, achados por pasta, correções aplicadas, perguntas ao
desenvolvedor, possíveis defeitos de código e limites (o que não foi lido).
Para mudanças de comportamento que surgirem, use `brain-especificar`.
