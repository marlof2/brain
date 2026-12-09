# Especificação de recurso por engenharia reversa

Use o modelo `brain/Nucleo/_Templates/Endpoint.md` (ou `Especificacao.md` para
recursos sem endpoint). No frontmatter, declare `origem: engenharia-reversa`,
`status: a-validar` e `arquivos:` com os caminhos de cada camada, relativos à
raiz. Sem `arquivos:`, a nota fica fora da tabela de cobertura. Em fonte
compartilhada (o arquivo de rotas), use `caminho#padrão` com os controllers do
recurso, por exemplo `routes/api.php#\b(?:EtiquetaController)\b`.

Preencha nesta ordem, cada item com `arquivo:linha`:

1. **Rotas e arquivos de cada camada** (transporte, contrato de entrada,
   aplicação, persistência, serialização), tirados do inventário e conferidos no
   código.
2. **Campos e validação,** tirados das regras do contrato de entrada. Cada regra
   fica marcada como observada.
3. **Regras de negócio,** tiradas da camada de aplicação ou de domínio, também
   marcadas como observadas. Regra que vale fora do recurso vai para
   `Domínio/` e a especificação aponta para ela.
4. **Respostas e erros:** o status de cada caminho e o formato do tratador
   central. O que não existir no código fica anotado como **ausente**.
5. **Permissões:** a permissão exigida por rota e o comportamento sem ela.
6. **Casos-limite:** os que o código trata e os que visivelmente não trata.
7. **Segurança:** o que existe (validação, hash, token, isolamento) e o que
   falta, com a regra REG-SEC aplicável.
8. **Cenários de teste:** os testes existentes e as lacunas. Não crie testes.

O valor está tanto no que o código faz quanto no que ele não faz. Comportamento
suspeito é registrado como observado e vira pendência; nunca é corrigido nem
promovido a regra nesta etapa.
