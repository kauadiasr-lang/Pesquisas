# Orbitforge
Simulador de foguetes 2D (jogo original, inspirado em jogos de órbita), WebView Android. Tudo editável na aba Oficina: peças, corpos, física, mods JSON e scripts.
Mod: `{"name","settings":{},"parts":[{id,...}],"bodies":[{id,...}],"script":"corpo de function(v,dt,api)"}`; itens com mesmo `id` mesclam, `"remove":true` apaga.
Build: `ANDROID_HOME=/opt/android-sdk gradle assembleDebug`. Teste físico: `node tests/ascent.js`.

## Novidades 0.36.2

- Habilidades de voo dos tripulantes funcionando: Poupador (−10% combustível), Mão firme (giro suave e SAS mais firme), Painel solar esperto (+20%), Transferência rápida (bomba 2×), Acoplador (alcance +40%), Piloto de rover (−20% energia, rampas mais íngremes), Soldador (+25% carga lateral), Mestre da órbita (Δv por estágio), Astrônomo (janelas para planetas), Negociador (+10% em contratos) e XP de voo ao pousar

## Novidades 0.36.1

- Tripulantes na caminhada: traje e acessórios com efeito real (oxigênio, velocidade, pulo, bolsa, lanterna, câmera, rádio, consertos; traje Térmico novo); saúde com dano de queda; desmaio sem ar (perto da nave ou de uma caixa de O₂ ele acorda) e desmaio por força G no voo (8 G, 10 G com o traje Piloto G); amostras de solo pagas no pouso na Terra (3 por corpo valem cheio); bandeira no primeiro pouso tripulado de cada corpo; foto panorâmica com a Câmera; calor em Vulcano e Cinza, frio em Gelo, Nevo e Titã; traje rasgado com kit de reparo; caixa de oxigênio deixada no chão; noite escura sem lanterna; Memorial dos astronautas perdidos e recordes pessoais na Tripulação.

## Novidades 0.36.0

- Escudo térmico fino: só o meio círculo ablativo em colmeia, com ¼ da altura antiga. Saves e códigos de projeto antigos são ajustados sozinhos.
- Lados de fixação: cada peça só prende pelo lado feito para isso. Painéis solares, aletas e pernas prendem pela base; antenas, paraquedas e pontas, só por baixo; motores, pelo topo; embaixo do escudo térmico e do bocal, só um desacoplador ou porta de acoplamento.
- Desacoplador sob escudo alinhado vira carenagem até a base da peça presa no escudo.
- Interface completa como padrão, montador sem peças esticando, cápsula com paraquedas, paraquedas que abre sozinho, astronauta sem oxigênio no vácuo (ar respirável na Terra), recuperar foguete pousado, colônia sob cúpula, centro espacial animado.

## Novidades 0.35.1

- Foguete com visual mais profissional: casco branco ou prata por padrão, costuras finas, separadores escuros com nervuras, motores de metal com marca de calor, propulsores brancos e contornos mais leves.

## Novidades 0.35.0

- Interface nova em teste (desligada por padrão; Pausa → Interface nova): centro espacial sem abas, tripulação com botão próprio, montador com um foguete aberto e lista de salvos, luz lateral nas peças.

## Novidades 0.34.0

- Teste: interface de voo enxuta, opcional (Pausa → Interface). Sem as abas no voo (Montar/Missões/Oficina ficam na pausa), só altitude e velocidade grandes no canto (tocar abre o painel completo), manobra dentro do ⋯ e avisos como frase grande no meio da tela. Medido num celular de 390 de largura: 16 botões em vez de 22, a interface cobre 21% da tela em vez de 45%. Estudo feito com prints públicos do Spaceflight Simulator. Teste `leanhud`.

## Novidades 0.33.10

- Pernas de pouso só abrem pelo botão (antes abriam sozinhas abaixo de 600 m e sempre perto do chão). Recolhidas não descem: a nave apoia no motor, e não amortecem o pouso. Uma dica avisa uma vez ao descer perto do chão com elas recolhidas. Pousada, continua sem recolher. Teste `legbutton`.

## Novidades 0.33.9

- Tempo acelerado até ×2 000 000 (novos níveis ×500 000, ×1 000 000 e ×2 000 000). No espaço, sem motor, a órbita é calculada exata ("em trilhos") em vez de passo a passo: ×100 000 não trava mais (50 ms → 1,8 ms por passo com 30 naves). O salto para sozinho na entrada da atmosfera e entra na influência das luas no ponto certo. Teste `railwarp`.

## Novidades 0.33.8

- Tombar só quebra pelo impacto; roda única não equilibra

## Novidades 0.33.7

- Excluir projeto e confirmações funcionam no Android; pulo não para a caminhada; sombra no chão

## Novidades 0.33.7

- Excluir projeto voltou a funcionar no celular: o WebView do Android não mostra confirm() e respondia "não" sozinho; agora é uma caixa do jogo (vale também para apagar progresso de missões, excluir mod/item da Oficina e ligar script de mod, cujo aviso agora cita a área de transferência); teste `projdel`
- Pulo: segurar ◀/▶ e tocar PULAR com outro dedo não para mais a caminhada (soltar qualquer dedo zerava a direção); sem pausa ao agachar; no ar a velocidade segue o botão
- Sombra do astronauta fica no chão durante o pulo (antes subia junto)

## Novidades 0.33.6

- Pulo com física: mais alto em gravidade baixa e na direção do passo

## Novidades 0.33.5

- Astronauta fora da nave: botão PULAR (ou espaço / seta para cima)

## Novidades 0.33.5

- Astronauta fora da nave: botão PULAR (ou espaço / seta para cima) faz o pulo de ~1,7 s; sem oxigênio, não pula; teste `astrojump`

## Novidades 0.33.4

- Tripulação: o astronauta não encolhe mais ao usar chapéu; nova pose Pulando na prévia
- Fumaça do motor no espaço: acompanha a nave (antes freava no vácuo e ficava km para trás a 7,8 km/s); teste `smokeorbit`

## Novidades 0.33.3

- Pernas de pouso bem maiores e mais robustas: a menor passa de 2x a altura do motor Hawk, hastes e sapatas mais grossas conforme o tamanho

## Novidades 0.33.2

- Revisão geral: textos em inglês faltantes (rodas, Titã, tempo até o nó/queima), 35 testes de interface voltam à verificação

## Novidades 0.33.1

- Tripulação como cena de hangar (astronautas em pé, texto solto), cor padrão branco acinzentado e visuais (chapéu, roupa e rosto) combináveis, desenhados à mão com textura
- Pernas de pouso viraram pistões: dobradas para cima junto ao casco, a articulação gira para baixo e o pistão estica na diagonal (pé a 0,6 m / 1 / 1,5 / 2,4 m abaixo da peça: básica, telescópicas S, M e L); as maiores aguentam mais impacto (L +14 m/s)

## Novidades 0.33.0

- Protótipo jogável: botão Sair da nave (astronauta com oxigênio) e menu de Tripulação (contratar, níveis, Neutro, visuais) na aba Missões

## Novidades 0.32.40

- **Colisões, aletas e sons**: paraquedas e escudo térmico com contorno de colisão traçado da arte (antes o escudo deixava 20% da arte fora e os paraquedas tinham ~13% de colisão sem arte); referências de física e visuais regeneradas com autorização. Aleta comum redesenhada: enflechada, com placa de raiz aparafusada no casco, bordo de ataque reforçado, longarinas e faixa na cor de destaque, e vira sozinha para o lado certo (à esquerda ou à direita do foguete). Sons gravados novos: paraquedas abrindo, pernas (atuador, também quando abrem sozinhas perto do chão), painéis (servo), carenagem soltando, rugido do plasma na reentrada (cresce com o brilho da capa de fogo) e encaixe de peça no construtor. Testes `tests/ui/fin.js` e `tests/ui/sfx2.js`.

## Novidades 0.32.39

- **Carenagem em cunha só onde faz sentido**: a peça bege de transição de largura agora só aparece entre dois trechos de casco em pé e centrados (tanques, boosters, baterias de pilha, desacopladores, colarinhos). Some de baixo de cápsulas, cones e paraquedas, de cima de motores, de adaptadores (que já são cônicos), de pernas, vigas, peças deitadas e peças fora do eixo. Teste `tests/ui/skirt.js`.

## Novidades 0.32.38

- **Tanques e vigas alinhados viram uma peça só no desenho**: tanques de combustível empilhados (ou deitados lado a lado) e vigas/colunas encostadas em linha agora esticam a textura no comprimento todo, em vez de repetir a arte de cada peça — um tanque contínuo com uma escotilha e um acabamento, uma viga com placas de fixação só nas pontas. Junta só o que é da mesma família (tanque comum, de espuma, de aço, mono; vigas), com a mesma largura, alinhado, com o mesmo giro/inversão e a mesma pintura. Vale na montagem e no voo; ao soltar um estágio, cada parte volta a ter seu desenho. Física, colisão, seleção e etiquetas de estágio continuam por peça. Também: treliça não ganha mais a carenagem bege de transição de largura (aparecia em cunha embaixo de viga apoiada em coluna). Teste novo `tests/ui/merge.js`.

## Novidades 0.32.37

- **Vigas estruturais com textura nova** (as 12: vigas, colunas, nó e quadro): banzos de tubo de aço com luz e sombra, montantes em cada nó, diagonais na frente e uma treliça mais escura no plano de trás (dá profundidade), chapas de nó rebitadas na cor da pintura e placas de fixação aparafusadas nas duas pontas (antes a treliça terminava aberta). O quadro 2×2 virou chassi de dois painéis com montante central e tubos mais grossos. Colisão inalterada (retângulo da moldura). Checagem nova em `tests/ui/partfit.js`: pontas fechadas em todas as vigas.

## Novidades 0.32.36

- **Conferência das peças restantes** (as 98, com as variantes de animação): tanques, desacopladores, baterias, colares, portas e cabines já batiam com a arte (0% nos dois sentidos). Ajustados: **rodas** (o pneu desenhado passava 13% do círculo de colisão; agora o círculo vai até a ponta dos cravos), **motores** (todos, inclusive Falcão e vácuo: placas de fixação e sino traçados da arte, antes 3,5% da arte fora e 3% de colisão vazia), **sondas**, adaptador invertido e painel solar pequeno. Antenas finas retraçadas com mais detalhe (antes 6–7% da arte fora).
- Vigas treliçadas continuam retangulares de propósito (a moldura externa da treliça é o retângulo). `tests/ui/partfit.js` ficou mais rígido: no máximo 5% da arte fora da colisão em qualquer peça, girada ou invertida (a versão anterior falha nas rodas e antenas).
- Pendente (precisa de autorização para regravar a referência de física): paraquedas e escudo térmico comum.

## Novidades 0.32.35

- **Colisão traçada da arte** nas peças que ainda tinham "paredes invisíveis", principalmente as de recompensa (conjuntos Pioneiro, Fundação, Gigantes, Saltador, Aéreo e as peças alienígenas): o contorno agora é a silhueta desenhada (não mais a caixa da célula). Colisão sem arte caiu de 52% → 2% no perfurador, 58% → 11% na antena-espelho, 51% → 6% no arpão, 51% → 5% no rotor, 47% → 6% na pá coletora, 39% → 5% na refinaria ISRU, 33% → 2% na garra, 33% → 5% no guincho e no escudo inflável, 62% → 14% na antena alienígena, além de RCS, tomada, RTG, antenas, pernas (todas, inclusive a Pata-Âncora), cones, ogivas e adaptadores. Ferramenta `tools/hulls.js` refaz os contornos a partir da arte.
- **Contato entre naves** (acoplar, encostar, bater) segue o mesmo contorno: o vão sob o prato da antena ou ao lado da broca não bate mais em outra nave.
- **Perfurador e refinaria ISRU com apoio desenhado**: a torre de perfuração ganhou mastro até o chão com sapatas (a broca entra no solo) e a refinaria um berço com esqui. Com a colisão fiel à arte, antes eles se equilibrariam na ponta da broca/no cano.
- Pendente (muda a referência de física, precisa de autorização): paraquedas e escudo térmico comum. Teste novo `tests/shapecontact.js`; `tests/ui/partfit.js` agora barra também colisão sem arte (a versão anterior falha em 24 checagens).

## Novidades 0.32.34

- **Colisão das peças casada com a arte** (revisão das 98 peças, giradas e invertidas): a esteira usava o contorno em T da perna de pouso (metade da arte ficava fora da colisão); cabines de rover e a cápsula modular usavam a cúpula da cápsula comum (cantos de cima sem colisão); a aleta de grade usava a ponta da aleta comum; o motor lateral ganhou contorno próprio (placas em cima, sino embaixo). **Inverter na vertical** agora inverte também a colisão e a carenagem (um cone invertido embaixo do tanque antes seguia com a ponta da colisão para cima).
- **Pernas de pouso**: com a nave pousada, o botão não recolhe mais as pernas (a nave continua apoiada nelas; antes a arte recolhia e a nave parecia flutuar); perto do chão elas abrem sozinhas.
- **Ferramentas de construção**: duplicar um grupo (ex.: cápsula sobre adaptador largo) dizia "Sem espaço para duplicar" com espaço livre; estágio +/− agora vale para todas as peças marcadas em Vários. 400 ações aleatórias das ferramentas (girar, mover, duplicar, inverter, centralizar, apagar, desfazer) sem nenhuma peça sobreposta. Testes novos `tests/ui/partfit.js` e `tests/ui/buildtools.js` (a versão anterior falha nos dois).
- Pendente (muda a referência de física, precisa de autorização): o paraquedas tem a tampa curva acima da colisão e o escudo térmico desenhado retangular sobre colisão trapezoidal.

