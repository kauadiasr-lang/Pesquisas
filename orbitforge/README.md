# Orbitforge
Simulador de foguetes 2D (jogo original, inspirado em jogos de órbita), WebView Android. Tudo editável na aba Oficina: peças, corpos, física, mods JSON e scripts.
Mod: `{"name","settings":{},"parts":[{id,...}],"bodies":[{id,...}],"script":"corpo de function(v,dt,api)"}`; itens com mesmo `id` mesclam, `"remove":true` apaga.
Build: `ANDROID_HOME=/opt/android-sdk gradle assembleDebug`. Teste físico: `node tests/ascent.js`.
