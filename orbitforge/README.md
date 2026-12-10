# Orbitforge
Simulador de foguetes 2D (jogo original, inspirado em jogos de órbita), WebView Android. Tudo editável na aba Oficina: peças, corpos, física, mods JSON e scripts.
Mod: `{"name","settings":{},"parts":[{id,...}],"bodies":[{id,...}],"script":"corpo de function(v,dt,api)"}`; itens com mesmo `id` mesclam, `"remove":true` apaga.
Build: `ANDROID_HOME=/opt/android-sdk gradle assembleDebug`. Teste físico: `node tests/ascent.js`.

## Novidades 0.4.0
- Montagem: desfazer/refazer, encaixe automático de peças.
- Som procedural (motor, vento, estágio, explosão, pouso, conquista) — `audio.js`.
- Trajetória prevista no voo (órbita kepleriana + marcador de impacto).
- Missões e conquistas salvas no aparelho.
- Conteúdo: Tanque gigante, Motor Titã, Motor Íon, Ogiva, Perna de pouso (`crashBonus`), Painel grande e a lua Mira.
- Testes: `node tests/ascent.js`, `node tests/legs.js`.
