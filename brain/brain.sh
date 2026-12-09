#!/bin/sh
# O QUE É: interface pública e portátil da máquina de conhecimento (Brain).
# O QUE FAZ: resolve a raiz do repositório, captura o estado do Git, escolhe o
# utilitário de brain/_bin/comandos e executa Node direto no host, com um lock simples.
# Sem Docker e sem dependências externas — apenas Git e Node.
# COMO USAR: execute na raiz, por exemplo `./brain/brain.sh iniciar`. Sem ação,
# assume `sincronizar`. Comandos públicos:
#   iniciar|sincronizar  atualizam derivados e mostram pendências;
#   finalizar           atualiza, verifica e falha se houver deriva;
#   registrar NOTA...   grava hashes após revisão semântica das notas/fontes;
#   conferir [--base REF] [--json]  confere hashes e alterações sem reescrever derivados;
#   deriva              alias de conferir;
#   nova DOMINIO NOME   cria especificação contínua em rascunho;
#   adr TITULO          cria proposta de ADR em rascunho;
#   verificar           checa estrutura, metadados e links Markdown.
#   metricas [status|ligar|desligar]  controla a coleta local.
#   metricas [--resumo] [--json]  consulta métricas locais.
#   metricas limpar --confirmar  apaga o histórico local e atualiza o HTML.
#   metricas --registrar-avaliacao < JSON  registra uma avaliação explícita.
#   modelos-executados [--turno ID | --turnos N]  consulta a execução no Codex.
#   roteamento [status|ligar|desligar]  escolhe o modo local de modelos.
#   harness [--base REF] verifica estrutura, diff e contrato existente dos hooks.
#   classificar FLUXO JUSTIFICATIVA [CAMINHOS] planeja o fluxo em caminhos sensíveis;
#   classificar --verificado FLUXO JUSTIFICATIVA registra a verificação do diff sensível.
# O setup usa preparar internamente para criar a base de Projeto/ e atualizar derivados.
# Não invoque os utilitários mutantes diretamente: este wrapper fornece snapshot
# do Git e lock para serializar mutações.
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$ROOT"
ACTION=${1:-sincronizar}
if [ "$#" -gt 0 ]; then shift; fi
# O cliente gráfico pode iniciar sem o PATH do shell de login.
NODE_BIN=$(command -v node || sh -lc 'command -v node' 2>/dev/null || true)
if [ -z "$NODE_BIN" ]; then
  for candidate in "${HOME:-}/.local/bin/node" "${HOME:-}/.local/lib/node-"*/bin/node \
    "${HOME:-}/.volta/bin/node" "${HOME:-}/.fnm/aliases/default/bin/node" \
    "${HOME:-}/.nvm/versions/node/"*/bin/node /usr/local/bin/node /opt/homebrew/bin/node /usr/bin/node; do
    if [ -x "$candidate" ]; then NODE_BIN=$candidate; break; fi
  done
fi
if [ -z "$NODE_BIN" ]; then
  echo 'Brain: Node indisponível. Confira o PATH e execute ./brain/brain.sh iniciar ou finalizar.' >&2
  if [ "$ACTION" = hook ]; then
    case "${2:-}:${1:-}" in
      claude:PreToolUse) exit 2 ;;
      gemini:Stop|devin:Stop) printf '%s\n' '{}' ;;
      gemini:*) printf '%s\n' '{"injectSteps":[{"systemMessage":{"systemMessage":"Brain: Node indisponível. Consulte brain/INDICE.md."}}]}' ;;
      *) printf '%s\n' '{"systemMessage":"Brain: Node indisponível. Consulte brain/INDICE.md."}' ;;
    esac
    exit 0
  fi
  exit 1
fi

case "$ACTION" in
  hook) exec "$NODE_BIN" "$ROOT/brain/_bin/hooks/adaptador-agentes.cjs" "$@" ;;
  metricas) exec "$NODE_BIN" "$ROOT/brain/_bin/hooks/adaptador-agentes.cjs" metricas "$@" ;;
  modelos-executados) exec "$NODE_BIN" "$ROOT/brain/_bin/comandos/modelos-executados.cjs" "$@" ;;
  roteamento) exec "$NODE_BIN" "$ROOT/brain/_bin/hooks/adaptador-agentes.cjs" roteamento "$@" ;;
  preparar|iniciar|sincronizar|finalizar|registrar|conferir) SCRIPT=manter.cjs ;;
  deriva) ACTION=conferir; SCRIPT=manter.cjs ;;
  nova) SCRIPT=nova-mudanca.cjs ;;
  adr) SCRIPT=novo-adr.cjs ;;
  verificar) SCRIPT=verificar.cjs ;;
  harness) SCRIPT=harness.cjs ;;
  classificar) SCRIPT=classificar.cjs ;;
  *) echo 'Uso: ./brain/brain.sh iniciar|sincronizar|finalizar|registrar nota.md [...]|conferir|nova dominio nome|adr titulo|verificar|harness [--base REF]|classificar [--verificado] fluxo justificativa [caminhos]' >&2; exit 1 ;;
esac
LOCK_KEY=$(printf '%s' "$ROOT" | cksum)
LOCK="${TMPDIR:-/tmp}/brain-lock-$(id -u)-${LOCK_KEY%% *}"
mkdir -m 700 "$LOCK" 2>/dev/null || { echo 'Brain ocupado por outra manutenção; tente novamente.' >&2; exit 1; }
SNAPSHOT=
trap 'rm -f "${SNAPSHOT:-}" "$LOCK/assinatura-finalizacao"; rmdir "$LOCK" 2>/dev/null || true' EXIT
trap 'exit 1' HUP INT TERM
SNAPSHOT=$(mktemp)
capture_git() {
  GIT_OPTIONAL_LOCKS=0 git status --porcelain=v2 --branch -z --untracked-files=all > "$SNAPSHOT"
}
if [ "$SCRIPT" = manter.cjs ] || [ "$SCRIPT" = classificar.cjs ] || [ "$SCRIPT" = harness.cjs ]; then
  if ! capture_git; then
    echo 'Brain: snapshot do Git indisponível; comando interrompido.' >&2
    exit 1
  fi
fi
if [ "$SCRIPT" = manter.cjs ]; then
  set -- "$ACTION" "$@"
fi
if [ "$ACTION" = finalizar ]; then
  "$NODE_BIN" "$ROOT/brain/_bin/comandos/$SCRIPT" "$@" < "$SNAPSHOT" 3> "$LOCK/assinatura-finalizacao"
  if ! capture_git; then
    echo 'Brain: conferência passou, mas o snapshot final do Git não pôde ser obtido.' >&2
    exit 1
  fi
  "$NODE_BIN" "$ROOT/brain/_bin/comandos/$SCRIPT" confirmar-finalizacao "$LOCK/assinatura-finalizacao" < "$SNAPSHOT"
else
  "$NODE_BIN" "$ROOT/brain/_bin/comandos/$SCRIPT" "$@" < "$SNAPSHOT"
fi