## Novidades 0.32.33
- **Tradução (inglês)**: varredura de todas as telas, janelas, menus do voo, mapa e Oficina. Corrigidos textos que ficavam em português ou meio traduzidos: modo e missões no menu de mundos ("Carreira · 0 missões"), aviso de apagar naves, "Sem texto" da pintura, "Marcar alvo/Alvo marcado" e "(em Terra)" no mapa, "Corpos celestes" e "raio" na Oficina, dicas de mods e scripts, botões de girar (leitor de tela) e o rótulo do menu inicial. Teste novo `tests/ui/i18n-more.js` (a versão anterior falha 31 checagens).
- **Daltonismo**: telas principais conferidas com simulação de protanopia, deuteranopia e tritanopia. Quase tudo já tinha forma ou texto além da cor (✓ nas missões, X no ponto de impacto, órbita planejada tracejada, estado escrito no painel). Corrigido o único caso só de cor: no mapa, nave sem sinal agora mostra "⊘" antes do nome (antes só ficava cinza).
- **Salvamentos**: quando o save e a cópia de segurança estão danificados, o texto danificado agora fica guardado de verdade em `orbitforge.v1.corrompido` (o aviso já dizia "cópia guardada", mas o próximo salvamento apagava). Teste ampliado em `tests/ui/safe.js`.

## Novidades 0.32.32
- **Exportar e importar mundos** (Meus mundos › ⋮ › Exportar; Meus mundos › Importar mundo): copia o mundo inteiro — progresso, projetos e as naves em voo com posição e velocidade — e cola como um mundo novo, sem mexer nos outros. Mundo com scripts de mod pergunta antes (padrão: scripts desligados).
- **Mundo de teste superlotado** (Importar mundo › Criar mundo de teste): o limite de 40 naves — 8 na plataforma, 14 em fila na mesma órbita da nave ativa, 10 espalhadas em órbitas da Terra e 8 em volta da Luna — para medir desempenho.
- Corrigido: com o mundo no limite de 40 naves, soltar um estágio apagava em silêncio a nave mais antiga do jogador (podia ser uma estação). Agora só some o destroço mais antigo.
- Desempenho com muitas naves: naves pousadas paradas e longe de qualquer nave ativa deixam de recalcular o contato com o chão a cada subpasso; pintura das peças memorizada. Teste novo `tests/ui/worldio.js`.

## Novidades 0.32.31
- Importar progresso ou mod que traz script agora mostra um aviso antes de rodar código de terceiros. O padrão importa com os scripts desligados: peças, planetas e regras do mod continuam valendo. Dá para ligar depois em Oficina › Mods ("Ligar script"). Teste novo `tests/ui/modscript.js`.
- Ficha da loja (`STORE.md`) atualizada: 39 missões (antes dizia 19), 4 planetas e 10 luas além da Terra (antes "quatro luas"), sem prometer pouso nos gigantes gasosos.

## Novidades 0.32.30 — animações e partículas
- Reentrada e subida rápida no ar: as chamas viraram uma bainha contínua de plasma, com ondulação suave e brasas soltas (antes eram ~60 riscos finos que pareciam cabelo).
- Explosão nova: clarão, onda de choque, faíscas com rastro, estilhaços girando que quicam no chão e nuvem de fumaça que sobe devagar. Ela continua animando depois da queda (antes congelava no primeiro quadro) e fica no lugar da queda (antes escorregava ~70 m/s com a rotação do planeta).
- Fumaça em "puffs" macios e irregulares (3 formatos), iluminada pela chama logo ao sair do bocal; poeira do chão com a mesma textura.
- Separação de estágio solta uma nuvem de fumaça e faíscas no desacoplador; pouso levanta um anel de poeira proporcional à velocidade.
- Câmera dá um tranco curto na separação, no pouso, na decolagem perto do chão e em explosões próximas (o painel não treme). Com "reduzir movimento" do sistema ligado, nada sacode.
- Janelas abrem com um leve deslize e o aviso (toast) entra deslizando, também desligados com "reduzir movimento".
- Desempenho: teto de 620 partículas (antes 40 explosões juntas chegavam a 5 mil), fumaça e fogo desenhados numa camada reduzida quando há muita sobreposição e raio limitado na tela com zoom muito próximo. Teste novo `tests/ui/fx.js`.

## Novidades 0.32.29 — passe de interface (mesmo estilo)
- Barra superior do voo cabe numa linha de 320 a 412 px (antes o ⋯ saía da tela em 371–420 px e quebrava em 2 linhas abaixo de 370, cobrindo o painel do mapa).
- Montagem em paisagem: ferramentas em 7 colunas, sem a fileira de setas escondida atrás da paleta.
- Painel de dados: sem "-0 m/s"; periastro "—" com a nave pousada (antes -598 km).
- Dica do voo em paisagem desce para baixo e o aviso de contrato cumprido fica abaixo do painel de dados em telas baixas.
- Tabela "Análise por estágio" sem corte do Δv em telas estreitas; números não quebram.
- Painel do mapa com o mesmo cartão arredondado dos outros painéis; rótulos do mapa não cobrem a barra de GÁS; barra de corpos indica que rola.
- Ícone novo: planeta com anel de órbita e foguete subindo, inteiro dentro da área segura do ícone adaptativo (o antigo tinha nariz e chama cortados pela máscara do launcher); versão monocromática para ícones temáticos e `store/icon-512.png` atualizado.
- Barra de combustível com rótulo COMB.; nome do projeto com reticências. Teste novo `tests/ui/uifit.js` (6 tamanhos de tela).

## Novidades 0.32.28
- Corrigido: projeto ou salvamento malformado (sem lista de peças, peça vazia, sem posição) agora dá uma mensagem clara ("Projeto inválido: peça 3 sem posição", "Save inválido") em vez de erro interno; coordenada inválida não deixa mais o foguete com posição NaN.
- "Colar projeto" passa pelo mesmo filtro do importador de blueprint. Teste novo `tests/edge.js` (54 checagens).

## Novidades 0.32.27
- **Todas as 98 peças testadas em 7 cenários** (`tests/parts.js`): montagem, plataforma, subida, órbita com salto de tempo, toque no chão, salvar/restaurar e a função de cada tipo. 686 cenários.
- Corrigido: a força do "corpo" do foguete usava a largura da peça mais larga em vez da do nariz. Motores largos ou laterais na base deixavam o foguete instável no voo enquanto o editor o mostrava estável; com aletas ele capotava e se partia já com empuxo 6× o peso. Agora editor e voo concordam.
- Corrigido: choque entre naves proporcional à massa: um anel de desacoplador de 60 kg atingido pelo foguete quebra só o anel (antes o foguete inteiro se desintegrava ao lançar com desacoplador no topo).
- Corrigido: contato entre naves, jato sobre estágios soltos e paraquedas automático agora rodam a cada subpasso da física (antes uma vez por quadro): o resultado não muda com a taxa de quadros e, com tempo acelerado, naves rápidas não se atravessam mais (antes 11 de 17 atravessavam).
- Teste `ascent2`: o piloto do teste inclinava para oeste e só chegava à órbita porque o foguete capotava; agora faz uma curva de gravidade para leste. Teste novo `tests/aerocons.js`.

## Novidades 0.32.26
- **Relatório de falha**: ao perder a nave, a tela mostra a causa em palavras simples e "Como evitar" (paraquedas, escudo, queima de pouso, inclinação, pernas…). A simulação grava uma caixa-preta no instante da perda (`Sim.diagnose`). Testes `tests/diag.js` e `tests/ui/fr.js`.
- **Missões provadas alcançáveis** (`tests/missions.js`): para cada uma das 39 missões calcula o Δv por cônicas remendadas, acha o foguete de referência mais barato só com peças já liberadas e confere que, sem contratos, o dinheiro nunca fica negativo. Prova analítica (Δv, empuxo, custo), não um voo pilotado.
- **Testes de mecânicas** que não tinham teste próprio (`tests/mech.js`): arpão, lançador, broca + refinaria, garra, placas ablativas, painéis, janela de transferência, paraquedas automático, salvar/restaurar.

## Novidades 0.32.25
- Atmosfera some suavemente nos últimos 1,5 km (sem degrau de densidade/aquecimento ao entrar a 45 km). O teste de reentrada passou a usar pe 20 km (a 40 km só "matava" pelo degrau).
- Esfera de influência limitada ao raio de Hill (Luna e Nix ficavam acima).
- Contratos: queda de 2,5% por contrato concluído, piso de 60% (antes 4% / 30%): a carreira deixa de travar sem renda.

## Novidades 0.32.24
- Aviso ao lançar (não bloqueia): motor sem estágio (o botão ESTÁGIO não o acende) e motor sem tanque ligado. Teste `tests/dwarn.js`.

## Novidades 0.32.23
- **Revisão de física** (órbita, empuxo, arrasto, separação, SOI, energia): conservação de energia e momento angular verificada (dE ≈ 1e-11 em órbita, até ~1e-5 com salto de tempo máximo), equação do foguete confere com a análise de estágios (5374,6 × 5374 m/s) e o arrasto com paraquedas estabiliza em ≈1 g. Dois defeitos corrigidos: (1) ao cruzar a esfera de influência de um corpo a nave dava um salto de posição ≈ velocidade do corpo × passo (≈ 1 km a 2 s de passo na Luna; ≈ 34 km no passo máximo do salto de tempo); (2) ao separar um estágio com a bateria parcialmente carregada, a carga era duplicada. Teste novo `tests/soicont.js`.

## Novidades 0.32.22
- **Rover tripulado dirige sem sinal**: antes, um rover com cápsula a bordo ficava parado fora do alcance dos relés (as naves tripuladas já eram isentas da regra de comunicação, o rover não). Sem isso as missões de rover em mundos distantes (Rusta, Titã) eram impossíveis: a Terra fica a milhões de km, e o alcance máximo de antena é 30 000 km. Rover sem tripulação continua exigindo enlace.

## Novidades 0.32.21
- Paraquedas (e outras peças de 1 célula) agora encaixam **centralizados** sobre peças de 2 células (posição de meia célula) em vez de ficarem de lado.

## Novidades 0.32.20
- **Montagem** (V1–V8 do relatório): o foguete inteiro cabe na tela ao abrir o projeto (antes, ao trocar de projeto o zoom ficava o do anterior e o topo saía da tela); em retrato o painel de edição quebra em linhas em vez de estourar a tela (Excluir e setas alcançáveis); em paisagem baixa o painel ganhou 6 colunas e o painel de dados não é mais cortado nem some sob o Lançar; alvos de toque ≥44 px (abas da paleta, ☰, ⓘ, ⋯); a aba Todas lista as peças liberadas antes das bloqueadas; tanques mostram a etiqueta do estágio (S1, S2…) do motor que os queima.
- Teste novo `tests/ui/bl.js`. Não testado em aparelho real.

## Novidades 0.32.19
- Corrigido: ao desligar/ligar o **Espelho** a paleta de peças voltava ao início; agora a rolagem é mantida.
- **Ajuda** saiu da barra superior e virou uma aba dentro do **Pause** (Pausa | Ajuda); continua no menu inicial.
- Avisos não cobrem mais a interface: dica de voo some ao destruir/pausar, cartões de conquista esperam modais e a aba Missões, e ficam fora da barra de controles.
- Paleta: altura fixa entre categorias, miniaturas nítidas (2×), abas compactas no celular (só o ícone, a ativa mostra o nome).

## Novidades 0.32.18
- **Distância da colônia e ordens de serviço estáveis**: desde que as luas passaram a girar (0.32.15), a colônia, o marcador de pouso das ordens de serviço e a distância no HUD ficavam presos ao espaço inercial e mudavam sozinhos. Agora giram junto com o corpo: a distância com a nave pousada fica fixa, e a seta aponta pelo caminho mais curto (`tests/ui/colony.js`).

## Novidades 0.32.17
- **Partículas melhoradas**: bicos de RCS agora acompanham o giro da peça (antes a nuvem de gás saía fora do foguete quando a peça estava girada); a fumaça de escape sai de qualquer nave por perto, não só da ativa; poeira levantada pelo jato perto do chão (cor do solo), faíscas/poeira com gravidade; partículas respeitam o relevo (antes colidiam com uma esfera lisa e ficavam enterradas ou flutuando); nada é desenhado fora da tela.
- **Pouso no relevo**: a nave apoia o contorno inferior inteiro no chão (as duas pontas da base e todos os pontos baixos), em vez de só o ponto central — acabou a parte flutuando de um lado e enterrada do outro (`tests/footing.js`).
- **Rodas com contorno redondo**: a base de apoio e o tombamento usam o contato real do pneu, não a caixa da célula (`tests/roverhull.js`). Nova **Cabine compacta de rover** (1×1): metade do tamanho e da massa, bem mais cara, bateria menor.
- **Recuperar foguete**: o botão agora aparece com a nave ativa pousada e parada no planeta de origem, mesmo com estágios soltos por perto (antes exigia ser o único veículo) (`tests/ui/recover.js`).
- **Interface no estilo do menu inicial**: vidro fosco, cantos arredondados, azul-gelo no lugar do dourado, botão principal branco, em montagem, voo, missões e janelas.

