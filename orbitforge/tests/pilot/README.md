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

## e2e.js — comunicações ponta a ponta (≈2 min)
No MESMO mundo: lança a "Estação Alfa" (exemplo Relé/módulo de estação) até a órbita baixa, depois lança uma segunda nave igual, leva-a à Luna (transferência planejada em cópias do mundo, correção de meio de curso, captura) e mede a cobertura de sinal: a Luna bloqueia a visada direta e a estação em órbita da Terra serve de relé. Passa se houver amostras com sinal que só existem por causa da estação e amostras sem sinal atrás da Luna.
Observação: o centro de controle é uma rede global de antenas (vale o ponto da superfície da Terra mais próximo da nave); uma estação em órbita baixa só enxerga a Luna parte do tempo, porque a Terra bloqueia a linha.
