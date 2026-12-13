#!/usr/bin/env bash
# Gera um APK pronto para entregar: roda toda a verificação, valida o APK e escreve o relatório e as instruções de instalação.
# Uso: bash tools/release.sh            (verificação padrão, ~2 min)
#      bash tools/release.sh --all      (inclui visual, resoluções, benchmark e 10 min de estabilidade, ~30 min)
# O APK fica FORA do repositório: $OF_QA_OUT/<versão>/Orbitforge-<versão>-debug.apk  (a entrega é pelo chat; APKs não vão para o git).
set -u; ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"
bash tools/verify.sh "$@"; rc=$?
VER=$(sed -n "s/.*versionName '\([^']*\)'.*/\1/p" app/build.gradle | head -1); OUT="${OF_QA_OUT:-/tmp/orbitforge-qa}/$VER"; APK="$OUT/Orbitforge-$VER-debug.apk"
if [ $rc -ne 0 ] || [ ! -f "$APK" ]; then echo "ENTREGA BLOQUEADA: a verificação falhou (veja $OUT/relatorio.md)"; exit 1; fi
SHA=$(sha256sum "$APK" | cut -d' ' -f1); SZ=$(du -k "$APK" | cut -f1)
cat > "$OUT/LEIA-ME-INSTALAR.txt" <<EOF
Orbitforge $VER — instalação no Android
1. Baixe o arquivo Orbitforge-$VER-debug.apk (recebido no chat).
2. Abra o arquivo. Se o Android pedir, permita "instalar apps desconhecidos" para o app que abriu o arquivo.
3. Toque em Atualizar (seus saves ficam, pois a assinatura é a mesma). Se aparecer "app não instalado / conflito", desinstale a versão antiga e instale de novo (isso apaga os saves locais).
4. Rode o roteiro curto em docs/QA-CELULAR.md e me mande o resultado.
Tamanho: ${SZ} KB · SHA-256: $SHA
EOF
echo "---"; echo "APK pronto: $APK ($SZ KB)"; echo "SHA-256: $SHA"; echo "Relatório: $OUT/relatorio.md"; echo "Instruções: $OUT/LEIA-ME-INSTALAR.txt"
