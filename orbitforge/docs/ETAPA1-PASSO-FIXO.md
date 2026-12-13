# Etapa 1 — passo fixo de física com acumulador e interpolação visual

## O que mudou
- `www/timestep.js` (novo, global `OFStep`): acumulador de tempo com passo fixo `h = 1/60 s`, no máximo 5 passos por quadro, teto de 0,1 s de tempo real por quadro;
  o excesso é **descartado** (sem espiral de atraso). Tolerância de 1 ns para ruído de ponto flutuante.
- `www/ui.js` (`loop`): `Sim.stepWorld(w, dt*warp)` por quadro → `OFStep.advance(...)`, que chama `Sim.stepWorld(w, (1/60)*warp)` N vezes. O warp continua multiplicando o passo.
  Pausa/fim de voo zeram o acumulador. O dt do quadro vem de `F.last` (também no primeiro quadro).
- Interpolação (`OFStep.view`): para emitir efeitos (`OFGfx.emit/fxUpdate`) e desenhar (`drawFlight`), posição/ângulo das naves e `w.t` são trocados temporariamente por valores
  interpolados entre o passo anterior e o atual (arco curto no ângulo), restaurados em `finally`. Lógica de jogo (eventos, missões, autosave, áudio) usa sempre o estado real.
  Sem interpolação: warp > 5, sem nave viva, nave nova/sem snapshot, troca de corpo (SOI), deslocamento > 3×(v·passo+1).
- `sim.js`: **inalterado** (fórmulas, gravidade, aerodinâmica, calor e reentrada idênticos).

## Por quê
Antes, cada quadro chamava `stepWorld` com `dt` variável (≤0,05 s): a trajetória dependia do FPS e a malha de integração variava. Agora o nº e o tamanho dos passos não dependem do FPS
(30/60/120/144 Hz e FPS irregular dão o mesmo estado após N passos); o desenho fica suave em qualquer taxa.

## Limitações conhecidas
- O desenho mostra a nave até 1 passo (16,7 ms) atrás do estado real (inerente à interpolação; ≈125 m a 7,5 km/s).
- Quadros >0,083 s (5 passos) perdem tempo simulado (em vez de acumular atraso).
- Em warp > 5 não há interpolação (cada quadro mostra o estado real).
- Validado só em simulação (Chromium sem GPU), nunca em celular real.

## Testes
`tests/timestep.js` (em `tests/run-all.sh`): estado idêntico à referência de passo fixo em 30/60/120/144 Hz e FPS irregular; erro vs referência fina; stall; pausa/reset;
60 Hz exatos = 1 passo por quadro; vista interpolada (restauração exata, guardas); warp. QA visual: ver `docs/QA-VISUAL-SYNC.md`.