## Novidades 0.32.16
- **Destruição progressiva**: a nave não some mais inteira num único estouro. Em impactos fortes, carga aerodinâmica excessiva ou colisão entre naves, ela se parte em destroços: tanques com combustível e motores explodem em clarões escalonados (empurrando os pedaços vizinhos), o resto vira pedaços independentes com velocidade espalhada e giro, que caem, quicam e rolam; destroços com combustível queimam deixando rastro de fogo e fumaça. Pedaços pequenos aguentam mais e só se desfazem se baterem muito forte; destroços antigos somem em silêncio. Determinístico (teste `tests/breakup.js`).
- **Menu dinâmico de peças**: a paleta do editor agora tem abas por categoria (Todas, Cápsulas, Motores, Tanques, Vigas, Casco, Separação, Energia, Controle, Antenas, Pouso e rodas, Ferramentas), com a contagem de peças; só aparecem categorias que têm peças (`tests/ui/palcat.js`).
- **10 vigas novas** (agora 12 no total), de 1×1 a 8×1: Nó estrutural, Viga/Coluna curta (2), média (3), longa (6), extra longa (8) e Quadro estrutural 2×2. Menores para rovers; as muito longas são mais frágeis.
- **Bateria em segundo plano**: naves pousadas que não são a ativa agora também carregam com painéis solares/RTG (e gastam o consumo fixo), de forma leve e sem travar (`tests/idlesolar.js`). Antes só carregavam enquanto você as pilotava.
- **Linha da órbita no mapa**: com zoom muito próximo em órbitas bem excêntricas, a amostragem agora segue a curva de perto (antes as cordas largas podiam entortar a linha de um quadro para outro).

## Novidades 0.32.15

- Corrigido: as luas (Luna, Mira, Nix, Eos, Foba, Dimo, Cinza, Gelo, Titã, Nevo) não giravam, então um hemisfério ficava em noite permanente e o outro em dia permanente. Agora a rotação é travada por maré (igual ao período da órbita): dia e noite alternam. A Terra já girava a cada 6 h

## Novidades 0.32.14

- Corrigido: o jogo travava ao usar tempo ×1000 com um estágio solto na atmosfera — os destroços forçavam passos de 0,02 s em todas as naves; agora, com passo grande e nave ativa no espaço, não forçam

## Novidades 0.32.13

- Corrigido: nave pousada inclinada (relevo) não conseguia decolar de novo — o toque era detectado outra vez a cada passo, o acelerador era zerado e todo o combustível queimava no chão
- Linha da órbita não treme com zoom

## Novidades 0.32.11

- Paraquedas fecha ao pousar

## Novidades 0.32.10

- Com o paraquedas aberto e inflado (sem empuxo) o tempo pode ser acelerado até ×100; o salto por quadro é limitado a 20% do tempo até o chão e o pouso continua suave.

## Novidades 0.32.9

- **Aquecimento pela aerodinâmica**: o calor da reentrada agora depende da área frontal exposta ao ar naquele instante, calculada pela mesma geometria do arrasto. Painéis abertos expõem mais área e esquentam mais; recolhidos, menos (meio aberto fica no meio). Não há número especial por peça: qualquer peça articulada entra na conta pela abertura atual. A calibração das naves com painéis abertos continua a mesma; as recolhidas ficam mais frias.

## Novidades 0.32.8

- **Fogo da reentrada nos painéis solares**: o fogo agora segue a abertura do painel. Recolhido, só o feixe dobrado fica exposto (fogo compacto); aberto, o fogo envolve o painel inteiro. Antes os dois eram iguais.

## Novidades 0.32.7

- A linha de trajetória volta a sumir quando a nave está sem sinal (comportamento original: sem enlace, sem dados de órbita). Para vê-la longe da Terra, coloque um relé.

## Novidades 0.32.5

- **Lançar** agora já mantém as suas naves (sem janela de pergunta). Para apagar tudo, use **Ajuda → Naves salvas → Apagar todas as naves**, com confirmação.
- **Colisão no espaço**: o impulso agora é aplicado no ponto de contato, então o choque faz as peças girarem e quicarem em vez de ficarem "pesadas" e grudadas no mesmo ponto. Peças soltas sem controle mantêm o giro. Perto de outra nave a simulação usa passo fino para o contato ser resolvido com cuidado.
- Não testado em aparelho real; a sensação da colisão só foi verificada em simulação.

## Novidades 0.32.4

- **Órbita alta** (Terra e Luna) agora exige apoastro **e** periastro altos (Terra: ≥2.000 km / ≥1.000 km; Luna: ≥600 km / ≥300 km). Uma órbita só alta de um lado não conta mais. Quem já tinha cumprido a missão mantém o progresso.

## Novidades 0.32.3

- **Temperatura visível**: o painel mostra TEMP. atual/limite (ex.: 1552/1700K) assim que passa de 50% do limite, e o alerta SUPERAQUECENDO mostra a temperatura, o limite e a porcentagem.

## Novidades 0.32.2

- **Ciclo dia/noite de verdade**: a direção do Sol agora vem da órbita real (a Terra gira ao redor de Solis; cada planeta/lua vê o Sol num ângulo próprio e que muda ao longo do ano). O dia e a noite dependem de onde você está no planeta (a rotação leva cada lado do dia para a noite), não do mundo inteiro de uma vez.
- **Fases da Lua alinhadas** com o mesmo Sol (nova perto do Sol, cheia no lado oposto); sombra do corpo (eclipse), terminador na vista afastada e iluminação no mapa usam essa mesma direção.
- Não testado em aparelho real, só em simulação.

## Novidades 0.32.1

- **Paraquedas refeito**: cúpula de gomos com barra recortada, sombreada e a parte convexa para cima (antes aparecia de cabeça para baixo). A copa acompanha o vento relativo e fica "a barlavento", puxando a nave para cima, com inércia e balanço leve. Abre inflando (cerca de 1,7 s) e as linhas ficam visíveis em qualquer zoom.
- **Nuvens** não somem mais ao dar zoom muito perto.
- **Dia e noite no planeta**: visto de longe, o globo agora tem terminador (o lado oposto ao Sol fica escuro) em vez de aparecer todo iluminado.
- **Luas no céu**: aparecem na direção real, com a fase certa em relação ao Sol (lua nova fica junto do Sol, quase invisível).

## Novidades 0.32.0

- **As cinco peças que faltavam**, todas funcionais:
  - **Guincho com cabo** (Pioneiro lunar): garra com alcance de 60 m.
  - **Lançador eletromagnético** (Pioneiro lunar): pousado em corpo sem atmosfera, com bateria ≥90%, dá 1 000 m/s sem combustível (até 3 t); botão *Lançar (trilho)*.
  - **Arpão de ancoragem** (Conjunto Saltador: pouso em Foba e Dimo): ancora sem motor em luas de raio até 30 km, a menos de 500 m do chão e 60 m/s; botão *Arpoar o solo*.
  - **Rotor** (Conjunto Voo local: pouso em Nix e Titã): empurra a nave para cima conforme o GÁS e a densidade do ar, gasta 1 200 W.
  - **Coletor de gás** (Conjunto Gigantes: órbita de Jovo e Glacia): em voo baixo e rápido (>250 m/s) na atmosfera de um gigante, enche os tanques.
- Três conjuntos novos na tela Missões, com bônus próprio; o Pioneiro lunar agora libera também o guincho e o lançador.

## Novidades 0.31.1

- Menu inicial refeito do zero: vidro fosco sobre a Terra, cantos arredondados, tipografia limpa e paleta azul/branca (sem dourado). Em paisagem o título fica à esquerda e os botões à direita. Lista de mundos com ponto de cor por modo e folha de opções arredondada.

## Novidades 0.31.0

- **Menu inicial e mundos**: o app abre num menu (Continuar, Novo mundo, Meus mundos, Blueprints, Ajuda, Sair). Cada mundo é um arquivo separado (projetos, fundos, missões e voo próprios): Sandbox, Carreira ou Difícil. Renomear, duplicar e excluir pelos três pontos; botão ☰ volta ao menu.
- **Modo Difícil**: planetas, luas e órbitas ×2 (μ ×4, a gravidade de superfície não muda) e recompensas ×1,6. Libera ao concluir todas as missões numa Carreira.
- **Comunicação obrigatória (Carreira/Difícil)**: nave sem tripulação sem enlace com o controle não obedece (motor e estágio bloqueados) até recuperar sinal; cápsulas tripuladas sempre obedecem. Sandbox não tem a regra.
- **Conjuntos por corpo**: Fundação (Terra) e Pioneiro lunar (Luna) — completar as missões (novas: Órbita alta, Órbita lunar alta) libera peças exclusivas e paga bônus.
- **Peças novas**: pernas telescópicas S/M/L, aleta de grade, escudo inflável (abre sozinho ao esquentar), perfurador de regolito, refinaria ISRU (rocha → combustível) e antena-espelho (exclusiva de contratos raros, alcance ×4 pousada).
- **Contratos de pouso (ordens de serviço)**: pouse até 280 m de um ponto marcado na Luna/Mira, às vezes com combustível sobrando; o ponto aparece no mapa e a distância/direção no HUD. Pagam custo + lucro; 5% são raros e dão uma peça exclusiva.
- **Avisos que não atrapalham**: faixa curta de 3 s para missão/contrato (toque abre o diário); cartão grande só ao completar um conjunto. Corrigido cartão que aparecia fora da tela.
- Testado só em simulação (Chromium headless); não testado em aparelho Android real.

## Novidades 0.30.18
- **Blueprints para compartilhar foguetes**: no editor, menu ••• do projeto → **Compartilhar blueprint** (cartão com peças, massa, Δv e custo; botão Compartilhar abre o WhatsApp/Telegram etc., ou Copiar código) e **Importar blueprint** (cole a mensagem inteira; o código `OFBP1:…` é achado sozinho, com prévia antes de importar).
- Validação do que vem de fora: peças desconhecidas (mods diferentes) são ignoradas e contadas, números limitados, nome limpo, máx. 400 peças. Aceita também o JSON antigo de "Copiar projeto".
- Testes `tests/blueprint.js` e `tests/ui/bp.js`. Testado só em simulação (o botão de compartilhar do Android não foi testado em aparelho real).

## Novidades 0.30.17
- **Pouso inclinado não explode mais**: se a nave pousa inclinada além do limite da base, ela tomba de lado e fica deitada (aviso "tombou de lado") em vez de explodir. Explosão por tombar continua só para projeto desequilibrado (centro de massa fora da base).
- Testado só em simulação (sem aparelho Android real).

## Novidades 0.30.16
- **Auditoria do sinal**: testei a cadeia de comunicação (sonda na Lua → relé → Terra) e as regras de alcance/bloqueio; não achei erro no cálculo. O alcance entre duas naves é √(alcance A × alcance B): da Lua (15 000 km da Terra) nem a antena parabólica sozinha chega à Terra, precisa de um relé com parabólica em órbita da Terra do lado voltado para a Lua.
- Nova dica de voo quando fica sem sinal longe da Terra explicando isso. Teste `tests/signal.js`.

## Novidades 0.30.15
- Botões da barra de ações do voo (pernas, painéis, RCS, recolher) com 44 px de altura (antes 29 px).
- Telas muito estreitas (≤370 px): a leitura de altitude/velocidade desce e não fica mais por baixo da barra de controles quando ela quebra em duas linhas.
- A dica "Toque em ESTÁGIO" e a barra de ações somem enquanto o mapa está aberto (antes ficavam por cima da barra de corpos).
- **Barra de ações do voo agora é uma fileira de ícones 44×44** (menos espremida): painéis, pernas, RCS, carenagem, recolher/recuperar etc., com risco quando fechado/desligado.
- **Cratera funda na Lua**: o chão é desenhado até o fim da tela (antes aparecia espaço preto com estrelas embaixo) e a ALTITUDE mostra a altura sobre o chão (não "-1,33 km").
- **Encerrar voo** no menu de pausa (com confirmação); antes de decolar ele recolhe o foguete com reembolso total.
- Medição de desempenho (celular simulado, sem GPU): o JavaScript do jogo usa menos de 10% do quadro; o resto é o navegador desenhando o canvas, então a medição real precisa de um aparelho.

## Novidades 0.30.14
- **Pouso inclinado não fica mais preso no ângulo**: com base larga (pernas) a nave assenta e fica em pé; inclinada além do limite da base (largura ÷ altura do centro de massa) ela tomba.
- **Botões Recolher foguete / Recuperar foguete** na barra de ações do voo: recolher antes de decolar (reembolso total), recuperar pousado e parado no planeta de origem (50% na carreira).
- Controles: o tamanho dos botões (Ajustes → Controles) agora também escala o direcional RCS, e a bolinha de navegação se afasta para não ficar coberta.
- Testado só em simulação (sem aparelho Android real).

## Novidades 0.30.13
- **Botão Ligar/Desligar RCS** na barra de ações do voo (aparece em naves com RCS): desligado, o RCS não gira, não empurra e não gasta combustível, e o direcional ▲◀▶▼ some.
- **Com RCS ligado, o direcional ▲◀▶▼ (com ↺ ↻ nos cantos) substitui os botões normais de girar**, no mesmo lugar; a barra de ações sobe e não fica mais por cima dele.

## Novidades 0.30.12
- **Soltar peças com tudo pousado**: ao separar pela porta (ou decoupler) numa nave pousada, só o pedaço mais baixo continua pousado; a parte de cima passa a ficar na posição certa do próprio centro de massa (antes ficava dentro do estágio e "teleportava" para o chão), sem ser empurrada para dentro do chão.
- Um veículo solto que encosta devagar em cima de um estágio pousado (ex.: Rover) fica apoiado nele e pode dirigir; sem graça de colisão quando a separação acontece em solo.
- Testado só em simulação (sem aparelho Android real).

## Novidades 0.30.11

- **Força de separação da porta**: no construtor, selecione uma porta de acoplamento e toque em **⇅**. Ajuste de 0 a 10 m/s (padrão **1 m/s**: a parte de cima é arremessada para cima devagar, conservando momento).
- **Estágios colidem de verdade**: encostar devagar numa peça/estágio apoia em cima dele (com atrito) em vez de atravessar; bater rápido (≈ acima da velocidade de queda segura) quebra os dois. Vale também para os detritos do próprio foguete — cuidado ao manobrar perto deles. Acoplar e garra continuam encostando sem repulsão.
- **O jato empurra para trás**: estágios soltos que ficam atrás do bocal de um motor aceso (cone de ~20°, até ~60 m) são empurrados pelo escapamento.
- Testes novos: `tests/stagecol.js`, `tests/ui/sep.js`. Só simulação; não testado em celular real.

