# Referências visuais (modo sync)
- **Origem do código:** Orbitforge 0.32.9 (build 164), revisão git `24528d062637725b92551aecc30c252da131f7c1` (`24528d0`), ANTES da Etapa 1 (sem `timestep.js`; passo variável por quadro).
- **Capturador:** `tools/visual.js --modo sync` (aleatório semeado por quadro; `requestAnimationFrame` com carimbos de 1/60 s; captura após exatamente 90 quadros; tempo simulado conferido = 1,5 s).
- **Condições:** Chromium headless (Playwright) sem GPU, DPR 1, `isMobile`, viewports 390×844, 844×390, 320×568, relógio falso pausado em 1000 ms, animações CSS desligadas, limite de diferença 0,05% (canal > 24).
- **Gerada com:** `OF_WWW=<www extraído de 24528d0> node tools/visual.js --modo sync --update` (código antigo; não é cópia da implementação nova).
- **Integridade:** `SHA256SUMS` nesta pasta. As referências originais (captura legada) estão preservadas em `../visual-pre-etapa1/`.
