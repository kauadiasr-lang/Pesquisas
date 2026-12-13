#!/usr/bin/env bash
# Verificação única do Orbitforge: sintaxe → versões → física → interface → build do APK → validação do APK → relatório.
# Uso:  bash tools/verify.sh [--no-build] [--no-ui] [--no-phys]
# Saída (FORA do projeto): $OF_QA_OUT/<versão>/  (padrão /tmp/orbitforge-qa). Nunca grava APK no repositório.
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT" || exit 1
WWW=app/src/main/assets/www
BUILD=1; UI=1; PHYS=1; GOLD=1; VIS=0; VSYNC=0; VREV=24528d0; RES=0; BENCH=0; STAB=0; STABMIN=3
for a in "$@"; do case "$a" in --no-build) BUILD=0;; --no-ui) UI=0;; --no-phys) PHYS=0;; --no-golden) GOLD=0;; --visual) VIS=1;; --visual-sync) VSYNC=1;; --visual-sync=*) VSYNC=1; VREV=${a#--visual-sync=};; --res) RES=1;; --bench) BENCH=1;; --stab) STAB=1;; --stab=*) STAB=1; STABMIN=${a#--stab=};; --all) VIS=1; VSYNC=1; RES=1; BENCH=1; STAB=1; STABMIN=10;; esac; done
export NODE_PATH="${NODE_PATH:-$(npm root -g 2>/dev/null)}" ANDROID_HOME="${ANDROID_HOME:-/opt/android-sdk}"
VER=$(sed -n "s/.*versionName '\([^']*\)'.*/\1/p" app/build.gradle | head -1); CODE=$(sed -n 's/.*versionCode \([0-9]*\).*/\1/p' app/build.gradle | head -1)
OUT="${OF_QA_OUT:-/tmp/orbitforge-qa}/$VER"; LOGS="$OUT/logs"; rm -rf "$LOGS"; mkdir -p "$LOGS"; STEPS="$OUT/steps.tsv"; : > "$STEPS"
BT=$(ls -d "$ANDROID_HOME"/build-tools/* 2>/dev/null | sort -V | tail -1)
fails=0; t0=$(date +%s)
rec() { printf '%s\t%s\t%s\t%s\n' "$1" "$2" "$3" "$4" >> "$STEPS"; [ "$2" = FAIL ] && fails=$((fails+1)); printf '%-6s %-28s %s\n' "$2" "$1" "$4"; }

# 1) sintaxe de todos os scripts do jogo
bad=""; for f in $WWW/*.js; do node --check "$f" >"$LOGS/syntax.log" 2>&1 || bad="$bad $(basename $f)"; done
[ -z "$bad" ] && rec sintaxe PASS 0 "$(ls $WWW/*.js | wc -l) scripts sem erro" || rec sintaxe FAIL 0 "erro em:$bad"

# 2) versões coerentes (build.gradle × APP_VERSION × README)
UIV=$(sed -n "s/.*APP_VERSION = '\([^']*\)'.*/\1/p" $WWW/ui.js | head -1); RDV=$(sed -n 's/^## Novidades \([0-9.]*\).*/\1/p' README.md | head -1)
if [ "$UIV" = "$VER (build $CODE)" ] && [ "$RDV" = "$VER" ]; then rec versoes PASS 0 "gradle=$VER($CODE) ui='$UIV' readme=$RDV"; else rec versoes FAIL 0 "gradle=$VER($CODE) ui='$UIV' readme=$RDV"; fi

# 3) física e simulação
if [ $PHYS = 1 ]; then s=$(date +%s); if sh tests/run-all.sh > "$LOGS/fisica.txt" 2>&1; then rec fisica PASS $(( $(date +%s)-s )) "$(grep -c '^OK' $LOGS/fisica.txt) testes OK"; else rec fisica FAIL $(( $(date +%s)-s )) "$(grep -c '^FAIL' $LOGS/fisica.txt) falhas: $(grep '^FAIL' $LOGS/fisica.txt | head -3 | tr '\n' ' ')"; fi; fi

# 4) interface (3 em paralelo)
if [ $UI = 1 ]; then s=$(date +%s); mkdir -p "$LOGS/ui"
  grep -v '^#' tools/ui-tests.txt | xargs -P 3 -I{} sh -c 'if node tests/ui/{}.js > "'$LOGS'/ui/{}.log" 2>&1; then echo "OK   ui {}"; else echo "FAIL ui {}"; fi' > "$LOGS/interface.txt"
  n=$(grep -c '^OK' "$LOGS/interface.txt"); f=$(grep -c '^FAIL' "$LOGS/interface.txt")
  [ "$f" = 0 ] && rec interface PASS $(( $(date +%s)-s )) "$n testes OK" || rec interface FAIL $(( $(date +%s)-s )) "$f falhas: $(grep '^FAIL' $LOGS/interface.txt | tr '\n' ' ')"; fi

# 4b) regressão de física (trajetórias de referência)
if [ $GOLD = 1 ]; then s=$(date +%s); if GOLDEN_OUT="$OUT/golden.json" node tools/golden.js > "$LOGS/golden.txt" 2>&1; then rec golden PASS $(( $(date +%s)-s )) "$(grep -c '^PASS' $LOGS/golden.txt) cenários idênticos à referência"; else rec golden FAIL $(( $(date +%s)-s )) "$(grep '^FAIL' $LOGS/golden.txt | head -2 | tr '\n' ' ')"; fi; fi
# 4c) regressão visual
if [ $VIS = 1 ]; then s=$(date +%s); if VISUAL_OUT="$OUT/visual.json" node tools/visual.js > "$LOGS/visual.txt" 2>&1; then rec visual PASS $(( $(date +%s)-s )) "$(tail -1 $LOGS/visual.txt | sed 's/VISUAL: OK - //')"; else rec visual FAIL $(( $(date +%s)-s )) "$(grep -c '^FAIL' $LOGS/visual.txt) cena(s): $(grep '^FAIL' $LOGS/visual.txt | head -3 | cut -c1-70 | tr '\n' ' ')"; fi; fi
# 4c2) comparação visual entre versões no mesmo instante simulado (modo sync; revisão VREV como referência temporária)
if [ $VSYNC = 1 ]; then s=$(date +%s); if bash tools/visual-versoes.sh "$VREV" > "$LOGS/visual-sync.txt" 2>&1; then rec visual-sync PASS $(( $(date +%s)-s )) "vs $VREV: $(tail -1 $LOGS/visual-sync.txt | sed 's/VISUAL: OK - //')"; else rec visual-sync FAIL $(( $(date +%s)-s )) "vs $VREV: $(grep -c '^FAIL' $LOGS/visual-sync.txt) cena(s): $(grep '^FAIL' $LOGS/visual-sync.txt | head -3 | cut -c1-70 | tr '\n' ' ')"; fi; fi
# 4d) resoluções e controles
if [ $RES = 1 ]; then s=$(date +%s); if RES_OUT="$OUT/resolucoes.json" node tools/resolucoes.js > "$LOGS/resolucoes.txt" 2>&1; then rec resolucoes PASS $(( $(date +%s)-s )) "$(grep -c '^PASS' $LOGS/resolucoes.txt) checagens OK"; else rec resolucoes FAIL $(( $(date +%s)-s )) "$(grep '^FAIL' $LOGS/resolucoes.txt | head -2 | tr '\n' ' ')"; fi; fi
# 4e) benchmark de desempenho (compara com tools/baselines/bench.json)
if [ $BENCH = 1 ]; then s=$(date +%s); if node tools/bench.js --out "$OUT/benchdir" > "$LOGS/bench.txt" 2>&1; then rec bench PASS $(( $(date +%s)-s )) "sem regressão (tolerância 30%)"; else rec bench FAIL $(( $(date +%s)-s )) "$(grep REGRESS $LOGS/bench.txt | head -2 | tr '\n' ' ')"; fi;  fi
# 4f) estabilidade prolongada
if [ $STAB = 1 ]; then s=$(date +%s); if STAB_OUT="$OUT/estabilidade.json" node tools/estabilidade.js --min $STABMIN > "$LOGS/estabilidade.txt" 2>&1; then rec estabilidade PASS $(( $(date +%s)-s )) "${STABMIN} min sem erros, memória estável"; else rec estabilidade FAIL $(( $(date +%s)-s )) "$(grep '^FAIL' $LOGS/estabilidade.txt | head -2 | tr '\n' ' ')"; fi; fi

# 5) build e validação do APK
if [ $BUILD = 1 ]; then s=$(date +%s)
  if timeout 280 gradle --no-daemon -q assembleDebug > "$LOGS/gradle.txt" 2>&1; then
    SRC=app/build/outputs/apk/debug/app-debug.apk; APK="$OUT/Orbitforge-$VER-debug.apk"; cp "$SRC" "$APK"
    rec build PASS $(( $(date +%s)-s )) "$(du -k "$APK" | cut -f1) KB"
    # assinatura: precisa ser a MESMA chave de sempre (senão o celular recusa atualizar por cima)
    CERT=$("$BT/apksigner" verify --print-certs "$APK" 2>/dev/null | sed -n 's/.*certificate SHA-256 digest: //p' | head -1)
    [ "$CERT" = "$(cat tools/signing-cert.sha256)" ] && rec assinatura PASS 0 "certificado igual ao fixado (${CERT:0:12}…)" || rec assinatura FAIL 0 "certificado diferente: $CERT"
    "$BT/apksigner" verify "$APK" >"$LOGS/apksigner.txt" 2>&1 && rec apk-valido PASS 0 "apksigner verify ok" || rec apk-valido FAIL 0 "apksigner recusou"
    BAD=$("$BT/aapt2" dump badging "$APK" 2>/dev/null); echo "$BAD" > "$LOGS/badging.txt"
    PKG=$(echo "$BAD" | sed -n "s/^package: name='\([^']*\)' versionCode='\([^']*\)' versionName='\([^']*\)'.*/\1 \2 \3/p")
    PERMS=$(echo "$BAD" | sed -n "s/^uses-permission: name='\([^']*\)'.*/\1/p" | sort | tr '\n' ' ')
    MINS=$(echo "$BAD" | sed -n "s/^minSdkVersion:'\([0-9]*\)'.*/\1/p;s/^sdkVersion:'\([0-9]*\)'.*/\1/p" | head -1)
    [ "$PKG" = "com.orbitforge.game $CODE $VER" ] && rec apk-versao PASS 0 "$PKG, minSdk $MINS" || rec apk-versao FAIL 0 "esperado com.orbitforge.game $CODE $VER, veio: $PKG"
    [ "$PERMS" = "android.permission.VIBRATE " ] && rec apk-permissoes PASS 0 "só VIBRATE (100% offline)" || rec apk-permissoes FAIL 0 "permissões: $PERMS"
    unzip -l "$APK" | grep -q "assets/www/index.html" && rec apk-conteudo PASS 0 "assets/www presente" || rec apk-conteudo FAIL 0 "assets/www ausente"
  else rec build FAIL $(( $(date +%s)-s )) "gradle falhou (veja gradle.txt)"; fi
fi

node tools/report.js "$OUT" "$VER" "$CODE" $(( $(date +%s)-t0 )) > /dev/null 2>&1
echo "---"; echo "relatório: $OUT/relatorio.md"; [ $fails = 0 ] && { echo "RESULTADO: APROVADO"; exit 0; } || { echo "RESULTADO: REPROVADO ($fails)"; exit 1; }