## Novidades 0.30.10

- **Rover precisa de sinal**: sem enlace (direto ou por relés) as rodas não obedecem e o painel mostra "SEM SINAL".
- **Só a Cabine de rover comanda rodas**: rodas com cápsula comum ou núcleo robótico não dirigem mais (a descrição das rodas avisa).
- **Sinal em crateras (correção de verdade)**: na 0.30.7 a margem era pequena demais e crateras fundas (até ~1,7 km) ainda cortavam o sinal. Agora a margem é 2,5% do raio. Teste novo: `tests/rovsig.js` (nave no ponto mais fundo da Luna com enlace para um relé).

## Novidades 0.30.9

- **Órbita sempre redonda no mapa**: com zoom máximo a linha da órbita (e a da manobra) virava um polígono. Agora os pontos são calculados por pixel na tela, então a curva fica lisa em qualquer zoom.

## Novidades 0.30.8

- **Barra do mapa**: Terra, Luna e os outros corpos da esquerda ficavam cortados e inalcançáveis em telas estreitas (a barra crescia para os dois lados). Agora ela começa em Solis, rola para o lado e já abre centrada no corpo em foco. Teste novo: `tests/ui/mbar.js`.
- **Alvo no painel do nó**: uma linha "🎯 Alvo" com as luas do corpo (toque para marcar/desmarcar), sem precisar sair do painel.

## Novidades 0.30.7

- **Pouso na Luna e nos planetas**: corrigi a inclinação exagerada ao pousar (a nave ficava deitada). A inclinação agora é medida em relação ao chão, o terreno ficou mais suave (crateras menos fundas, inclinação máxima do apoio 11°) e o relevo não tem mais um **degrau escondido** na emenda do mapa (onde a nave podia "cair" no vazio).
- **Renomear funciona**: projeto salvo (menu do projeto → Renomear) e nave salva (Frota → ✎). Antes usava uma caixa do navegador que o Android não mostra.
- **Limpar detritos** agora apaga tudo que não tem cápsula, cabine de rover ou núcleo robótico (estágios usados, partes de carenagem, ruínas, satélites sem controle).
- **Sinal**: naves pousadas em vales e crateras não perdem mais o enlace por ficarem "dentro" da esfera do corpo (o relevo deixou o chão abaixo do raio médio).
- Testes: `tests/terrain.js` (40 quedas livres na Luna), `tests/ui/ren.js`. Só simulação; não testado em celular real.

## Novidades 0.30.6

- **Nó de manobra com previsão**: marque uma lua como **alvo 🎯** (botão no mapa ou dentro do painel do nó). O painel diz na hora se a manobra **faz encontro** com ela (e o periastro), ou **não chega** (e a que distância passa). No mapa o alvo ganha um anel e o ponto do encontro é marcado.
- **Avisos de perigo no nó**: "Passa pela atmosfera" e "Bate no chão", com o periastro da órbita nova — também para a lua-alvo.
- **Carenagem**: o botão agora é **Abrir carenagem** e ela se abre em duas metades que giram para fora, caem e somem (antes só desaparecia).
- **Painel do nó com ✕**: fecha o painel **sem apagar o nó nem as linhas de referência** no mapa; o botão "✎ Editar nó" (barra do mapa) reabre.
- **Nó fixo**: o nó fica ancorado na órbita de quando foi criado e não anda mais sozinho quando a órbita da nave muda (empuxo, arrasto).
- Teste novos: `tests/nodepred.js`, `tests/ui/tgt.js`, `tests/ui/legs.js` (botão de pernas clicado de verdade).
- Só simulação; não testado em celular real. A previsão usa cônicas remendadas (encontro com luas do corpo em que você orbita).

## Novidades 0.30.5

- **Relevo de verdade no chão**: montanhas altas nos planetas (Terra até ~3 km) e **crateras com bordas elevadas** nas luas (Luna, Mira, Foba, Dimo…), com picos e vales visíveis no horizonte. A pista de lançamento e a colônia continuam planas.
- Veículos pousados se **inclinam com a inclinação do terreno**; a altitude do painel (ALTITUDE) agora é **acima do chão**, não acima do nível do mar.
- **Correção**: o foguete não "teleporta" mais um pouco para a esquerda ao lançar (ficava um passo de física atrás da pista que gira).
- **Botão "Abrir/Recolher pernas" no voo** (barra de ações): antes as pernas só abriam sozinhas abaixo de 600 m; agora dá para abrir e recolher quando quiser.
- Teste novo: `tests/terrain.js`. Testado só em simulação, ainda não em celular real.

## Novidades 0.30.4

- **Nó de manobra refeito**:
  - **Bug corrigido**: os botões do painel (prógrado, radial, posição) não faziam nada, porque o nome da ação colidia com o botão de mover peça do construtor. Agora funcionam.
  - Painel novo: Δv grande, tempo de queima 🔥 e tempo até o nó ⏳, e o resultado da órbita (Apoastro e Periastro novos com ▲/▼/= em relação à atual).
  - Cinco botões com nome e cor: Frear, Para dentro, Zerar, Para fora, Acelerar. Escolha o passo (1, 10, 100, 500 m/s) em vez de oito botões de valores diferentes.
  - "Onde na órbita": botões Baixo e Alto (periastro/apoastro) e um controle deslizante para posicionar o nó.
  - Atalhos: Circularizar no alto e Circularizar no baixo (calculam o Δv sozinhos), Ir ao nó (acelera o tempo) e Piloto segue.
  - No mapa, o nó mostra setas coloridas (Acelerar, Frear, Fora, Dentro) com as mesmas cores dos botões.
  - Em retrato o mapa se reenquadra acima do painel; toque no cabeçalho do painel para recolher.
- **Todos os planetas e luas redesenhados** com textura própria (Sol com granulação e manchas, Vulc com lava, Jovo com faixas e a grande tempestade, Glacia, Cinza, Foba, Dimo, Gelo, Nevo, Eos com gelo e fraturas, Titã com bruma e lagos, Nix em tons de ocre).
- Versão agora aparece na aba AJUDA. Teste `tests/ui/nd.js` agora é um teste de verdade. Não testado em celular real.

## Novidades 0.30.3

- **Planetas redesenhados**: Terra, Luna, Mira e Rusta ganharam textura própria gerada por ruído numa esfera (continentes e oceanos com profundidade, praias, florestas, desertos, montanhas com neve, calotas polares e nuvens na Terra; planaltos, mares escuros e crateras com borda na Luna e Mira; planícies, dunas e crateras em Rusta). Vale no mapa e na visão afastada do voo, sem as manchas de antes.
- A textura é gerada uma vez por corpo (cerca de 0,3 s num celular lento simulado) em tempo ocioso depois da abertura, para não travar.
- Os outros corpos (Jovo, Vulc, luas de gelo...) continuam com o desenho anterior. Não testado em celular real.

## Novidades 0.30.2

- **Duplicar peça**: botão novo na barra do construtor. Copia a peça selecionada (ou todas as selecionadas no modo "vários") para o primeiro espaço livre ao lado, mantendo giro, inversão, cor e estágio. Desfazer remove a cópia.
- **Abrir/recolher painéis e pernas**: botão novo no construtor mostra todos os painéis solares e pernas abertos ou recolhidos (também na sombra de encaixe), para ver como a nave fica. Só visual; no voo continuam abrindo pelo estágio/altura.
- Correção: o desenho em cache confundia perna aberta com fechada no construtor.
- Testes novos `tests/ui/dup.js` e `tests/ui/dep.js`. Não testado em celular real.

## Novidades 0.30.1

- **Inverter peça**: dois botões novos na barra do construtor (horizontal e vertical) invertem a arte da peça selecionada (ou de todas as selecionadas no modo "vários"). Com a peça girada 90° o eixo é ajustado para o que você vê na tela. É só visual: empuxo, massa e encaixe não mudam. Entra no projeto, no desfazer e no voo.
- **Espelho**: a cópia espelhada de qualquer peça assimétrica (motor lateral, RCS, etc.) agora também é invertida de verdade, não só girada. Pernas e painéis continuam com o lado automático, e agora dá para inverter à mão.
- **Versão visível**: a aba AJUDA agora mostra "Orbitforge · v0.30.1 (build 135)" no topo, para conferir se o APK novo foi mesmo instalado.
- Teste novo `tests/ui/flip.js`. Não testado em celular real.

## Novidades 0.30.0

- **Rodas mais famintas**: roda de rover 200 W (antes 60), roda grande 500 W (antes 160), esteira 350 W (antes 130). Um painel solar sozinho não sustenta mais um rover andando: agora vale levar bateria grande, painéis maiores ou uma base.
- **Depósito de combustível** (novo, liberado em "Pouso na Luna"): tanque-base de 6000 que bombeia 150/s (gasta 40 W) para qualquer nave pousada a menos de 25 m com Tomada de recarga. Monte uma base e reabasteça o lander para a viagem de volta. O cabo tracejado aparece também no reabastecimento.
- A Tomada de recarga agora recebe energia **e** combustível.
- Teste novo no `tests/rover.js` (reabastecimento e rover com 1 painel).
- Não testado em celular real.

## Novidades 0.29.2
- Rover agora acelera e desacelera de forma gradual: soltar o botão deixa rolar (só atrito), e apertar o lado oposto freia mais forte. Antes parava quase na hora.

## Novidades 0.29.1
- Perna de pouso (e painel solar no construtor) agora se espelham: do lado esquerdo do eixo a articulação fica voltada para o casco.

## Novidades 0.29.0 (pacote Rover e economia)
- **Rovers**: Roda de rover, Roda grande, Esteira, Cabine de rover e Antena de rover (8 000 km). Pouse e use ◀ ▶ (ou A/D) para dirigir. Tudo gasta bateria (rodas 60–160 W, antena 12 W): sem energia o rover para e o sinal cai.
- **Estação de recarga** (bateria de 8 000 Wh com 500 W de saída; ligue painéis a ela) e **Tomada de recarga**: rovers e sondas pousados a menos de 25 m com tomada são recarregados, com um cabo de energia desenhado entre eles.
- **Missões novas**: 5 de rover (Terra, Luna, Nix, Rusta, Titã) e 13 do sistema solar (órbitas e pousos em Vulcano, Rusta, Foba, Dimo, Jovo, Cinza, Gelo, Titã, Glacia, Nevo e órbita do Sol), com ramos novos na árvore de progresso.
- **Economia da carreira**: recompensas de missões cortadas para ~40%; contratos pagam bem menos e ficam mais baratos a cada contrato repetido (até 30%); fundos iniciais 40 000 (era 60 000); ao pousar inteiro volta 50% do custo (era 70%). Saves antigos mantêm o dinheiro que já têm.
- Teste novo: `tests/rover.js`. Só testado em simulação, nunca em aparelho real.

## Novidades 0.28.1 (família RCS e peças novas)
- **RCS reformulado**: RCS mini (leve), Anel de RCS (4 bicos, giro forte), Tanque de monopropelente (o RCS gasta este tanque primeiro e não alimenta motores) e Roda de reação (giro elétrico sem combustível). Bateria grande e Painel pequeno.
- Nuvens de gás nos bicos RCS ao girar e ao transladar.
- Arte refeita (referência de acabamento profissional): pernas de pouso articuladas que abrem perto do solo e recolhem ao subir, motor lateral com placas de fixação e bocal em sino, blocos de RCS com quatro bicos e orelhas de fixação, painéis solares com moldura metálica, células e dobradiças. Sem vão entre a peça e o tanque.
- **Plataforma de lançamento**: corrigido o sumiço da plataforma depois que o planeta girava (a comparação de ângulos não dava a volta em 360°); agora ela aparece sob a nave em qualquer hora. Paleta de cores das peças mais sóbria.
- Teste novo: `tests/rcsfam.js`. Só testado em simulação, nunca em aparelho real.

## Novidades 0.28.0 (sistema solar)
- **Sistema solar**: estrela Solis; planetas Vulcano (lava), Terra (casa), Rusta (deserto, luas Foba e Dimo), Jovo (gigante gasoso com anéis; luas Cinza, Gelo e Titã) e Glacia (gigante de gelo, lua Nevo), além das luas da Terra. Cada corpo tem arte própria no mapa e na cena. Sair da esfera de influência da Terra leva à órbita do Sol; chegar perto da estrela destrói a nave.
- Painéis solares rendem menos longe do Sol (lei do inverso do quadrado). Painel com estágio só abre quando o estágio dispara.
- **Recolher foguete** (menu de pausa): antes de decolar devolve o dinheiro todo.
- Menu de estágios fica aberto até tocar no botão de novo. Botão de informações agora oculta o painel "Sua nave" (não a barra de combustível). Botões de girar disponíveis no mapa; a seta da nave no mapa aponta para onde o foguete aponta.
- Naves que batem forte umas nas outras explodem; nave nova não nasce dentro de outra.
- Testes novos: `tests/solar.js`, `tests/collide.js`, `tests/ui/stagepop.js`. Só testado em simulação, nunca em aparelho real.

## Novidades 0.20.3
- **Correção (acoplamento):** depois de acoplar duas naves, o motor de uma metade não conseguia usar o combustível da outra (a porta acoplada bloqueava a alimentação como se fosse um desacoplador). Agora a porta acoplada conduz o combustível. Teste novo: `tests/dock3.js`.

## Novidades 0.27.0 (interface limpa e correções de naves salvas)

