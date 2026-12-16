# Testes de interface (Playwright, navegador headless)
Pré-requisito: `npm i -g playwright` (Chromium). Rode de qualquer pasta:
`NODE_PATH=$(npm root -g) node tests/ui/sv.js`

- `cr.js` salvamento corrompido/incompleto não quebra o jogo
- `sv.js` pausa, salvar e retomar voo
- `ec.js` economia (custo, recompensa, recuperação)
- `dk.js` botão ACOPLAR/DESACOPLAR no voo (acopla de verdade)
- `i18n-scan.js` varre as telas em inglês e lista texto ainda em português
- `rc.js` botões de translação RCS (segurar gasta combustível)
- `dt.js` integridade de dados: peças traduzidas, projetos só com peças existentes
- `bk.js` botão Voltar do Android no voo (fecha mapa, pausa, retoma)
- `lk.js` peças bloqueadas por missão
- `nd.js` nó de manobra
- `en.js` varre telas em inglês procurando texto não traduzido
- `tc.js` entrada por toque (montar, slider de gás, botões de giro)
- `an.js`, `co.js`, `ms.js` capturas de análise, dicas e missões

- `lay.js` — guarda de layout (inclui sobreposição entre mostrador, giro, CORTA/MÁX, ESTÁGIO e barra de aceleração): botão LANÇAR/ESTÁGIO/⋯ dentro da tela e sem rolagem horizontal em 6 tamanhos (retrato, paisagem baixa, tablet).

- `tb.js` — montagem por toque em retrato (412×915): toca peça na paleta + célula da grade (motor, tanque, cápsula) , desfaz/refaz e lança.
- `tf.js` — voo por toque em retrato: ESTÁGIO acende o motor (e liga a aceleração) e a barra de aceleração responde.
- `tf2.js` — fluxo de voo por toque em retrato: decolar, SAS, mapa, pausar/continuar, CORTA/MÁX.
- `tf3.js` — botões de giro ↺/↻ em retrato: sentidos opostos e comando zera ao soltar.
- `tf4.js` — multitoque (CDP, dois dedos): segurar giro enquanto arrasta a barra de aceleração; ambos respondem e o giro zera ao soltar.
- `jr.js` — jornada: Carreira, foguete padrão, ESTÁGIO por toque, sobe até 1 km; fundos descontam o lançamento e missão "Decolagem" paga 2000.
- `ht.js` — dica de superaquecimento (h_heat) aparece e é traduzida.
- `hl.js` — dica de pouso (h_land) para descida rápida com motor e sem paraquedas.
- `pt.js` — varredura de português restante no modo inglês (telas e abas principais).
- `tests/ui/mk.js`: teste de toques aleatórios (monkey) — 3 sementes × 700 toques, sem erro de JS (Chromium, não aparelho real).
- `tests/ui/tw.js`: o TWR do painel de montagem bate com a aceleração real na plataforma.
- `tests/ui/lw.js`: aviso de TWR baixo no construtor (pt/en).
- `tests/ui/ns.js`: aviso de nenhum motor em estágio.
- `tests/ui/nf.js`: aviso de motor sem combustível.
- `tests/ui/em.js`: dica de combustível do estágio esgotado.
- `tests/ui/wl.js`: warp máximo rumo ao planeta deixa janela de reação.
- `tests/ui/ap.js`: Ir ao Apoastro/Periastro.
- `tests/ui/an.js`: Ir ao Nó.
- `tests/ui/sn.js`: SAS MANOBRA.
- `tests/ui/dvo.js`: indicador de Δv para órbita no construtor.
- `tests/ui/vb.js`: vibração e botão na Ajuda.
- `tests/ui/st2.js`: status REENTRADA / ÓRBITA INSTÁVEL.

- `pn.js` — Pintura do foguete: editor persiste casco/destaque/padrão/emblema/texto, só 1 peça leva letreiro, Duplicar mantém, "Automática" limpa.
- `ex.js` exportar/importar progresso · `ac.js` controles e acessibilidade · `gd.js` tutorial guiado · `tl.js` telemetria · `ct.js` contratos · `tr2.js` árvore de progresso.
- `wn.js` — aviso antes de lançar (usa ?warn=1).
- `i18n-full.js` — auditoria de tradução em inglês (carreira, missões concluídas, pintura).
- `bl.js` — montagem: foguete alto cabe na tela ao abrir, Excluir/Lançar alcançáveis, painel de dados sem corte/sobreposição, aba Todas com liberadas primeiro (4 tamanhos).
- `cc.js` — paraquedas pequeno sobre a cápsula encaixa centralizado (meia célula).
- `uifit.js` — passe de interface 0.32.29: barra do voo numa linha e dentro da tela, ferramentas da montagem visíveis em paisagem, sem "-0", periastro "—" pousado, tabela de análise sem corte, dica/aviso fora do painel de dados, rótulo do mapa fora da barra de GÁS (6 tamanhos).
- `fx.js` — animações e partículas 0.32.30: explosão segue animando e parada no lugar da queda depois do fim do voo, teto de 620 partículas, reentrada em bainha contínua (sem "fios de cabelo"), fumaça e tranco na separação de estágio, poeira e tranco no pouso, sem tremor com "reduzir movimento", janela de fim de voo anima só ao abrir.
- `modscript.js` — aviso antes de rodar scripts de mod vindos de fora (importar progresso ou mod): padrão desliga só o script (peças e regras ficam), script desligado não roda em voo, "Importar e ativar", "Ligar script" em Oficina › Mods, cancelar não importa, progresso sem script importa direto.
- `worldio.js` — exportar/importar mundos: volta como mundo novo com projetos e naves nas mesmas posições, texto inválido ou cortado não cria nada, mundo com script pergunta (padrão desligado), limite de 12 mundos, mundo de teste superlotado abre com 40 naves vivas, acima do limite de naves só destroço some.
- `i18n-more.js` — tradução nas telas que o `i18n-full` não cobre: menu inicial e mundos, janelas da montagem, Oficina (corpos, mods, scripts), menus do voo, pausa, telemetria, frota, mapa (foco/alvo) e queda; DOM, atributos (aria-label/placeholder), canvas e avisos.
- `partfit.js` — arte × colisão de todas as peças (giradas e invertidas; arte fora da colisão e colisão sem arte), junção de peça invertida, pernas não recolhem pousada.
- `buildtools.js` — duplicar grupo, estágio em Vários, 400 ações aleatórias das ferramentas sem sobreposição.
- `merge.js` — tanques e vigas alinhados viram um desenho contínuo (regras de família, largura, giro, inversão e pintura; montagem e voo).
- `skirt.js` — carenagem em cunha só entre dois trechos de casco em pé e centrados (tanque, booster, bateria, desacoplador, colarinho); nunca com motor, cápsula, cone, paraquedas, adaptador, perna, viga, peça deitada ou fora do eixo.
- `fin.js` — aleta enflechada com a raiz no casco; o lado vem da posição (anch) no construtor e no voo, e a inversão antiga não vira a aleta de novo.
- `sfx2.js` — sons próprios: paraquedas, pernas (botão e automático), painéis, carenagem, encaixe no construtor e rugido do plasma na reentrada.
