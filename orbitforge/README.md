# Orbitforge
Simulador de foguetes 2D (jogo original, inspirado em jogos de órbita), WebView Android. Tudo editável na aba Oficina: peças, corpos, física, mods JSON e scripts.
Mod: `{"name","settings":{},"parts":[{id,...}],"bodies":[{id,...}],"script":"corpo de function(v,dt,api)"}`; itens com mesmo `id` mesclam, `"remove":true` apaga.
Build: `ANDROID_HOME=/opt/android-sdk gradle assembleDebug`. Teste físico: `node tests/ascent.js`.

## Novidades 0.5.0

- **Girar peças**: botão *Girar ⟳* (peça selecionada ou da paleta). Motores girados empurram de lado; o espelho gira junto.
- **Montagem mais fácil**: arraste da paleta e veja a sombra verde do encaixe antes de soltar; arraste uma peça colocada para movê-la (com desfazer); dois dedos movem/dão zoom.
- **Desacoplador radial** (`dec_r`) para boosters sólidos laterais + exemplo *Foguete Beta*.
- **Paraquedas**: em cima da cápsula (`chute`) ou *Paraquedas pequeno* (`chute_s`), que também pode ser girado para o lado.
- **Mapa redesenhado**: enquadra a órbita sozinho, botões de foco (corpos / minha nave / enquadrar), cartão da órbita (Ap, Pe, período, tempo até Pe/Ap), marcador "Você", barra de escala.
- Correções visuais em telas pequenas/retrato (HUD, botões, painel de montagem).
- Testes: `node tests/radial.js`.

## Novidades 0.4.0
- Montagem: desfazer/refazer, encaixe automático de peças.
- Som procedural (motor, vento, estágio, explosão, pouso, conquista) — `audio.js`.
- Trajetória prevista no voo (órbita kepleriana + marcador de impacto).
- Missões e conquistas salvas no aparelho.
- Conteúdo: Tanque gigante, Motor Titã, Motor Íon, Ogiva, Perna de pouso (`crashBonus`), Painel grande e a lua Mira.
- Testes: `node tests/ascent.js`, `node tests/legs.js`.