- **Interface:** botões de ação viraram ícones redondos (pausa, mapa, tempo mais lento/rápido, aceleração máxima/cortar, girar, espelho, desfazer…). Escolhas menos óbvias abrem **menus suspensos**: *Estágios* (peça −/+, automáticos), *Manobra* (criar nó, seguir a manobra, avançar até nó/apoastro/periastro), *SAS* (lista de modos), *Mais* (nave, frota, trajetória, som…) e *Projeto* (duplicar, renomear, copiar, colar, excluir). Zoom por botões saiu (pinça/roda); **Limpar detritos** fica só no menu de pausa. As telas de informação podem ser **ocultadas** (botão ⓘ) no construtor e em voo; a escolha é lembrada. Vertical (celular em pé) conferido por captura.
- **Oficina** só aparece no Modo Livre.
- **Corrigido (perda de naves salvas):** "Lançar mesmo assim" no aviso de lançamento apagava todas as naves salvas; agora só ignora o aviso e continua para a pergunta "manter minhas naves". Limpar detritos agora pede confirmação, lista o que vai apagar e **nunca** remove naves com cápsula ou núcleo robótico, nem satélites/estações (antena, painel, bateria, porta…). Testes `keepwarn.js` e `db.js`.

## Novidades 0.26.0 (carenagem e painéis dobráveis)

- **Sistema de carenagem:** 4 peças novas — Base de carenagem (largura 2 ou 4) e Ponta de carenagem (2 ou 4). Tudo que ficar entre a base e a ponta, na mesma largura, fica dentro do casco: no construtor aparece o casco (translúcido com a Visão interior ligada), em voo ele esconde a carga. Enquanto fechada a carenagem dá **blindagem térmica** (+55%) e a ponta aerodinâmica reduz o arrasto. Solta pelo estágio da base (padrão: estágio 2) ou pelo botão **Soltar carenagem**; a ponta cai, o casco some e a nave fica mais leve (e a carga fica exposta).
- **Painéis solares dobráveis:** os painéis nascem **dobrados** (sem gerar energia), abrem sozinhos como um acordeão quando a nave sai da atmosfera (3,5 s) e podem ser recolhidos/abertos a qualquer momento com o botão **Abrir/Recolher painéis**. Painel parcialmente aberto gera menos energia. Painéis em naves salvas antes desta versão continuam abertos.
- **Correção ao lançar:** em naves assimétricas (um painel só de um lado, por exemplo) o foguete nascia deslocado para o lado oposto, porque a plataforma ficava sob o centro de massa; agora o eixo do projeto fica sobre a plataforma (`tests/spawn.js`).
- Testes `tests/fairing.js` (casco, blindagem, soltar, painéis). Visual conferido só em captura headless; não existe ainda animação de partes do casco se abrindo (a ponta e o casco somem de uma vez).

## Novidades 0.25.2

- **Alarmes configuráveis:** em Ajuda, o botão "Alarmes" alterna Som + faixa → Só faixa → Desligados. Nada mais apita se você não quiser.
- **Mapa:** ao dar zoom (pinça, botões ou barra) o mapa passa a centralizar na sua nave em vez do corpo; "Minha nave" e "Quadro" continuam como antes e escolher outro corpo foca nele.
- **Desacopladores girados:** a regra de corte agora respeita a rotação (portas e garras); desacoplador de anel e radial já separavam nos dois lados em simulação. Se o seu caso ainda falha, preciso do projeto para reproduzir.

## Novidades 0.25.1 (construtor)

- **Vários:** botão "Vários" liga a seleção múltipla — toque nas peças para marcar/desmarcar, ou arraste no vazio para desenhar uma caixa. "Todos" e "Nenhum" ajudam. Arrastar uma peça marcada move o grupo inteiro; Girar gira o grupo em volta do centro; Remover apaga todas; Desfazer volta.
- **Setas ▲◀▼▶** movem a seleção (ou a peça única) uma casa; **Passo ½** muda para meia casa, o que permite peças de largura 1 ficarem de fato no meio de peças de largura 2.
- **Centralizar** põe a seleção no eixo do foguete (em meias casas). Recusa mover (com aviso) se bater em outra peça.
- Teste `tests/ui/multi.js`.

## Novidades 0.25.0 (peças e encaixes)

- **10 peças novas:** Cápsula modular (topo plano, sem cone, para continuar construindo por cima), Tanque fino (largura 1), Tanque isolado (espuma laranja), Tanque de aço (curto e largo, rebitado), Motor lateral (gire com R para empurrar de lado), Motor em grupo (4 bocais), Adaptadores 2→1 e 2→4, Anéis de junção 2 e 4. Aparecem na paleta; no modo carreira abrem pelas missões de altitude/espaço.
- **Transições:** o construtor marca cada junção entre peças empilhadas — linha branca fina quando encaixa bem, linha laranja tracejada com "⚠ 4→2" quando a largura muda demais sem adaptador, e avisa ao colocar a peça. As carenagens de junção que já existiam continuam suavizando degraus pequenos.
- Teste `tests/variants.js` (as peças existem, são válidas e voam; adaptador e motor lateral simulam sem erro). Visual conferido só em captura headless.

## Novidades 0.24.2 (desempenho e avisos)

- **Desempenho:** em telas de toque a resolução de desenho padrão passou de 2× para 1,5×. Em celular simulado (844×390, DPR 3, CPU 4× mais lenta, Chromium sem GPU) os quadros acima de 50 ms caíram de 47 para 15 e o p95 de 100 para 67 ms. Não medido em celular real.
- **Avisos de perigo:** faixa vermelha pulsante + alarme gravado para SUPERAQUECENDO (>85% do limite), QUEDA RÁPIDA (>45 m/s a menos de 600 m sem paraquedas) e COMBUSTÍVEL ACABANDO (<5% com motor ligado). Respeita "reduzir movimento". Teste `tests/ui/danger.js`.

## Novidades 0.24.1 (som)
- **Sons gravados de verdade** no lugar dos sintéticos: motor (loop que acelera com o gás), ignição, separação de estágio, explosões (2 variações), pouso, vento, RCS, cliques de botão, compra, "sem fundos", acoplar, conquista. Todos gratuitos para uso comercial sem crédito (Mixkit e Freesound CC0); fontes e licenças em `AUDIO.md`.
- Variação de pitch e variantes sorteadas para não soar repetido, limite de vozes, e volta ao som sintético se os arquivos não carregarem. Teste: `tests/ui/snd.js`.
- Ainda falta: sons próprios dos itens alienígenas, alarme ligado a perigos e música.

## Novidades 0.24.0 (robustez)
- **Cartão de erro:** se algo der erro no jogo, aparece "Algo deu errado" com *Tentar de novo*, *Voltar ao menu* e *Copiar detalhes*, em vez de congelar. O último salvamento bom não é tocado.
- **Salvamento versionado:** o salvamento agora tem versão (2) e migração de versões antigas (testado com um salvamento v1). Antes de gravar, a cópia anterior válida vai para um backup; se o principal estiver danificado, o jogo carrega o backup e avisa. O voo salvo também tem backup.
- **Armazenamento cheio/bloqueado:** o jogo continua funcionando e avisa que o progresso não está sendo salvo.
- **Sorteios com semente:** os contratos usam um gerador com semente cujo estado vai no salvamento (recarregar não re-sorteia).
- **Verificado:** a simulação já era determinística e independente do tamanho do quadro (`tests/det.js`: mesmo voo repetido igual; 30/60/144 fps e órbita de 1 h com passos de 1/60 s a 1 s dentro de 400 m). Testes novos: `tests/det.js`, `tests/ui/safe.js`.
- Ainda não feito: som real gravado, fontes embutidas, interface com ícones e movimento, tutorial jogável, medição no celular.

## Novidades 0.23.3
- **Nenhuma nave some sozinha:** antes, ao lançar outra, o jogo só perguntava se a nave ativa estivesse viva e o voo tivesse mais de 5 s; fora disso (por exemplo, nave anterior recém-destruída ou foguete pousado), o voo salvo era apagado em silêncio. Agora qualquer nave viva no mundo faz o jogo perguntar, o botão principal é **Lançar mantendo minhas naves**, "Repetir voo" depois de uma explosão mantém as outras naves, e "Voltar à montagem" salva tudo.
- **Frota:** novo botão no menu de voo (⋯) e na pausa. Lista todas as naves, com **Controlar** e **Apagar** (pede confirmação). É a única forma de apagar uma nave, além de "Limpar detritos" e "Apagar tudo".
- Limite de naves no mundo subiu de 12 para 40. Teste: `tests/ui/fleet.js`.

## Novidades 0.23.2
- **Aviso de lançamento mais claro:** com satélites salvos, a pergunta agora diz "Seus satélites estão salvos" e o botão principal é **Lançar mantendo meus satélites**. Apagar tudo virou um botão vermelho separado ("Apagar tudo e começar do zero"). Antes parecia que a única opção era descartar o voo.

## Novidades 0.23.1
- **Correção (SAS prógrado/retrógrado):** com pouco torque o SAS girava depressa demais, passava do alvo e oscilava (erro de 30° a 95° mesmo depois de 80 s). Agora a velocidade de giro é limitada pela capacidade de frenagem e a nave para exatamente no alvo (erro ~0,1°). Vale também para radial/anti-radial. Teste: `tests/sas.js`.

## Novidades 0.23.0
- **Colônia dos Luaginigenas na Luna:** a colônia fica sob uma **cúpula de vidro indestrutível** (72 m × 20 m): nave que bate nela explode. Pouse do lado de fora (a faixa “Colônia ◀ km” no painel mostra a direção e a distância) e entre pela **eclusa** de uma das bordas: a pé, com o astronauta (“Sair da nave” → andar até a eclusa → **ENTRAR NA COLÔNIA**), ou de **rover** (dirija até a parede de vidro, ao lado da eclusa). Dentro, as casas são tocas cavadas na rocha, e há a barraca do Joaquim e uma lavra de pedras. Joaquim (o comerciante cinza) abre a **Loja alienígena**: 8 itens, todos com mecânica própria (e um defeito), de compra única e caros.
- **Itens:** Motor Mastiga-Pedra (queima pedra; funil enche sozinho pousado), Tanque-Bomba (bombeia combustível a outra nave < 50 m), Antena Sussurro (funciona sem bateria), Painel Raio-de-Cristal (manda energia a outra nave < 20 km), Escudo Casca-Rocha (queima na reentrada; “Soltar escudo” leva o calor), Pata-Âncora (ancora e colhe Pedras), Núcleo Ciclope (Pouso assistido), Garra de Pedra (captura nave sem porta). Botões novos aparecem à esquerda no voo só quando a nave tem a peça.
- **Joaquim na Terra:** por $ 100.000 ele embarca; se a nave pousar na Terra ele fica para sempre numa nova aba **JOAQUIM** (mesma loja). Se a nave for destruída (ou o voo descartado) ele volta para casa e o dinheiro é devolvido.
- **Pedras:** a Pata-Âncora ancorada colhe pedras; cada 100 kg entregues na Terra = 1% de desconto na loja (até 25%).
- Peças alienígenas só no modo carreira exigem compra; no modo livre são liberadas. Custo por lançamento de cada peça = 10% do preço (70% volta se pousar na Terra).
- Valores provisórios: nada disto foi testado num celular de verdade, só em simulação/navegador. Testes: `tests/alien.js`, `tests/ui/alien.js`.

## Novidades 0.22.2
- **Correção (satélite sumia):** depois de "Sair (voo salvo)", abrir a aba VOAR criava um voo novo que sobrescrevia o salvo, e o botão Lançar também apagava o salvo, então o satélite sumia. Agora a aba VOAR retoma o voo salvo e Lançar oferece "Lançar no mesmo mundo". Agora ele retoma o voo salvo e oferece "Lançar no mesmo mundo". Se o foguete novo for destruído, o mundo é salvo com as outras naves vivas (satélites e estações) em vez de ser apagado. Teste: `tests/ui/keep.js`.
- **Correção (estágio sem cápsula):** uma nave sem cápsula/núcleo robótico não tem quem a comande: o motor a líquido desliga mesmo que o acelerador esteja ligado (foguete sólido queima até acabar), e o botão Nave só alterna entre naves com comando. Teste: `tests/debris.js`.
- **Destruir destroços:** botão **Limpar detritos** no menu de voo (⋯), além do menu de pausa; remove estágios soltos e ruínas e mantém satélites e estações.

## Novidades 0.22.1
- **Reentrada redesenhada:** o fogo agora são ramos que nascem da borda da nave que enfrenta o ar e seguem o contorno dela (calculado a partir dos polígonos das peças), com uma linha de choque intensa na própria borda. Mudam de forma a cada instante e ficam mais longos e brilhantes com o calor. Sem nuvem de fogo genérica nem listras.

## Novidades 0.22.0
- **Reentrada com fogo:** a nave em reentrada deixa uma esteira contínua de plasma (brilho branco-amarelo que esfria para laranja e vermelho), sem as listras amarelas. A chama é emitida ao longo do caminho, então fica contínua mesmo a km/s.
- **Desaceleração do ar:** o HUD mostra `DESACEL.` em g (fica vermelho acima de 4 g) e a tela treme levemente conforme o freio aerodinâmico.
- **Terra deixou de ser uma bola verde:** na vista afastada do voo o planeta mostra oceanos, continentes, gelo e nuvens (e crateras nos outros corpos); o relevo gira com o planeta, também no mapa.
- **Correção (fundo escorregando):** colinas, nuvens e detalhes do chão ficavam parados enquanto a Terra gira; com o foguete no chão o cenário deslizava a até ~465 m/s. Agora giram com o planeta e ficam parados em relação à nave.
- **Correção (spawn):** ao lançar uma nave depois de o mundo andar (ex.: "Lançar no mesmo mundo"), ela nascia longe da plataforma, que gira com a Terra. Agora nasce sobre ela. Teste: `tests/spawn.js`.

## Novidades 0.21.4
- **Correção (texto da pintura):** tocar no campo de texto da janela Pintura fechava a janela, então não dava para escrever. O toque em áreas sem botão dentro de qualquer janela agora é ignorado; só o fundo escuro e os botões fecham. Teste: `tests/ui/ptext.js`.

