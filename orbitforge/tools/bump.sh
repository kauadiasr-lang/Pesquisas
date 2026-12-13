#!/usr/bin/env bash
# Sobe a versão em todos os lugares de uma vez: build.gradle (versionName + versionCode+1), APP_VERSION em ui.js e cabeçalho do README.
# Uso: bash tools/bump.sh 0.33.0 "Resumo da novidade"
set -eu; ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"; NEW="$1"; NOTE="${2:-}"
OLD=$(sed -n "s/.*versionName '\([^']*\)'.*/\1/p" app/build.gradle | head -1); CODE=$(sed -n 's/.*versionCode \([0-9]*\).*/\1/p' app/build.gradle | head -1); NC=$((CODE+1))
sed -i "s/versionCode $CODE/versionCode $NC/;s/versionName '$OLD'/versionName '$NEW'/" app/build.gradle
sed -i "s/APP_VERSION = '$OLD (build $CODE)'/APP_VERSION = '$NEW (build $NC)'/" app/src/main/assets/www/ui.js
python3 - "$NEW" "$NOTE" <<'P'
import sys; v,n=sys.argv[1:3]; s=open('README.md').read(); i=s.index('## Novidades '); open('README.md','w').write(s[:i]+'## Novidades %s\n\n- %s\n\n'%(v,n or 'a descrever')+s[i:])
P
echo "versão $OLD ($CODE) → $NEW ($NC)"
