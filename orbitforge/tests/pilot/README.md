# Piloto automático: viagem ida e volta à Luna (sem trapaça)

Scripts que "jogam" o simulador de física (`sim.js`) em Node, usando só os controles do jogo
(gás, estágio, SAS, aceleração de tempo no espaço). Nada de teletransporte nem de editar o estado.
Para planejar queimas, o piloto testa a trajetória em **cópias** do mundo (como o mapa faz).

Ordem (rodar dentro de `tests/pilot/`, cada passo lê o `.json` do anterior):
`p1_ascent` → `p2_tli` → `p3_tli_exec` → `p4_capture` → `p5_circ` → `p6_land` → `p7_ascent` → `p8_tei_scan` → `p9_tei` → `p10_entry`

Projeto da nave: `tests/design-moon.js` (2 estágios, RTG, 3 tanques L no módulo de cima, escudo, paraquedas, pernas).

Lições (viraram regras do piloto):
- O SAS ligado gasta 120 W; só com RTG (110 W) a bateria zera em ~12 h de viagem. Desligar o SAS no coast.
- Alinhar a atitude antes de queimar; com TWR ~20 na Luna, só 45 % de gás até inclinar a trajetória.
- O paraquedas só deve ser armado abaixo de ~230 m/s (senão abre rápido demais).
- Δv: o primeiro projeto sobrava 240 m/s na órbita lunar e a ejeção pedia ~270 → faltava um tanque.