## Novidades 0.21.3
- **Comunicações:** o centro de controle passa a ser uma rede global de antenas (conta o ponto da superfície da Terra mais próximo da nave), então uma estação em órbita baixa fala com a Terra de qualquer lado do planeta; a Terra só bloqueia a linha entre a estação e a nave distante. Validado ponta a ponta em simulação (`tests/pilot/e2e.js`): estação lançada primeiro, relé lançado depois no mesmo mundo, transferência à Luna e captura; atrás da Luna a sonda só tem sinal pela estação (148 de 240 amostras de 5 s), e sem a estação fica sem sinal.

## Novidades 0.21.2
- **Exemplo pronto: Relé / módulo de estação (antena + porta):** foguete de 2 estágios que leva ao espaço um núcleo robótico com antena parabólica, bateria, painel solar e porta de acoplamento. O piloto automático de teste (`tests/relay.js`) o deixa em órbita baixa (Pe 90 km, Ap 110 km) com ~3 180 m/s de Δv, o suficiente para seguir à Luna como relé. Dica de voo: incline cedo (~20°) e, ao circularizar, mantenha a altitude (a nave é leve e sobra empuxo).

## Novidades 0.21.1
- **Lançar outra nave no mesmo mundo:** com um voo em andamento, o botão Lançar do editor pergunta se a nova nave sai da plataforma **no mesmo mundo** (estações, satélites e relés já em órbita continuam e o tempo segue) ou se começa um **novo voo**. Isso permite montar a cadeia de comunicação aos poucos: lance a estação, depois o relé, depois a sonda. Teste: `tests/ui/add.js`. (Nenhum projeto pronto de estação/relé foi incluído: o piloto automático de teste não conseguiu validar o modelo que tentei, então não o publiquei.)

## Novidades 0.21.0
- **Comunicações e relés:** a telemetria (apoastro, periastro, combustível, Δv, energia) só aparece enquanto a nave tem sinal até o centro de controle na Terra. Cada nave com energia é um nó de rede (transponder básico ~1 500 km); as novas peças *Antena de rádio* (2 500 km, 6 W) e *Antena parabólica* (30 000 km, 30 W) ampliam o alcance, e qualquer nave com energia e antena faz de **relé** (cadeia Terra → estação → satélite → sonda). Alcance de um elo = √(alcance A × alcance B); a linha de visada é bloqueada pela Terra, pela Luna e outros corpos. Sem sinal: HUD mostra SEM SINAL e esconde órbita/combustível/Δv (altitude e velocidade ficam, como instrumentos locais) e a trajetória some do mapa. O mapa desenha os elos e a estação de controle; aviso de sinal perdido/restabelecido. Desligável com `commsMode` (Oficina). Testes: `tests/comms.js`, `tests/station.js` (estação montada por acoplagem fecha a cadeia até a Luna).
- **Acoplagem:** a porta acoplada passa a conduzir combustível entre as naves (0.20.3) e motores ainda não acesos de um módulo acoplado voltam a poder ser acionados (`tests/dock4.js`).

## Novidades 0.20.2
- **Mapa:** marcador laranja "Saída da esfera" no ponto em que a trajetória sai da esfera de influência (ejeção para o planeta-pai), e o zoom automático do mapa passa a enquadrá-lo.

## Novidades 0.20.1
- **Aviso de bateria fraca:** abaixo de 15 % com consumo maior que a geração, o voo avisa para desligar o SAS ou usar painel solar/RTG (descoberto no piloto Terra-Luna-Terra: o SAS ligado esvaziou a bateria numa viagem de 12 h).

## Novidades 0.20.0
- **Peças estruturais:** *Viga estrutural* (4×1) e *Coluna estrutural* (1×4), em treliça, para ligar módulos e montar estações (desbloqueadas na missão de altitude).
- **Contratos:** ícone de alvo ◎ no lugar do quadrado dourado.
- **Teste de ponta a ponta:** `tests/pilot/` pilota a física do jogo (sem trapaça) até pousar na Luna, decolar, voltar e pousar na Terra de paraquedas (ver README da pasta).

## Novidades 0.19.4
- **Tradução:** o parágrafo "Voar" da Ajuda ficava parte em português no modo inglês (a chave de tradução incluía tags e espaços finais). Corrigido, e novo teste `tests/ui/i18n-full.js` que percorre as telas em inglês (carreira, missões concluídas, pintura) e falha se sobrar português.

## Novidades 0.19.3
- **Correção de tradução:** na árvore de progresso, o nome do nó concluído ("Decolagem") ficava em português no modo inglês porque o "✓" dividia o texto; agora traduz ("Liftoff").
- Capturas de reserva da loja (`store/phone-*.png`) regeneradas com a versão atual.

## Novidades 0.19.2
- **Janela de transferência no mapa:** o cartão da órbita mostra "Janela → Luna" (e as outras luas), com o tempo aproximado até a posição certa da lua para a queima de transferência de Hohmann (órbita ~circular e prógrada). O teste `tests/window.js` confere: queimando na janela a nave passa a ~2700 km da Luna; queimando 25 min depois, erra por ~15000 km. Em telas baixas em retrato o cartão corta as linhas extras.

## Novidades 0.19.1
- **Limpar detritos:** no menu de pausa do voo, remove os pedaços soltos sem controle (estágios vazios, anel do conector) e mantém a nave ativa e as que têm cápsula/sonda. Novo teste `tests/ui/db.js`.

## Novidades 0.19.0
- **Aviso antes de lançar** (a partir do estudo do vídeo de referência): ao tocar em Lançar, se faltar paraquedas, escudo térmico, empuxo para decolar (TWR < 1) ou a nave for aerodinamicamente instável (CP à frente do CM), aparece uma janela com as pendências e as opções "Cancelar" e "Lançar mesmo assim". Não impede o lançamento. Novo teste `tests/ui/wn.js` (os testes automáticos pulam o aviso, exceto com `?warn=1`).

## Novidades 0.18.3
- **Anel do conector solto na separação:** ao acionar o desacoplador axial, o anel do conector deixa de ficar preso ao estágio de baixo e cai de lado como uma peça própria, girando devagar. O estágio de cima fica com o motor exposto. Novo teste `tests/ring.js`.

## Novidades 0.18.2
- **Conector de estágios como carenagem oca:** quando há um motor logo acima de um desacoplador, o conector vira uma carenagem do mesmo diâmetro do tanque que envolve o motor e liga o combustível de cima ao estágio de baixo, tampando o que há entre os dois (como um "interstage" real). Ao separar, o motor fica exposto.
- **Visão interior** (botão no editor): mostra o motor por dentro da carenagem, em translúcido; desligada, a carenagem aparece opaca e nervurada. A escolha fica salva.

## Novidades 0.18.1
- **Conector de estágios visível:** o desacoplador (conector de estágios) agora vira um anel que acompanha a largura do tanque acima e do motor abaixo, com faixa de aviso e parafusos, sem o "pescoço" que deixava o vão aberto (editor e voo).
- **Junção entre larguras diferentes:** tanque estreito sobre largo (ou motor sob tanque) ganha uma saia cônica da cor do casco que tampa o degrau.
- **Física:** o arrasto agora considera o "ombro" exposto de um degrau de largura (adaptador cônico e conector de estágios o eliminam). Novo teste `tests/steps.js`.

## Novidades 0.18.0

Dez melhorias escolhidas numa análise crítica das 50 ideias (prioridade: perda de dados, abandono, retenção, personalidade):

1. **Exportar/importar progresso** (Ajuda): copia/cola o save inteiro (projetos, missões, fundos, pintura). A importação valida o texto e guarda uma cópia de segurança do progresso anterior (`orbitforge.v1.bak`).
2. **Tutorial guiado**: anel pulsante no controle certo (ESTÁGIO, giro, GÁS, MAPA) que avança sozinho quando você faz a ação; dá para pular, e o botão Tutorial da Ajuda reinicia.
3. **Controles reconfiguráveis**: mão esquerda (espelha estágio, gás e giro), tamanho dos controles (normal/grande/pequeno) e opacidade (total/média/baixa).
4. **Acessibilidade**: texto grande e modo daltonismo (verde/vermelho viram azul/laranja).
5. **Telemetria**: gráficos de altitude, velocidade (em relação ao solo) e aceleração do motor no menu de pausa e ao fim do voo.
6. **Contratos aleatórios**: sempre 3 ativos (altitude, periastro de órbita, velocidade, altitude com foguete leve); ao cumprir, pagam em carreira e geram outro; "Trocar" sorteia um novo.
7. **Árvore de progresso**: ramos Subida, Estágios, Órbita, Lua e Mundos, com o estado de cada missão e as peças que libera.
8. **Pintura por peça**: além da pintura do foguete, a peça selecionada pode ter casco e destaque próprios.
9. **Chamas por motor**: líquido laranja, vácuo azul-branco longo, pesado amarelo com diamantes de choque, sólido vermelho com fagulhas, íon como feixe violeta fino.
10. **Diâmetro de 6**: Tanque colossal, Adaptador colossal (6→4) e Motor Colosso (1,4 MN), liberados com a missão "Altitude extrema". Teste de voo: `tests/heavy.js`.

Testes novos: `tests/ui/ex.js`, `ac.js`, `gd.js`, `tl.js`, `ct.js`, `tr2.js` e `tests/heavy.js`.

## Novidades 0.17.1

- **Corpos celestes com identidade:** no mapa, Terra ganhou oceanos, continentes, calotas polares e nuvens; Luna e Mira, crateras e mares; Nix, faixas de poeira alaranjadas; Eos, gelo e fraturas. O lado escuro continua escurecido.
- **Espaço com cor:** nebulosas suaves roxas e azul-petróleo no fundo do mapa e do voo em órbita.

## Novidades 0.17.0

- **Visual novo, com personalidade.** As peças ganharam arte ilustrada retrô-futurista: bocais de cobre com tubos de resfriamento e turbobombas, cápsula com escudo térmico em ladrilhos e janela de latão, boosters com chevrons, aletas em cor de sinal, desacopladores com listras de aviso, painéis solares com moldura dourada e células. Cada peça é desenhada uma vez e guardada em cache (sem custo extra por quadro).
- **Pintura do foguete (botão "Pintura" no construtor):** o jogador escolhe a cor do casco, a cor de destaque, o padrão (faixa, setas, xadrez, pontos ou nenhum), o emblema (estrela, raio, anel, bandeira) e um texto próprio. Letreiro e emblema aparecem **uma única vez**, no tanque principal; nada de texto repetido em todo tanque. Sem escolha, cada projeto nasce com uma pintura diferente (derivada do nome). A pintura é salva no projeto, acompanha Duplicar/Copiar/Colar e aparece no voo.
- **Base de lançamento redesenhada:** torre laranja e branca com braços de serviço, piso com faixa de aviso, prédio de controle, esferas de propelente e biruta. Nuvens com volume e colinas com luz de contorno.
- Teste novo: `tests/ui/pn.js`.

## Novidades 0.16.42

- Mapa em paisagem baixa: o rótulo do corpo ("Terra") não se sobrepõe mais à barra de escala (o rótulo é limitado acima dela).
- Os PNGs de depuração que os testes de UI geram na raiz deixaram de ser versionados (`.gitignore`).

## Novidades 0.16.41

- Paisagem baixa (≈ 800×360): o **horizonte artificial** ficava em cima da base do foguete (que fica no centro da tela) e da chama do motor; agora fica à direita do foguete (`left: 50% + 70px`). Teste de layout `lay` continua passando em todos os tamanhos.

## Novidades 0.16.40

- Retrato: com o **painel do nó de manobra** aberto, o aviso (toast) cobria os botões de Posição; agora aparece numa área livre do mapa (acima do planeta).

## Novidades 0.16.39

- Consistência: a janela Análise e o tutorial diziam "≈ 4000 m/s" para chegar à órbita enquanto o painel do construtor indica 4500 m/s. Agora todos dizem **≈ 4150 m/s no melhor caso; mire em 4500** (medido com o piloto automático de teste: 4150 m/s até 90×110 km).

## Novidades 0.16.38

- Ajuda em retrato: os botões de configuração (Modo, Gráficos, Vibração, Tutorial, Idioma) agora formam uma **grade de 2 colunas** alinhada (antes empilhavam desalinhados à direita, em 4 linhas).

## Novidades 0.16.37

- Retrato: com o **mapa aberto**, o aviso (toast) sobrepunha a barra de foco (TERRA/LUNA/…/MINHA NAVE); agora aparece acima dela (`body.inmap`).

## Novidades 0.16.36

- Status do HUD mais claro: **REENTRADA** (órbita com periastro ≥ 0 mas descendo dentro da atmosfera) e **ÓRBITA INSTÁVEL** (periastro dentro da atmosfera, ainda fora dela) no lugar de "ÓRBITA BAIXA", que confundia (uma nave caindo a 36 km aparecia como órbita baixa). Teste `tests/ui/st2.js`; inglês REENTRY / UNSTABLE ORBIT.

## Novidades 0.16.35

- **Correção: queda vertical aparecia como "ESCAPE"/sem apoastro.** Numa trajetória puramente radial (sem velocidade lateral, p. ex. descendo reto sobre uma lua) a excentricidade calculada dava ≥ 1 por ruído de ponto flutuante e a órbita era classificada como aberta, embora a energia seja negativa. Agora uma energia negativa sempre é órbita ligada (periastro dentro do corpo, apoastro na altitude atual). Teste `tests/radial2.js` (falhava antes).
- Retrato: o aviso (toast) fica acima dos botões CORTA/MÁX/ESTÁGIO em vez de cobri-los.

## Novidades 0.16.34

