---
title: "Dados Pessoais e LGPD no Backend"
tipo: nucleo
status: ativo
quando: "Ao coletar, armazenar, retornar, registrar em log ou enviar a terceiros qualquer dado que identifique uma pessoa."
tags:
  - segurança
  - privacidade
  - lgpd
  - dados-pessoais
  - REG-SEC-011
atualizado: 2026-11-29
---

# Dados Pessoais e LGPD no Backend

> **REG-SEC-011 — Minimização de dado pessoal por padrão.**

A LGPD (Lei nº 13.709/2018) trata o backend como o ponto central de tratamento: coletar, armazenar, transmitir e até **apagar** são operações de tratamento de dado pessoal. No mercado brasileiro isso deixou de ser diferencial e virou requisito contratual e de auditoria.

**Escopo desta nota:** prática de engenharia. Enquadramento legal, base legal aplicável e resposta a incidente são decisão do jurídico ou do encarregado de dados — traga a dúvida para eles em vez de decidir sozinho.

## O que conta como dado pessoal

Qualquer informação que identifique ou torne identificável uma pessoa: nome, e-mail, telefone, CPF, endereço, IP, identificador de dispositivo, foto, geolocalização, e a combinação de dados que isoladamente não identificariam.

A lei distingue **dado pessoal sensível** — origem racial ou étnica, convicção religiosa, opinião política, filiação sindical, dado referente à saúde ou à vida sexual, dado genético ou biométrico. Exige proteção reforçada; no backend, trate como "nunca retornar sem necessidade, nunca registrar em log, nunca enviar a terceiro".

## Princípios que viram regra de código

| Princípio | Tradução para o backend |
| --- | --- |
| **Necessidade** | Não colete campo que o produto não usa. Não devolva na resposta campo que o cliente não exibe. |
| **Finalidade** | Dado coletado para uma coisa não é reaproveitado para outra sem nova base. |
| **Transparência** | O titular entende o que está sendo coletado, no momento da coleta. |
| **Segurança** | As demais regras desta área 04. |
| **Livre acesso** | O produto precisa oferecer caminho para o titular ver, corrigir e excluir. |

O ponto de maior impacto é **necessidade**, e ele começa na **serialização de saída**: se o contrato de saída mostra nome e status, a resposta não precisa trazer CPF e endereço. Payload inflado é dado pessoal viajando, entrando em cache e aparecendo em log sem que ninguém tenha decidido isso. Saída enxuta é a medida de privacidade mais eficaz que o backend pode tomar.

## Onde o dado vaza sem ninguém perceber

**Log e monitoramento.** Registrar o objeto do usuário inteiro em produção despeja tudo — CPF, e-mail — no arquivo de log e na ferramenta. Log leva identificador, nunca conteúdo: `{ user_id, action, correlation_id }`.

**Resposta de erro.** Exceção que ecoa o payload ou o dado parcial no corpo da resposta entrega dado a quem não devia ver. O tratador central de erros formata a resposta; o detalhe vai para o log com identificador.

**Auditoria.** A trilha de auditoria grava mudanças — é dado de negócio e herda as regras do dado original: acesso restrito, retenção definida.

**E-mail.** E-mail transacional com dado pessoal (nome, CPF) precisa dos mesmos cuidados: destinatário certo, conteúdo mínimo, e o corpo tratado como HTML (REG-SEC-001).

**Backup e imagem.** Backup de banco e imagem Docker carregam o que o dado original carrega. Ver [Armazenamento no Backend](Armazenamento%20no%20Backend.md) e [Segredos e Configuração](Segredos%20e%20Configura%C3%A7%C3%A3o.md).

## Serialização e retenção

- **Mascare por padrão** o que não precisa estar visível: CPF, cartão, telefone. Revelar é ação explícita.
- **Retenção definida**: quanto tempo cada dado vive e quando é apagado — registro em ADR; o fluxo de "apagar meus dados" é um caminho de produto, não um script ad-hoc.
- **Soft delete não é apagamento.** Registro com exclusão lógica continua sendo tratamento de dado; para direito de exclusão, apagamento real ou anonimização.
- **Dado sensível não vai para resposta compartilhável, log nem relatório sem restrição de acesso.**

## Dado de teste

Dado real de produção nunca vai para ambiente de teste, seed ou fixture. Use gerador de dado falso em factories e seeds. Fixture com CPF real é vazamento versionado, pelo mesmo motivo que segredo no repositório (REG-SEC-008, em [Segredos e Configuração](Segredos%20e%20Configura%C3%A7%C3%A3o.md)).

## Como verificar

- Percorrer um fluxo completo lendo as respostas da API: cada campo retornado é justificado pelo contrato?
- Ler o que o log efetivamente gravou depois de um fluxo real: algum CPF ou e-mail apareceu?
- Conferir que nenhum dado pessoal aparece em URL.
- Conferir que a auditoria registra o quem/quando/onde sem copiar conteúdo desnecessário.

## Ligado a

- [Armazenamento no Backend](Armazenamento%20no%20Backend.md)
- [Segredos e Configuração](Segredos%20e%20Configura%C3%A7%C3%A3o.md)
- [Requisições, CORS e CSRF](Requisi%C3%A7%C3%B5es%2C%20CORS%20e%20CSRF.md)
