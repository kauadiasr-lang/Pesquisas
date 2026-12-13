#!/usr/bin/env bash
# Compara a versão ATUAL com uma versão anterior do código (revisão git) no MESMO instante simulado, com aleatório cosmético semeado por quadro.
# Uso: bash tools/visual-versoes.sh [REV]      (padrão: 24528d0 = código da 0.32.9 antes da Etapa 1)
# Não mexe em tools/baselines/visual (referências oficiais): gera as referências temporárias em $OF_QA_OUT/visual-versoes/.
set -eu
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"; REV="${1:-24528d0}"
OUT="${OF_QA_OUT:-/tmp/orbitforge-qa}/visual-versoes"; rm -rf "$OUT"; mkdir -p "$OUT/rev" "$OUT/ref"
GITTOP=$(git rev-parse --show-toplevel); PREFIX=$(git rev-parse --show-prefix)
git -C "$GITTOP" archive "$REV" "${PREFIX}app/src/main/assets/www" | tar -x -C "$OUT/rev"
export NODE_PATH="${NODE_PATH:-$(npm root -g 2>/dev/null)}"
OF_QA_OUT="$OUT/q-ref" OF_WWW="$OUT/rev/${PREFIX}app/src/main/assets/www" node tools/visual.js --modo sync --base "$OUT/ref" --update | tail -1
OF_QA_OUT="$OUT/q-atual" node tools/visual.js --modo sync --base "$OUT/ref"