- **Recorte de tela (notch/câmera)**: o WebView agora fica dentro de um `FrameLayout` que aplica como margem só o recorte da tela (`DisplayCutout`, API 28+), para a barra de abas e o HUD não ficarem atrás da câmera — relevante no Android 15+/targetSdk 36, onde o edge-to-edge é obrigatório. Barras do sistema (ocultas no modo imersivo) não entram na conta, para a tela não "pular" quando elas aparecem por um instante. Compila e o jogo continua igual no Chromium; **o efeito só pode ser confirmado em aparelho real com recorte**.

## Novidades 0.16.33

- **Vibração (feedback tátil)** ao trocar de estágio, pousar, explodir e concluir missão; botão "Vibração: Ligada/Desligada" na Ajuda (salvo no progresso). Nova permissão `VIBRATE` (normal, concedida automaticamente; ainda sem INTERNET) — `STORE.md` atualizado (a declaração de permissões no Play Console deve citar só Vibração). Teste `tests/ui/vb.js` verifica as chamadas de `navigator.vibrate`; se o motor de vibração do aparelho real responde, não foi verificado.

## Novidades 0.16.32

- Painel do construtor mostra se o **Δv basta para órbita baixa** (≥ 4500 m/s, verde) ou **quanto falta** (cinza), usando o Δv por estágio. Referência: o piloto automático de teste gasta ≈ 4150 m/s até 90×110 km. Traduzido; teste `tests/ui/dvo.js`.

## Novidades 0.16.31

- **Compatibilidade com WebView antigo**: trocados `??` (Chrome 80+) e spread de objeto (`...last`, Chrome 60+) por equivalentes ES2017; um `SyntaxError` num arquivo derrubaria o jogo inteiro em WebViews antigos. Novo teste `tests/es2017.js` (parser acorn) na suíte. Não cobre CSS (`gap` em flexbox exige Chrome 84+; sem ele só some o espaçamento).

## Novidades 0.16.30

- Ajuda atualizada (pt/en): modos do SAS incluem ALVO e MANOBRA (e quando aparecem).

## Novidades 0.16.29

- **SAS MANOBRA**: novo modo do botão SAS (aparece no ciclo só quando existe um nó de manobra). Aponta a nave para a direção da queima do nó (prógrado×Δv prógrado + radial×Δv radial na posição do nó), em passo fino e grosso; se o nó for apagado, volta a MANTER com aviso. Teste `tests/ui/sn.js` (nó retrógrado no apoastro → a nave gira até o ângulo certo; a nave padrão gira devagar, ≈ 20 s para meia volta, por causa da inércia).

## Novidades 0.16.28

- **Ir ao Nó** (menu ⋯): acelera o tempo sozinho até ~15 s antes de começar a queima do nó de manobra (considera a duração da queima: chega a 15 s + metade da queima antes do nó). Recusa sem nó ("Crie um nó de manobra primeiro"). Teste `tests/ui/an.js` (nó no apoastro: sobram ≈ 20 s).

## Novidades 0.16.27

- **Ir ao Apoastro / Ir ao Periastro** (menu ⋯ do voo): o jogo acelera o tempo sozinho, escolhendo o maior nível que ainda deixa ~2 s reais até o ponto, e para ao chegar. Cancela se houver empuxo, entrada na atmosfera/solo ou ao tocar em Tempo +/−/x1; só com órbita fechada e no espaço. Novo `Sim.eventTimes` (tempo até Pe/Ap, antes só calculado no cartão do mapa). Teste `tests/ui/ap.js`; Ajuda e inglês atualizados.

## Novidades 0.16.26

- **Correção: aceleração de tempo (x100000) rumo ao planeta destruía a nave num único quadro.** Com a nave descendo de 300 km e o tempo no máximo, a queda inteira (~280 s de jogo) cabia em um quadro de 16 ms e a nave morria na reentrada sem o jogador ver nada. Agora o salto por quadro é limitado a 1/4 do tempo restante até a zona de passo fino (atmosfera + 3 km), o que dá uma janela de reação (o jogo já reduzia o warp para x5 ali). Teste `tests/ui/wl.js` (falha sem a correção).

## Novidades 0.16.25

- Nova dica de voo **"Combustível do estágio acabou"**: quando o motor ativo fica sem combustível e ainda há estágios, o jogo manda tocar ESTÁGIO (antes o jogador podia ficar olhando um motor mudo). Uma vez por instalação; traduzida; teste `tests/ui/em.js`.

## Novidades 0.16.24

- Construtor avisa (vermelho) quando há motor em estágio mas **sem combustível alimentando-o** (sem tanque ligado ou tanques vazios): "Motor sem combustível: ligue um tanque a ele". Antes o foguete era "Pronto para lançar" e o motor nunca ligava. Traduzido; teste `tests/ui/nf.js`.

## Novidades 0.16.23

- Construtor avisa (vermelho) quando o projeto tem motores mas **nenhum está atribuído a um estágio** (Est = —): "Nenhum motor está em um estágio: use Est + ou Auto est." Antes o foguete lançava e o botão ESTÁGIO não acendia nada. Traduzido; teste `tests/ui/ns.js`.

## Novidades 0.16.22

- Construtor avisa antes de lançar: **"TWR abaixo de 1: não sai do chão"** (vermelho) ou **"TWR baixo: decolagem muito lenta"** (TWR < 1,25), usando o empuxo do 1º estágio. Antes só dava para descobrir no voo. Aviso traduzido; teste `tests/ui/lw.js`. (Detalhe técnico: o tradutor trata `<` em texto de HTML como tag — evitar `<` em mensagens de UI.)

## Novidades 0.16.21

- **Correção: TWR/empuxo do painel de montagem estavam inflados.** O painel somava o empuxo de *todos* os motores (inclusive os de estágios superiores): o foguete padrão mostrava 260 kN e TWR 2,01, mas só o motor do 1º estágio acende na plataforma (190 kN → TWR 1,47; aceleração medida na simulação ≈ 1,50). Agora empuxo, TWR e Δv vêm da análise por estágio (mesma da janela Análise; Δv = soma dos estágios com Isp de vácuo). Projetos que não podem ser lançados continuam usando a soma bruta. Teste `tests/ui/tw.js` compara o painel com a aceleração real.

## Novidades 0.16.20

- Barra de controles do voo (PAUSA/MAPA/NÓ/…/TEMPO +) em retrato e paisagem baixa: mesma borda esmaecida e sem barra de rolagem, indicando botões além da tela (antes "TEMPO +" aparecia cortado).

## Novidades 0.16.19

- **Acabamento do construtor em retrato**: as faixas roláveis (projetos, ferramentas, paleta) agora esmaecem na borda direita e não mostram barra de rolagem, deixando claro que há mais botões (antes o último aparecia cortado sem indicação). Teste de toques aleatórios `tests/ui/mk.js` (3 sementes × 700 toques em todas as telas, sem nenhum erro JS) adicionado.

## Novidades 0.16.18

- **Áudio em segundo plano**: ao apertar Home/trocar de app (ou esconder a página), o contexto de áudio é suspenso — o ronco do motor não continua tocando — e é retomado ao voltar. O voo já era pausado e salvo; agora o som também. Teste `tests/ui/au.js`. (Não verificado em aparelho real: só o comportamento do `AudioContext` em Chromium.)

## Novidades 0.16.17

- Nova dica de **pressão máxima (Max-Q)**: entre 2 e 22 km, acima de 350 m/s, com motor a >85% e a cápsula passando de 45% da tolerância de calor, o jogo avisa para reduzir a aceleração antes do superaquecimento crítico (a dica antiga só aparecia aos 75%). Em simulação, sem limitar a aceleração a cápsula se destrói por volta de 30 km. Teste `tests/ui/mq.js`; tradução em inglês incluída.

## Novidades 0.16.16

- Oficina › Mods: "0 peças · 0 corpos" aparecia em português no modo inglês; traduzido. Novo teste `tests/ui/pt.js` varre construtor, missões, abas da oficina, ajuda, voo, mapa, nó e pausa em busca de português no modo inglês.

## Novidades 0.16.15

- **Abas do topo** (MONTAR/VOAR/MISSÕES/OFICINA/AJUDA) transbordavam em telas de ≤370 px ("WORKSHOP" 81 px em 72 px de espaço); fonte e espaçamento reduzidos nessas telas. `lay.js` agora falha se alguma aba transbordar.
- A dica do tutorial que ficava visível ao abrir o mapa agora some quando o mapa abre.

## Novidades 0.16.14

- HUD de voo em retrato: valores como "-599.9 km" quebravam de linha; agora ficam em uma linha, e em telas de 320 px a fonte reduz para caber (antes o painel transbordava ~34 px).
- Telas muito estreitas (≤340 px, ex.: 320×568): o mostrador de atitude é escondido, porque não há espaço sem sobrepor CORTA/MÁX e o giro.
- `lay.js` passou a incluir 320×568 e a falhar se o HUD transbordar na horizontal. Nova captura de voo para a ficha da loja (`store/phone-2-flight.png`).

## Novidades 0.16.13

- Compatibilidade com WebView antigo: a propriedade CSS `inset` (Chrome 87+) agora tem fallback com `top/right/bottom/left`, para que a tela de jogo e os painéis não quebrem em aparelhos com WebView desatualizado. (O `minSdk` é 23; o WebView normalmente se atualiza pela Play Store, mas nem sempre.) Também usamos `gap` em flexbox (Chrome 84+), sem fallback.

## Novidades 0.16.12

- **Construtor**: o painel de ferramentas da peça selecionada e o botão LANÇAR se sobrepunham de 3 a 15 px à paleta de peças em vários tamanhos de tela (o pior caso, 15 px, em 740×340); ajustados. `lay.js` agora verifica o construtor nos 6 tamanhos.

## Novidades 0.16.11

- Botão ACOPLAR/DESACOPLAR: em retrato encostava ~6 px na barra de aceleração (que agora termina mais acima) e em paisagem baixa ficava sobre o direcional RCS (agora fica acima dele). `lay.js` passa a lançar uma nave já acoplada, com RCS, e a conferir também esse botão nos 6 tamanhos.

## Novidades 0.16.10

- **Direcional RCS em paisagem baixa** (740×340, 900×420): o painel ▲◀▶▼ se sobrepunha ao mostrador de atitude e (em 740×340) aos botões CORTA/MÁX; agora fica acima deles, à direita. `lay.js` passa a lançar um foguete com RCS e falha se esse painel sobrepuser outro controle (confirmado: falha sem a correção, passa com ela).

## Novidades 0.16.9

- **Nó de manobra em retrato**: o painel do nó cobria a barra de corpos do mapa e a barra de aceleração; agora, em retrato, a barra de corpos se esconde enquanto o nó está aberto e o painel deixa a barra de aceleração livre. Em paisagem o painel também não toca mais a barra de aceleração. `lay.js` verifica isso nos 6 tamanhos de tela.

## Novidades 0.16.8

- Paisagem baixa (740×340, 900×420): o mostrador de atitude sobrepunha ~6 px o painel de giro; afastado. O teste `lay.js` agora também falha se esses controles se sobrepuserem em qualquer um dos 6 tamanhos de tela testados.

## Novidades 0.16.7

- Telas estreitas (≤380 px, ex.: 360×640): o mostrador de atitude ficou menor e não sobrepõe mais os botões CORTA/MÁX (sobreposição de ~20 px medida).

## Novidades 0.16.6

- Todos os botões visíveis (build e voo, 412×915) têm agora pelo menos 44×44 px em telas de toque (largura mínima também).

## Novidades 0.16.5

- **Acessibilidade**: botões e abas têm no mínimo 44 px de altura em telas de toque (antes 32–36 px, abaixo da recomendação de ~48 dp). Em paisagem muito baixa (≤430 px) os botões continuam compactos para caber. Layout conferido em 360×640 e 412×915.

## Novidades 0.16.4

- **Dica de pouso motorizado**: ao descer a mais de 30 m/s abaixo de 2,5 km com motor e sem paraquedas, o jogo sugere SAS RETRÓGRADO, acender o motor e frear abaixo de ~8 m/s. Antes só havia dica de pouso com paraquedas, e os pousos nas luas não tinham orientação. Teste: `tests/ui/hl.js`.

## Novidades 0.16.3

- **Dica de superaquecimento**: quando a temperatura passa de 75% da tolerância (e acima de 600 K) em voo, o jogo avisa para reduzir a aceleração. Antes a nave era destruída por superaquecimento (1700 K) sem nenhum aviso — a simulação mostrou que subir a pleno empuxo com uma cápsula exposta mata a nave a ~30 km de altitude.
- Novos testes: `feasible` e `ascent2` (foguete de progressão chega à órbita com Δv de sobra para as luas), `ht`.

## Novidades 0.16.2

- **Correção (retrato)**: no construtor, o foguete ficava com a ponta (cápsula) escondida atrás do painel de dados em telas pequenas; agora o enquadramento inicial considera a altura do painel e o foguete inteiro aparece.
- Novos testes de toque/fluxo em retrato (`tb`, `tf`, `tf2`, `tf3`, `tf4`, `jr`, `lay`).

## Novidades 0.16.1

- **Correção**: tocar em ESTÁGIO na plataforma agora liga a aceleração (antes o motor "acendia" com aceleração 0 e a nave não saía do chão, contrariando a dica do tutorial). No espaço, a aceleração em 0 continua sendo respeitada. Testes novos: `tests/ignite.js`, `tests/ui/tf.js`, `tests/ui/tb.js`.

## Novidades 0.16.0

- 3 novas missões de carreira (agora 19): **Órbita de Mira** (60 000), **Órbita de Eos** (130 000) e **Retorno da Luna** (120 000: visitar a Luna e pousar inteiro na Terra). Traduzidas para o inglês.
- Condições verificadas por simulação do verificador de missões (marcar o estado de voo e checar que são concluídas); o cumprimento em voo real depende de executar as órbitas/viagens.

## Novidades 0.15.11

- Ícone monocromático (Android 13+ "ícones temáticos"), silhueta do foguete.

## Novidades 0.15.10

- Paisagem em telas baixas (≤430 px): barra de controles em uma linha com botão ⋯ e painel secundário de telemetria recolhido, liberando a nave na tela.

## Novidades 0.15.9

- Interface: dicas do tutorial não cobrem mais a barra de controles (em retrato ficam acima do botão de estágio, em paisagem no meio da tela) e não aparecem sobre o mapa; cartão de órbita do mapa mais compacto em retrato.

## Novidades 0.15.8

- Ajuda em inglês: "Voar:", "Desfazer/Refazer", "empuxo" e "tomba" que ficavam em português agora traduzidos.

## Novidades 0.15.7

- Corrigido: aviso "Missão concluída: <nome>" e a linha "ALVO" do HUD apareciam em português no jogo em inglês.
- Oficina e tablet (800×1280) conferidos em retrato sem sobreposição.

## Novidades 0.15.6

- Parágrafo "Como jogar" da Ajuda agora traduzido em inglês. Telas de missões/ajuda/pausa conferidas em retrato (412×915) sem sobreposição.

## Novidades 0.15.5

- **Modo retrato de verdade**: o app volta a girar livremente (`fullSensor`); a trava em paisagem das versões 0.14.4–0.15.4 foi um erro meu.
- HUD compacto em retrato: faixa de controles em uma linha (botão ⋯ mostra zoom/nave/trajetória/som), telemetria em 4 colunas, barra de combustível vertical à esquerda, aceleração à direita, botão de estágio grande embaixo.
- Construtor em retrato: ferramentas em faixa horizontal acima da paleta; foguete reposicionado para não ficar sob ela.
- Ainda **não testado em aparelho real** (apenas Chromium headless).

## Novidades 0.15.4
- **Requisito do Google Play**: o app agora usa `targetSdk 36` / `compileSdk 36` (Android 16) com Android Gradle Plugin 8.10.1. A Play Console exige API 36 para apps novos e atualizações desde 31/08/2026 (até 01/11/2026 com extensão); com `targetSdk 34` o envio seria recusado. Compila (APK e AAB release com R8); não testado em aparelho/emulador com Android 16.

## Novidades 0.15.3
- Botão Voltar do Android durante o voo: fecha o mapa, depois pausa (abre o menu de pausa) e retoma; antes saía do voo para a tela de montagem.

## Novidades 0.15.2
- Em telas baixas (≈340 px) o cartão do mapa mostra menos linhas de Δv para não cobrir a barra de foco; em telas altas aparecem todas as luas.

## Novidades 0.15.1
- O cartão do mapa mostra o Δv de transferência (Hohmann, a partir do periastro) para **todas** as luas, não só a Luna.

## Novidades 0.15.0
- **Eos**, nova lua gelada e distante (raio 60 km, g 0,55 m/s², sem atmosfera, órbita a 100 000 km): missão "Pouso em Eos" (recompensa 220 000), o destino mais distante da campanha. Cálculo (Hohmann a partir de órbita de 300 km): ~810 m/s para sair + ~160 m/s para capturar + ~180 m/s para pousar, mas a viagem leva ~166 h de tempo de jogo (use o aceleramento de tempo). Teste: `tests/eos.js`.

## Novidades 0.14.8
- Visual próprio do gerador nuclear (RTG): aletas de dissipação e núcleo brilhante.

## Novidades 0.14.7
- Peça nova **Gerador nuclear (RTG)** (desbloqueio: missão de órbita): 110 W constantes, também na sombra do planeta, mais 150 Wh de bateria. Teste: `tests/rtg.js`.

## Novidades 0.14.6
- Som de jatos do RCS (chiado agudo) ao empurrar ou girar com os propulsores. (Gerado por Web Audio; só dá para avaliar o timbre num aparelho real.)

## Novidades 0.14.5
- Dicas contextuais de encontro: perto de outra nave com porta (SAS ALVO + RCS) e quando as portas estão prontas (ACOPLAR).

## Novidades 0.14.4
- (REVERTIDO na 0.15.5) App travado em **paisagem** (`sensorLandscape`, vira para os dois lados): o HUD de voo foi desenhado para telas largas e ficava apertado em retrato (360×640), cobrindo o marcador do alvo e os controles.

## Novidades 0.14.3
- **Marcador do alvo** no voo: seta âmbar na borda (com distância) apontando para a nave mais próxima quando ela sai da tela; vira um quadrado quando visível.

## Novidades 0.14.2
- Novo modo de SAS **ALVO** (botão SAS/tecla T, só aparece no ciclo com outra nave a até 5 km): gira a nave para a mesma orientação da nave mais próxima, facilitando o acoplamento. Teste: `tests/sastarget.js`.

## Novidades 0.14.1
- Tela Ajuda explica RCS, acoplamento e a linha ALVO (pt/en).

## Novidades 0.14.0
- **RCS linear**: com a peça RCS a nave ganha um direcional (▲ ◀ ▶ ▼ no voo; teclas I/J/K/L) que empurra no referencial da nave sem ligar o motor principal, gastando combustível (Isp 220 s). Essencial para alinhar e aproximar no acoplamento. Teste: `tests/rcs.js`, `tests/ui/rc.js`.

## Novidades 0.13.4
- Visual próprio para a Porta de acoplamento e para os propulsores RCS (antes pareciam um desacoplador e um tanque).

## Novidades 0.13.3
- Missões de Nix traduzidas para inglês; novo `tests/ui/i18n-scan.js` procura texto em português no modo inglês.

## Novidades 0.13.2
- HUD mostra **ALVO**: nave mais próxima (até 5 km), distância e Δv relativo, para ajudar no encontro orbital.

## Novidades 0.13.1
- Nova missão **Encontro orbital** (acople duas naves; recompensa 40 000).

## Novidades 0.13.0
- **Acoplamento entre naves** (peça *Porta de acoplamento*, desbloqueio: missão de órbita). Duas naves com portas alinhadas (mesma orientação, uma sobre a outra, <2,5 m/s) mostram o botão ACOPLAR e se fundem conservando massa e momento; DESACOPLAR separa de novo. Projetos com duas portas encostadas já saem acoplados. Limitação: só acopla com as duas naves na mesma orientação (sem rotação de 180°). Testes: `tests/dock.js`, `tests/dock2.js`.

## Novidades 0.12.3
- **Propulsores RCS** (desbloqueio: missão de 1 km): giram a nave sem energia elétrica; gastam combustível dos tanques só quando as rodas de reação não bastam (manche cheio). Teste: `tests/rcs.js`.

## Novidades 0.12.2
- **Auto estágios**: botão no editor atribui os estágios automaticamente (`tests/autostage.js`).
- **Telas baixas** (celular na horizontal, ~360 px): painel de ferramentas do editor em 2 colunas (antes Est −/+, Auto e Remover ficavam escondidos) e barra superior compacta.

## Novidades 0.12.1
- HUD com **Δv** restante do estágio atual (`tests/dv.js`); barra de comandos e HUD compactos em telas baixas (celular na horizontal); o slider de gás acompanha a barra.

## Novidades 0.12.0
- **Tutorial** de 5 passos na primeira abertura (reabrível na aba AJUDA) e opção de **Gráficos** (Auto/Alto/Baixo).
- Em automação (webdriver) o tutorial não abre sozinho; use `?tour=1` na URL.

## Novidades 0.11.1
- **Reentrada realista**: aquecimento aerodinâmico ~20x mais forte (`heatK`). Sem escudo térmico a cápsula superaquece ao voltar da órbita; com escudo (agora liberado pela missão "Acima das nuvens") + paraquedas pousa. Teste `tests/reentry.js`.

## Novidades 0.11.0
- **Nix**, nova lua laranja com atmosfera (g 3,2 m/s², 30 km de atmosfera): pouso exige paraquedas. Missões "Órbita de Nix" e "Pouso em Nix". Teste `tests/nix.js`.

## Novidades 0.10.1
- **Robustez**: salvamentos corrompidos/incompletos são saneados (não travam mais o jogo); projetos com peças removidas de mods não quebram o editor.
- Testes de interface reproduzíveis em `tests/ui/` (Playwright).

## Novidades 0.10.0
- **Nós de manobra** no mapa (botão Nó): ajuste Δv prógrado/radial e a posição na órbita; mostra a órbita resultante (tracejada), novo Ap/Pe, tempo até o nó e duração estimada da queima. Validado contra a simulação (`tests/node.js`).
- `Sim.elementsFrom`, `stateAtNu`, `applyNode` na API de simulação.

## Novidades 0.9.2
- **Progressão por desbloqueios** (Modo Carreira): peças avançadas liberadas por missões (ex.: Motor Íon na missão Órbita); lista de desbloqueios na aba MISSÕES.
- Controle de **volume** nas configurações (aba AJUDA) e seção de ajuda sobre carreira/salvamento.

## Novidades 0.9.1
- **Economia de carreira**: fundos, custo por lançamento, recuperação de 70% ao pousar em casa, recompensas por missão e subsídio de emergência. Alternável para Modo Livre na aba AJUDA.
- **Mapa**: Δv para circularizar no apoastro/periastro e Δv da transferência para a Luna.

## Novidades 0.9.0
- **Salvar e retomar voo** (automático a cada 5 s, ao pausar e ao sair do app) com diálogo "Continuar voo" ao abrir.
- **Menu de pausa** (botão Pausa; também ao voltar do segundo plano). Corrige um erro grave: após sair do app o jogo ficava pausado para sempre.
- Foguete Beta: aletas nos boosters (antes elas amarravam os boosters ao núcleo e impediam a separação).
- Novos testes: `tests/luna.js` (transferência, captura e pouso lunar), `tests/save.js` (salvar/restaurar), `tests/run-all.sh`.

## Novidades 0.8.3
- Foguete Beta agora estável (aletas; desacopladores radiais reposicionados).

## Novidades 0.8.2
- Qualidade gráfica adaptativa: reduz a resolução de desenho sozinha em aparelhos lentos (<30 fps).

## Novidades 0.8.1
- **Inglês / Português**: o idioma segue o aparelho; botão "Português / English" na aba AJUDA. (Tradução em tempo de exibição em `i18n.js`; textos novos precisam entrar no dicionário.)
- Dica de decolagem some assim que a nave sai do chão.

## Novidades 0.8.0 (rumo à Play Store)
- **Análise por estágio** no construtor (Δv, TWR, Isp, tempo de queima).
- **Dicas contextuais** no primeiro voo (estagiar, inclinar, circularizar, paraquedas).
- Novas peças: Núcleo robótico (sonda), Motor Fagulha, Tanque médio; novas missões (50 km, 200 km).
- Foguete Alfa agora estável (aletas).
- Ícone adaptativo, build de release assinável (`keystore.properties`), AAB, R8, ciclo de vida do app (pausa/retoma, tela ligada), `STORE.md` e `PRIVACY.md`.

## Novidades 0.7.0
- **Colisão por contorno real**: cada peça tem um casco (motor com bocal, cápsula arredondada, cone, ogiva, adaptador…) usado no apoio, tombamento e impacto.
- **Quebra progressiva no pouso**: pouso duro arranca primeiro as peças mais frágeis (motores, painéis) em vez de destruir tudo; pernas absorvem o impacto.
- **Aerodinâmica**: arrasto por Mach (pico transônico), velocidade do som por altitude, vento de altitude (jet stream), sustentação do corpo e aletas, HUD com MACH e Q (pressão dinâmica).
- **Novas peças**: Ogiva aerodinâmica e Adaptador cônico.
- Rebalanceamento: Motor Hawk 190 kN, Motor Vácuo 70 kN, cardan nos motores; Foguete Alfa redesenhado (3 tanques no 1º estágio + tanque grande no 2º).
- Testes: `tests/hull.js` novo; `ascent`/`legs` atualizados.
- Validado só em simulação/navegador, não em aparelho real.

## Novidades 0.6.1

- **Paraquedas corrigido**: abre sozinho ao cair abaixo da altitude (peças com estágio), infla em ~4 s e é bem mais forte (antes a cápsula ainda chegava a ~8 m/s e explodia). Novo **Paraquedas grande** para naves pesadas. HUD mostra `PQD` (ARMADO/ABERTO) e `AOA` (ângulo de ataque).
- Bug de física corrigido: o amortecimento aerodinâmico da rotação tinha o sinal trocado (amplificava o giro) e fazia a nave disparar a girar quando o paraquedas abria.
- Teste: `node tests/chute.js`.

## Novidades 0.6.0

- **Física de verdade**: centro de massa, centro de pressão e empuxo aparecem no editor (com avisos). Empuxo desalinhado faz a nave girar; peso fora da base faz tombar no solo; torque aerodinâmico (CP × CM) e **aletas** estabilizam; carga lateral alta desintegra a nave; motores com **vetoração** (gimbal). Tudo configurável em *Oficina → Física* (`aeroTorque`, `maxLatG`, `gimbalMul`, `tipOver`).
- **Combustível por estágio**: cada motor só gasta dos tanques conectados a ele, sem atravessar desacopladores.
- **Clima**: longos períodos normais; de vez em quando nublado ou chuva (só perto do solo). As "linhas de chuva" falsas (vento relativo calculado errado) foram removidas.
- **Atmosfera redonda**: vista de longe a atmosfera envolve o planeta e o céu escurece com a altitude (antes era uma faixa reta).
- Partículas de fumaça agora giram junto com o ar do planeta (não ficam para trás).
- Botões de girar corrigidos (estavam invertidos); zoom do mapa com limites, controle deslizante e passo suave.
- Testes: `node tests/physics.js`, `node tests/fuel.js`.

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
