/* Orbitforge — tradução em tempo de exibição (pt-BR → en). Interceta innerHTML/textContent/canvas/prompt. */
(function () {
  'use strict';
  const KEY = 'orbitforge.lang';
  let lang = null; try { lang = localStorage.getItem(KEY); } catch (e) { }
  if (!lang) lang = /^pt/i.test(navigator.language || 'pt') ? 'pt' : 'en';
  const api = { lang, set(l) { try { localStorage.setItem(KEY, l); } catch (e) { } location.reload(); } };
  window.OFI18n = api;
  if (lang === 'pt') return;
  document.documentElement.lang = 'en';

  // frases completas (comparação exata, espaços normalizados)
  const EXACT = {
    'Comunicações:': 'Communications:', 'Já há um voo em andamento': 'A flight is already in progress', 'Novo voo': 'New flight', 'Lançar no mesmo mundo': 'Launch in the same world', 'Lançar esta nave': 'Launch this craft', 'no mesmo mundo': 'in the same world', 'mantém estações, satélites e relés que já estão em órbita (o tempo continua). Um': 'keeps the stations, satellites and relays already in orbit (time keeps running). A', 'novo voo': 'new flight', 'descarta o voo atual.': 'discards the current flight.', 'Limite de naves no mundo atingido (use Limpar detritos)': 'Vessel limit reached (use Clear debris)', 'Sinal perdido: sem enlace com a Terra. Coloque um relé (satélite com antena e energia) no caminho.': 'Signal lost: no link to Terra. Place a relay (a satellite with an antenna and power) in the way.', 'Sinal restabelecido.': 'Signal restored.', 'Antena de rádio': 'Radio antenna', 'Antena parabólica': 'Dish antenna', 'Rádio de médio alcance (2 500 km). Liga a nave a estações, relés e à Terra. Gasta 6 W.': 'Medium-range radio (2,500 km). Links the craft to stations, relays and Terra. Uses 6 W.', 'Prato de longo alcance (30 000 km): serve de estação-tronco ou relé entre a Terra e a Luna. Gasta 30 W; precisa de bateria ou painel solar.': 'Long-range dish (30,000 km): works as a trunk station or relay between Terra and Luna. Uses 30 W; needs a battery or solar panel.',
    'SINAL': 'SIGNAL', 'SEM SINAL': 'NO SIGNAL', 'NENHUM': 'NONE', 'direto': 'direct', 'Sinal': 'Signal', 'Dados': 'Data', 'indisponíveis': 'unavailable', 'Controle': 'Control',
    'Viga estrutural': 'Structural beam', 'Coluna estrutural': 'Structural column', 'Estrutura leve e barata para ligar peças afastadas e montar plataformas, rovers e suportes.': 'Light, cheap structure to link distant parts and build platforms, rovers and supports.', 'Coluna leve de treliça para espaçar andares da nave.': 'Light truss column to space out the levels of the craft.',
    'Aviso': 'Warning',  'Limpar detritos': 'Clear debris', 'Nenhum detrito para limpar': 'No debris to clear', 'Lançar mesmo assim': 'Launch anyway',

    'Tanque colossal': 'Colossal tank', 'Adaptador colossal': 'Colossal adapter', 'Motor Colosso': 'Colossus engine', 'Diâmetro de 6: para lançadores pesados. Reduza para 4 com o Adaptador colossal.': 'Diameter 6: for heavy launchers. Step down to 4 with the Colossal adapter.', 'Reduz de 6 para 4 de largura.': 'Steps down from width 6 to 4.', 'Motor de 6 de largura para o primeiro estágio de um lançador pesado.': 'Width-6 engine for the first stage of a heavy launcher.',
    'Igual ao foguete': 'Same as rocket', 'Selecione uma peça no construtor para pintá-la separadamente.': 'Select a part in the builder to paint it separately.',
    'Árvore de progresso': 'Progress tree', 'Subida': 'Ascent', 'Estágios': 'Staging', 'Lua': 'Moon', 'Mundos': 'Worlds',
    'Contratos': 'Contracts', 'Trocar': 'Swap', 'Modo livre: sem recompensa': 'Free mode: no reward', 'Cumpra no voo; um novo contrato aparece ao concluir. Concluídos: ': 'Complete them in flight; a new contract appears when done. Completed: ',
    'Telemetria': 'Telemetry', 'Sem dados de telemetria ainda': 'No telemetry data yet', 'Altitude': 'Altitude', 'Velocidade': 'Speed', 'Aceleração do motor': 'Engine acceleration', 'Fechar': 'Close',
    'Toque em ESTÁGIO para acender o motor e decolar.': 'Tap STAGE to ignite the engine and lift off.', 'Acima de 1 km, gire devagar para o horizonte com estes dois botões.': 'Above 1 km, slowly tilt toward the horizon with these two buttons.', 'Arraste a barra GÁS para baixo para reduzir a potência.': 'Drag the THR bar down to reduce power.', 'Abra o MAPA para ver a sua órbita.': 'Open the MAP to see your orbit.', 'Muito bem! Toque em MAPA de novo para voltar. As MISSÕES dão as próximas metas.': 'Well done! Tap MAP again to go back. MISSIONS give you the next goals.', 'Pular treino': 'Skip training', 'Treino concluído': 'Training complete',
    'Mão: Esquerda': 'Hand: Left', 'Mão: Direita': 'Hand: Right', 'Controles: Normais': 'Controls: Normal', 'Controles: Grandes': 'Controls: Large', 'Controles: Pequenos': 'Controls: Small', 'Opacidade: Total': 'Opacity: Full', 'Opacidade: Média': 'Opacity: Medium', 'Opacidade: Baixa': 'Opacity: Low', 'Texto: Grande': 'Text: Large', 'Texto: Normal': 'Text: Normal', 'Cores: Daltonismo': 'Colors: Colorblind', 'Cores: Padrão': 'Colors: Default',
    'Exportar progresso': 'Export progress', 'Importar progresso': 'Import progress', 'Não é um progresso do Orbitforge': 'Not an Orbitforge save', 'Sem espaço para salvar': 'Not enough space to save',
    'Pintura': 'Livery', 'Casco': 'Hull', 'Destaque': 'Accent', 'Padrão': 'Pattern', 'Emblema': 'Emblem', 'Texto': 'Text', 'Automática': 'Automatic', 'Pronto': 'Done',
    'Faixa': 'Stripe', 'Setas': 'Chevrons', 'Xadrez': 'Checker', 'Pontos': 'Dots', 'Nenhum': 'None', 'Estrela': 'Star', 'Raio': 'Bolt', 'Anel': 'Ring', 'Bandeira': 'Flag',
    'Cada foguete tem a sua pintura. Letreiro e emblema aparecem uma só vez, no tanque principal.': 'Every rocket has its own livery. Lettering and emblem appear only once, on the main tank.',
    'Pausa': 'Pause', 'Pausado': 'Paused', 'O voo foi salvo. Toque fora desta caixa para continuar.': 'The flight was saved. Tap outside this box to resume.', 'Continuar': 'Resume', 'Sair (voo salvo)': 'Exit (flight saved)', 'Abandonar voo': 'Abandon flight',
    'Voo salvo': 'Saved flight', 'Continuar voo': 'Resume flight', 'Descartar': 'Discard', 'Você tem um voo em andamento. Quer continuar?': 'You have a flight in progress. Resume it?', 'Voo salvo corrompido': 'Saved flight is corrupted',
    'Você tem um voo em andamento (salvo em': 'You have a flight in progress (saved on',
    'Modo: Carreira': 'Mode: Career', 'Modo: Livre': 'Mode: Sandbox', 'Modo Carreira: custos e recompensas': 'Career mode: costs and rewards', 'Modo Livre: sem custos': 'Sandbox mode: no costs',
    'Fundos insuficientes: custo': 'Insufficient funds: cost', ', você tem': ', you have',
    'Carreira e salvamento': 'Career & saving', 'Fundos:': 'Funds:', 'cada lançamento custa o valor das peças; ao pousar inteiro no planeta de origem você recupera 70% do valor. Missões pagam recompensas. Troque para o': 'each launch costs the value of its parts; landing intact on the home planet recovers 70% of it. Missions pay rewards. Switch to',
    'Modo Livre': 'Sandbox Mode', '(sem custos) no botão no topo desta aba.': '(no costs) with the button at the top of this tab.', 'Salvamento:': 'Saving:',
    'o voo é salvo automaticamente (a cada 5 s, ao pausar e ao sair do app). Ao abrir o jogo, escolha': 'the flight is saved automatically (every 5 s, on pause and when leaving the app). When you open the game, choose', 'Continuar voo': 'Resume flight',
    'mostra o Δv para circularizar e para a transferência à Luna (queime prógrado no periastro).': 'shows the Δv to circularize and for the transfer to Luna (burn prograde at periapsis).',
    'Volume': 'Volume', 'mostra o Δv para circularizar e para a transferência à Luna (queime prógrado no periastro). O botão': 'shows the Δv to circularize and for the transfer to Luna (burn prograde at periapsis). The', 'cria um nó de manobra: ajuste o Δv e veja a órbita resultante tracejada.': 'button creates a maneuver node: adjust the Δv and see the resulting dashed orbit.', 'Mapa:': 'Map:',
    'Nó': 'Node', 'Nó de manobra': 'Maneuver node', 'Prógrado': 'Prograde', 'Radial': 'Radial', 'Posição': 'Position', 'Zerar': 'Reset', 'Remover nó': 'Remove node', 'Selecione a nave no mapa': 'Select the craft on the map',
    'Gráficos: Baixo': 'Graphics: Low', 'Gráficos: Alto': 'Graphics: High', 'Gráficos: Auto': 'Graphics: Auto', 'Tutorial': 'Tutorial', 'Pular': 'Skip', 'Próximo': 'Next', 'Começar!': 'Start!',
    '1 · Monte': '1 · Build', '2 · Estágios': '2 · Stages', '3 · Decole': '3 · Launch', '4 · Órbita': '4 · Orbit', '5 · Volte': '5 · Return',
    'Na aba MONTAR escolha peças na barra de baixo e toque na grade. Motor embaixo, tanques acima, cápsula no topo. O círculo branco (CM) deve ficar acima do triângulo âmbar (empuxo) e abaixo do losango azul (CP) para o foguete voar reto.': 'In the BUILD tab pick parts from the bottom bar and tap the grid. Engine at the bottom, tanks above, capsule on top. The white circle (CM) should sit above the amber triangle (thrust) and below the blue diamond (CP) so the rocket flies straight.',
    'Selecione uma peça e use Est −/+ para decidir quando ela ativa. Motores acendem, desacopladores soltam o que está acima, paraquedas armam. Use ANÁLISE para ver o Δv de cada estágio: você precisa de ≈ 4150 m/s no melhor caso; mire em 4500 para a órbita.': 'Select a part and use Stg −/+ to decide when it activates. Engines ignite, decouplers release what is above, parachutes arm. Use ANALYSIS to see each stage’s Δv: you need ≈ 4150 m/s at best; aim for 4500 to reach orbit.',
    'Em VOAR, toque no botão ESTÁGIO para acender o motor. Depois de 1 km incline devagar para o horizonte com as setas de giro e deixe o SAS segurar o ângulo. Corte o motor quando o apoastro chegar a ~100 km.': 'In FLY, tap the STAGE button to ignite the engine. After 1 km tilt slowly toward the horizon with the rotation arrows and let SAS hold the angle. Cut the engine when apoapsis reaches ~100 km.',
    'No apoastro aponte para o horizonte e queime até o periastro passar de 80 km. Use o MAPA e o botão Nó para planejar manobras; o Δv para a Luna aparece no cartão da órbita.': 'At apoapsis point at the horizon and burn until periapsis passes 80 km. Use the MAP and the Node button to plan maneuvers; the Δv to Luna shows on the orbit card.',
    'Para voltar, freie até o periastro entrar na atmosfera. Use escudo térmico e paraquedas. Missões pagam fundos e liberam peças novas.': 'To return, brake until periapsis dips into the atmosphere. Use a heat shield and parachutes. Missions pay funds and unlock new parts.',
    'Auto est.': 'Auto stg.', 'Visão interior': 'Interior view', 'Estágios atribuídos automaticamente': 'Stages assigned automatically',
    'Minhas alterações': 'My changes', 'Sem espaço para salvar': 'Out of storage space',
    'MONTAR': 'BUILD', 'VOAR': 'FLY', 'MISSÕES': 'MISSIONS', 'OFICINA': 'WORKSHOP', 'AJUDA': 'HELP',
    'Novo': 'New', 'Duplicar': 'Duplicate', 'Análise': 'Analysis', 'Nome': 'Rename', 'Excluir': 'Delete', 'Copiar': 'Copy', 'Colar': 'Paste',
    'Girar ⟳': 'Rotate ⟳', 'Espelho': 'Mirror', 'Zoom +': 'Zoom +', 'Zoom −': 'Zoom −', 'Desfazer': 'Undo', 'Refazer': 'Redo',
    'Est −': 'Stg −', 'Est +': 'Stg +', 'Remover': 'Remove', 'Lançar': 'Launch', 'LANÇAR': 'LAUNCH',
    'Sem encaixe aqui — aproxime de uma peça': 'No snap here — move closer to a part', 'Sem encaixe aqui': 'No snap here',
    'Sem espaço para girar aqui': 'No room to rotate here', 'Selecione uma peça ou escolha uma na paleta para girar': 'Select a part or pick one from the palette to rotate',
    'Sem encaixe — chegue mais perto de uma peça': 'No snap — get closer to a part',
    '°) — toque ou arraste para ver o encaixe; solte para colocar': '°) — tap or drag to preview the snap; release to place',
    'Bateria fraca: desligue o SAS (OFF) ou use painel solar/RTG, senão a nave perde o controle.': 'Low battery: turn SAS OFF or use solar/RTG power, or the ship loses attitude control.', 'Vai tombar (peso fora da base)': 'Will tip over (weight outside the base)', 'TWR abaixo de 1: não sai do chão': 'TWR below 1: will not lift off', 'TWR baixo: decolagem muito lenta': 'Low TWR: very slow liftoff', 'Δv suficiente para órbita baixa': 'Enough Δv for low orbit', 'Motor sem combustível: ligue um tanque a ele': 'Engine has no fuel: connect a tank to it', 'Nenhum motor está em um estágio: use Est + ou Auto est.': 'No engine is assigned to a stage: use Stg + or Auto stg.', 'Empuxo': 'Thrust',
    'Instável: CP à frente do CM': 'Unstable: CP ahead of CM', 'Pronto para lançar': 'Ready to launch',
    'Scripts de mods ativos:': 'Active mod scripts:', 'Nenhum voo ativo.': 'No active flight.', 'GÁS': 'THR',
    'Mapa': 'Map', 'Tempo −': 'Time −', 'Tempo +': 'Time +', 'Nave': 'Craft', 'Trajetória': 'Path', 'Som': 'Sound',
    'ESTÁGIO': 'STAGE', 'Máx': 'Max', 'MÁX': 'MAX', 'Corta': 'Cut', 'CORTA': 'CUT',
    'MANTER': 'HOLD', 'PRÓGRADO': 'PROGRADE', 'RETRÓGRADO': 'RETROGRADE', 'RADIAL +': 'RADIAL +', 'RADIAL −': 'RADIAL −', 'DESLIGADO': 'OFF',
    'Toque em ESTÁGIO (botão redondo) para acender o motor e decolar.': 'Tap STAGE (the round button) to ignite the engine and lift off.',
    'Acima de 1 km, incline devagar com os botões de giro (↺ ↻) rumo ao horizonte. SAS “MANTER” segura o ângulo.': 'Above 1 km, slowly tilt toward the horizon with the rotation buttons (↺ ↻). SAS “HOLD” keeps the angle.',
    'Quando o APOASTRO passar de ~100 km, corte o motor (CORTA) e deixe a nave subir.': 'When APOAPSIS passes ~100 km, cut the engine (CUT) and let the craft coast up.',
    'Perto do apoastro, aponte para o horizonte (SAS “PROGRADE”) e acenda o motor até o PERIASTRO passar de 80 km.': 'Near apoapsis, point at the horizon (SAS “PROGRADE”) and burn until PERIAPSIS passes 80 km.',
    'Órbita estável! Abra MISSÕES para coletar recompensas, ou use MAPA para planejar a viagem à Lua.': 'Stable orbit! Open MISSIONS to track goals, or use MAP to plan a trip to the Moon.',
    'Descendo rápido: o paraquedas abre sozinho abaixo da altitude dele. Reduza a velocidade para pousar a menos de 8 m/s.': 'Falling fast: the parachute opens by itself below its deploy altitude. Slow down to land under 8 m/s.',
    'Warp alto só no espaço, sem empuxo': 'High warp only in space, with no thrust', 'Nave destruída': 'Craft destroyed',
    'Repetir voo': 'Retry flight', 'Voltar à montagem': 'Back to build', 'Minha nave': 'My craft', 'Enquadrar': 'Frame',
    'POUSADO': 'LANDED', 'ÓRBITA': 'ORBIT', 'SUBORBITAL': 'SUBORBITAL', 'ÓRBITA BAIXA': 'LOW ORBIT', 'REENTRADA': 'REENTRY', 'ÓRBITA INSTÁVEL': 'UNSTABLE ORBIT', 'FUGA': 'ESCAPE', 'ABERTO': 'OPEN', 'ARMADO': 'ARMED', 'OFF': 'OFF',
    'ALTITUDE': 'ALTITUDE', 'VEL. SUP.': 'SURF. SPD', 'VEL. VERT.': 'VERT. SPD', 'APOASTRO': 'APOAPSIS', 'PERIASTRO': 'PERIAPSIS', 'ESTADO': 'STATUS',
    'COMB.': 'FUEL', 'BAT.': 'BAT.', 'ACEL.': 'THR.', 'ENERG.': 'POWER', 'EST.': 'STG.', 'TEMP.': 'TEMP.', 'PQD': 'CHUTE', 'TEMPO': 'TIME',
    'Nada neste estágio': 'Nothing in this stage',
    'Decolagem': 'Liftoff', 'Alcance 1 km de altitude.': 'Reach 1 km altitude.', 'Quase lá': 'Almost there', 'Alcance 50 km de altitude.': 'Reach 50 km altitude.',
    'Acima das nuvens': 'Above the clouds', 'Alcance 10 km de altitude.': 'Reach 10 km altitude.', 'Três estágios': 'Three stages', 'Acione 3 estágios em um mesmo voo.': 'Trigger 3 stages in a single flight.',
    'Espaço': 'Space', 'Ultrapasse o limite da atmosfera.': 'Pass the edge of the atmosphere.', 'Órbita': 'Orbit', 'Entre em órbita estável do planeta de origem.': 'Enter a stable orbit around your home planet.',
    'Volte do espaço e pouse inteiro no planeta de origem (use escudo térmico e paraquedas).': 'Come back from space and land intact on your home planet (use a heat shield and parachutes).',
    'Retorno seguro': 'Safe return', 'Volte do espaço e pouse inteiro no planeta de origem.': 'Come back from space and land intact on your home planet.',
    'Altitude extrema': 'Extreme altitude', 'Alcance 200 km de altitude.': 'Reach 200 km altitude.',
    'Rumo à Luna': 'Bound for Luna', 'Entre na esfera de influência da Luna.': "Enter Luna's sphere of influence.", 'Órbita lunar': 'Lunar orbit', 'Entre em órbita estável da Luna.': 'Enter a stable orbit around Luna.',
    'Pouso lunar': 'Lunar landing', 'Pouse na Luna.': 'Land on Luna.', 'Pouso em Mira': 'Mira landing', 'Pouse na pequena lua Mira.': 'Land on the tiny moon Mira.',
    'Missão concluída:': 'Mission complete:', 'Missões ·': 'Missions ·', 'Reiniciar progresso': 'Reset progress',
    'As missões são concluídas durante o voo e ficam salvas no aparelho.': 'Missions are completed during flight and saved on the device.',
    'Peças': 'Parts', 'Corpos': 'Bodies', 'Física': 'Physics', 'Mods': 'Mods', 'Scripts': 'Scripts', '+ Campo': '+ Field', 'Restaurar padrão': 'Restore default', 'Voltar': 'Back',
    '+ Novo (copia o último)': '+ New (copies the last)', 'Física e regras': 'Physics & rules', 'Mods instalados': 'Installed mods', 'Importar mod (colar JSON)': 'Import mod (paste JSON)',
    'Script do jogo (JS)': 'Game script (JS)', 'Salvar script': 'Save script', 'JSON inválido neste campo': 'Invalid JSON in this field',
    'Orbitforge': 'Orbitforge', 'Física que importa': 'Physics that matters', 'Como jogar': 'How to play', 'Personalização': 'Customization', 'Oficina': 'Workshop', 'Missões': 'Missions',
    'Copiado': 'Copied', 'Copie manualmente:': 'Copy manually:', 'Importar': 'Import', 'Cancelar': 'Cancel', 'Novo projeto': 'New project',
    'Sem motores com combustível acoplado.': 'No engines with attached fuel.', 'Análise por estágio': 'Stage analysis', 'Massa': 'Mass', 'Comb.': 'Fuel', 'TWR': 'TWR', 'Isp vác.': 'Vac. Isp', 'Queima': 'Burn', 'Est.': 'Stg.',
    'Δv total:': 'Total Δv:', 'Estimativa: motores do mesmo estágio queimam juntos até acabar o combustível.': 'Estimate: engines in the same stage burn together until the fuel runs out.',
    'Fechar': 'Close', '(cópia)': '(copy)', 'Nome do projeto': 'Project name', 'Excluir este projeto?': 'Delete this project?', 'Mantenha ao menos um projeto': 'Keep at least one project',
    'Colar projeto': 'Paste project', 'Não é um projeto': 'Not a project', 'Importado': 'Imported', 'Selecione uma peça': 'Select a part', 'Apagar o progresso das missões?': 'Erase mission progress?',
    'Nada para desfazer': 'Nothing to undo', 'Nada para refazer': 'Nothing to redo', 'Só há uma nave': 'Only one craft',
    'Nome do campo (ex.: cdMul, genW, torque, atmo.height)': 'Field name (e.g. cdMul, genW, torque, atmo.height)', 'Valor (JSON: número, "texto", true…)': 'Value (JSON: number, "text", true…)',
    'JSON inválido': 'Invalid JSON', 'Item criado por você: excluir?': 'Item created by you: delete?', 'Excluir este mod?': 'Delete this mod?', 'Importar mod': 'Import mod',
    'JSON deve ser um objeto': 'JSON must be an object', 'Mod importado': 'Mod imported', 'Script salvo (vale no próximo voo)': 'Script saved (applies next flight)',
    'Projeto vazio': 'Empty project', 'Limpo': 'Clear', 'Nublado': 'Cloudy', 'Chuva': 'Rain', 'Você': 'You', 'Saída da esfera': 'SOI exit', 'SUA NAVE': 'YOUR CRAFT', 'Apoastro': 'Apoapsis', 'Periastro': 'Periapsis', 'Período': 'Period',
    'Até Pe': 'To Pe', 'Até Ap': 'To Ap', 'escape / aberta': 'escape / open', 'Dica': 'Tip', 'toque em “Nave”': 'tap “Craft”',
    // peças
    'Cápsula': 'Capsule', 'Controle, bateria e rodas de reação.': 'Control, battery and reaction wheels.', 'Tanque pequeno': 'Small tank', 'Tanque grande': 'Large tank', 'Tanque largo': 'Wide tank', 'Tanque gigante': 'Giant tank', 'Tanque médio': 'Medium tank',
    'Motor Hawk': 'Hawk Engine', 'Motor líquido de uso geral.': 'General-purpose liquid engine.', 'Motor Vácuo': 'Vacuum Engine', 'Eficiente no vácuo, fraco na atmosfera.': 'Efficient in vacuum, weak in the atmosphere.',
    'Booster sólido': 'Solid booster', 'Empuxo fixo; queima até acabar.': 'Fixed thrust; burns until empty.', 'Desacoplador': 'Decoupler', 'Desacoplador radial': 'Radial decoupler',
    'Solta o que estiver do lado de fora (boosters laterais).': 'Releases whatever is on the outside (side boosters).',
    'Paraquedas grande': 'Large parachute', 'Para naves pesadas (vários toneladas).': 'For heavy craft (several tonnes).', 'Paraquedas pequeno': 'Small parachute', 'Cabe em cima da cápsula ou no lado (gire a peça).': 'Fits on top of the capsule or on the side (rotate the part).',
    'Paraquedas': 'Parachute', 'Aleta': 'Fin', 'Estabiliza o voo na atmosfera: coloque na base (atrás do centro de massa).': 'Stabilizes flight in the atmosphere: place at the base (behind the center of mass).',
    'Cone': 'Cone', 'Painel solar': 'Solar panel', 'Painel grande': 'Large panel', 'Bateria': 'Battery', 'Motor Titã': 'Titan Engine', 'Motor pesado para o primeiro estágio.': 'Heavy engine for the first stage.',
    'Motor Íon': 'Ion Engine', 'Empuxo mínimo, eficiência enorme. Só no vácuo.': 'Tiny thrust, huge efficiency. Vacuum only.', 'Ogiva': 'Nose cone', 'Ogiva aerodinâmica': 'Aero nose cone',
    'Cone suave de baixo arrasto para foguetes largos.': 'Smooth low-drag cone for wide rockets.', 'Adaptador cônico': 'Tapered adapter', 'Reduz de 4 para 2 de largura entre tanques.': 'Narrows from width 4 to 2 between tanks.',
    'Porta de acoplamento': 'Docking port', 'Acopla duas naves em órbita (as duas precisam ter uma porta, alinhadas e devagar). Também desacopla.': 'Joins two ships in orbit (both need a port, aligned and slow). Also undocks.', 'ACOPLAR': 'DOCK', 'DESACOPLAR': 'UNDOCK', 'Acoplamento concluído': 'Docking complete', 'Desacoplado': 'Undocked', 'Nenhuma porta alinhada por perto': 'No aligned port nearby', 'Peças se sobrepõem: naves não encaixam': 'Parts overlap: ships do not fit',
    'Encontro orbital': 'Orbital rendezvous', 'Acople duas naves em órbita (use a Porta de acoplamento).': 'Dock two ships in orbit (use the Docking port).',
    'Órbita de Nix': 'Orbit of Nix', 'Entre em órbita estável de Nix, a lua alaranjada.': 'Enter a stable orbit of Nix, the orange moon.', 'Pouso em Nix': 'Land on Nix', 'Pouse em Nix (tem atmosfera: use paraquedas).': 'Land on Nix (it has an atmosphere: use parachutes).',
    'Encontro e acoplamento:': 'Rendezvous and docking:', 'peças': 'parts', 'dão giro sem energia e um direcional ▲◀▶▼ (teclas I/J/K/L) para empurrar a nave sem ligar o motor. Com a': 'give turning without power and a ▲◀▶▼ pad (keys I/J/K/L) to push the ship without the main engine. With the', 'Porta de acoplamento': 'Docking port', 'em duas naves alinhadas (mesma direção, uma sobre a outra, menos de 2,5 m/s) aparece': 'on two aligned ships (same heading, one above the other, under 2.5 m/s) the button shows:', 'separa de novo. A linha': 'separates them again. The', 'do painel mostra distância e Δv relativo da nave mais próxima.': 'line in the panel shows distance and relative Δv of the nearest ship.',
    'Portas alinhadas e devagar: toque em ACOPLAR para unir as naves.': 'Ports aligned and slow: tap DOCK to join the ships.', 'Outra nave com porta por perto: use SAS “ALVO” para alinhar e o direcional RCS (▲◀▶▼) para aproximar devagar.': 'Another ship with a port is nearby: use SAS “TARGET” to align and the RCS pad (▲◀▶▼) to close in slowly.',
    'Gerador nuclear (RTG)': 'Nuclear generator (RTG)', 'Gera 110 W o tempo todo, mesmo na sombra do planeta. Ideal para sondas e missões longas.': 'Produces 110 W at all times, even in the planet’s shadow. Ideal for probes and long missions.',
    'Pouso em Eos': 'Land on Eos', 'Pouse em Eos, a lua gelada e distante.': 'Land on Eos, the distant icy moon.',
    'Janela → Luna': 'Window → Luna', 'Janela → Mira': 'Window → Mira', 'Janela → Nix': 'Window → Nix', 'Janela → Eos': 'Window → Eos',
    'Δv → Mira (no Pe)': 'Δv → Mira (at Pe)', 'Δv → Nix (no Pe)': 'Δv → Nix (at Pe)', 'Δv → Eos (no Pe)': 'Δv → Eos (at Pe)',
    'ALVO': 'TARGET',
    'Propulsores RCS': 'RCS thrusters', 'Giro extra sem energia elétrica e empuxo linear (botões RCS no voo) para aproximar e alinhar naves. Gasta combustível dos tanques.': 'Extra turning without electric power and linear thrust (RCS buttons in flight) to approach and align ships. Burns tank fuel.',
    'Núcleo robótico': 'Robotic core', 'Controle leve sem tripulação: giroscópio e bateria pequenos.': 'Light uncrewed control: small gyro and battery.', 'Motor Fagulha': 'Spark Engine', 'Motor compacto e ágil para sondas e pouso.': 'Compact, agile engine for probes and landing.',
    'Perna de pouso': 'Landing leg', 'Absorve impacto: +4 m/s de tolerância por perna.': 'Absorbs impact: +4 m/s tolerance per leg.', 'Escudo térmico': 'Heat shield',
    'Foguete Alfa (2 estágios)': 'Rocket Alpha (2 stages)', 'Foguete Beta (boosters + paraquedas)': 'Rocket Beta (boosters + parachutes)',
    // ajuda
    'Simulador de foguetes 2D inspirado em jogos de órbita, com': '2D rocket simulator inspired by orbital games, with', 'tudo editável': 'everything editable', ': peças, planetas, física, regras e até scripts.': ': parts, planets, physics, rules and even scripts.',
    'Peso e equilíbrio:': 'Weight and balance:', 'o círculo branco no editor é o': 'the white circle in the editor is the', 'centro de massa (CM)': 'center of mass (CM)',
    ', o losango azul é o': ', the blue diamond is the', 'centro de pressão (CP)': 'center of pressure (CP)', 'e o triângulo âmbar é o': 'and the amber triangle is the',
    '. Se o empuxo passa longe do CM a nave gira; se o CM fica fora da base de apoio ela': '. If thrust passes far from the CM the craft spins; if the CM sits outside the support base it',
    'na plataforma (use pernas e equilibre os tanques).': 'on the pad (use legs and balance the tanks).', 'Aerodinâmica:': 'Aerodynamics:',
    'com o CP à frente do CM a nave é instável na atmosfera e tende a girar de lado.': 'with the CP ahead of the CM the craft is unstable in the atmosphere and tends to tumble sideways.',
    'Aletas': 'Fins', 'na base puxam o CP para trás e estabilizam. Ângulo de ataque grande em alta velocidade gera carga lateral enorme: acima de ~14 g a nave se desintegra.': 'at the base pull the CP backward and stabilize. A large angle of attack at high speed creates huge side loads: above ~14 g the craft disintegrates.',
    'Combustível por estágio:': 'Per-stage fuel:', 'cada motor só gasta dos tanques ligados a ele, e o desacoplador corta a ligação. O primeiro estágio não esvazia os tanques do segundo.': 'each engine only drains the tanks connected to it, and the decoupler cuts the link. The first stage does not drain the second stage tanks.',
    'Vetoração:': 'Gimbal:', 'motores como o Hawk movem o bocal e ajudam a controlar a nave enquanto queimam.': 'engines like the Hawk swivel the nozzle and help steer the craft while burning.',
    'escolha uma peça na barra de baixo e toque na grade (a célula tocada é o centro da base). Peças precisam se tocar.': 'pick a part in the bottom bar and tap the grid (the tapped cell is the center of the base). Parts must touch.',
    'Arraste': 'Drag', 'uma peça da paleta: uma sombra verde mostra onde ela vai encaixar; solte para colocar.': 'a part from the palette: a green ghost shows where it will snap; release to place.',
    'Arraste uma peça já colocada': 'Drag a placed part', 'para movê-la.': 'to move it.',
    'gira a peça selecionada (ou a da paleta) 90° — motores girados empurram para o lado. Dois dedos: mover e dar zoom. "Espelho" cria o par simétrico.': 'rotates the selected part (or the palette one) 90° — rotated engines push sideways. Two fingers: pan and zoom. "Mirror" creates the symmetric twin.',
    'Booster sólido:': 'Solid booster:', 'prenda-o ao lado com o': 'attach it to the side with the', 'Desacoplador radial': 'Radial decoupler', '(estágio maior que o do booster) e acione o estágio para soltá-lo.': '(a higher stage number than the booster) and trigger that stage to release it.',
    'coloque em cima da cápsula (ou use o pequeno e gire para o lado). Selecione uma peça e use': 'put it on top of the capsule (or use the small one and rotate it sideways). Select a part and use',
    'Est −/＋': 'Stg −/＋', 'para definir em que estágio ela ativa (motores acendem, desacopladores soltam, paraquedas armam). Estágio “—” = nunca.': 'to set the stage it activates in (engines ignite, decouplers release, parachutes arm). Stage “—” = never.',
    'arraste a barra GÁS, use as setas circulares para girar,': 'drag the THR bar, use the circular arrows to rotate,', 'para o próximo estágio.': 'for the next stage.',
    'alterna manter/prógrado/retrógrado/radial/alvo/manobra (ALVO e MANOBRA só aparecem quando há outra nave por perto / um nó criado). Mapa abre o mapa (órbita, Ap, Pe). Tempo + acelera o tempo (acima de x5 só no espaço, sem motor); em ⋯ há <b>Ir ao Apoastro / Ir ao Periastro</b>, que aceleram sozinhos e param perto do ponto. 🛰 troca de nave (estágios soltos). Teclado: A/D girar, W/S gás, Shift/Ctrl máx/corta, Espaço estágio, M mapa, T SAS, ,/. warp.': 'cycles hold/prograde/retrograde/radial/target/node (TARGET and NODE only appear when another craft is nearby / a node exists). Map opens the map (orbit, Ap, Pe). Time + speeds up time (above x5 only in space, engine off); under ⋯ there is <b>Warp to Apoapsis / Periapsis</b>, which speeds up by itself and stops near the point. 🛰 switches craft (dropped stages). Keyboard: A/D rotate, W/S throttle, Shift/Ctrl max/cut, Space stage, M map, T SAS, ,/. warp.',
    'na montagem;': 'in the builder;', 'mostra a órbita prevista (sem arrasto) e o ponto de impacto;': 'shows the predicted orbit (no drag) and impact point;', 'liga/desliga o áudio;': 'toggles audio;',
    'acompanha seus objetivos. Pernas de pouso aumentam em 4 m/s a velocidade de pouso suportada, cada.': 'tracks your goals. Each landing leg adds 4 m/s to the survivable landing speed.',
    'Para a órbita: suba, incline para o leste, corte o motor ao chegar a ~100 km de apoastro, espere o apoastro e queime prógrado até o periastro passar de': 'To reach orbit: climb, tilt east, cut the engine at ~100 km apoapsis, wait for apoapsis and burn prograde until periapsis passes',
    'cada peça tem dezenas de campos (massa, empuxo, ISP, formato, cor, bateria, painéis, paraquedas…), cada planeta tem raio, gravidade, atmosfera, rotação, órbita e cores, e a': 'each part has dozens of fields (mass, thrust, ISP, shape, color, battery, panels, parachutes…), each planet has radius, gravity, atmosphere, rotation, orbit and colors, and the',
    'tem multiplicadores para quase tudo. Crie peças e corpos novos (copiando outros), importe/exporte mods em JSON e escreva scripts que rodam durante o voo.': 'has multipliers for almost everything. Create new parts and bodies (by copying others), import/export mods as JSON and write scripts that run during flight.',
    'Formato do mod e dos campos: veja': 'Mod and field format: see', 'do projeto. Tudo é salvo no aparelho.': 'in the project. Everything is saved on the device.',
    'As alterações são salvas na hora e valem no próximo voo. Qualquer campo numérico pode ser alterado; use "+ Campo" para criar campos novos (ex.:': 'Changes are saved instantly and apply on the next flight. Any numeric field can be edited; use "+ Field" to create new ones (e.g.:',
    'Um mod é um JSON:': 'A mod is a JSON:', 'Roda a cada quadro com a nave ativa:': 'Runs every frame with the active craft:', 'peças ·': 'parts ·',
    'Importar mod (colar JSON)': 'Import mod (paste JSON)'
  };
  // fragmentos (substituição dentro de frases dinâmicas), ordem por tamanho
  const FRAG = { 'a telemetria (apoastro, periastro, combustível, Δv e energia) só aparece enquanto a nave tem sinal até o centro de controle na Terra. Toda nave com energia tem um rádio básico (~1 500 km); a Antena de rádio (2 500 km) e a Antena parabólica (30 000 km) ampliam o alcance e gastam bateria (6 W e 30 W). Naves com antena ligada servem de relé: monte uma estação em órbita (módulos acoplados pela porta), deixe um satélite perto da Luna e a sonda lunar fala com a Terra pela cadeia. Sem energia, ou com a Terra ou a Luna no meio do caminho, o elo cai e a tela mostra SEM SINAL (altitude e velocidade continuam, como instrumentos locais). O mapa desenha os elos; a regra pode ser desligada na Oficina (commsMode).': 'telemetry (apoapsis, periapsis, fuel, Δv and power) only shows while the craft has a signal to mission control on Terra. Every powered craft has a basic radio (~1,500 km); the Radio antenna (2,500 km) and the Dish antenna (30,000 km) extend the range and drain the battery (6 W and 30 W). Craft with a live antenna work as relays: build a station in orbit (modules joined by docking ports), leave a satellite near Luna and the lunar probe talks to Terra through the chain. With no power, or with Terra or Luna in the way, the link drops and the screen shows NO SIGNAL (altitude and speed stay, as local instruments). The map draws the links; the rule can be turned off in the Workshop (commsMode).',  'relés': 'relays', 'relé': 'relay',
    'alterna manter/prógrado/retrógrado/radial/alvo/manobra (ALVO e MANOBRA só aparecem quando há outra nave por perto / um nó criado). Mapa abre o mapa (órbita, Ap, Pe). Tempo + acelera o tempo (acima de x5 só no espaço, sem motor); em ⋯ há': 'cycles hold/prograde/retrograde/radial/target/node (TARGET and NODE only appear when another craft is nearby / a node exists). Map opens the map (orbit, Ap, Pe). Time + speeds up time (above x5 only in space, engine off); under ⋯ there is',
    'que aceleram sozinhos e param perto do ponto. 🛰 troca de nave (estágios soltos). Teclado: A/D girar, W/S gás, Shift/Ctrl máx/corta, Espaço estágio, M mapa, T SAS, ,/. warp.': 'which speed up by themselves and stop near the point. 🛰 switches craft (dropped stages). Keyboard: A/D rotate, W/S throttle, Shift/Ctrl max/cut, Space stage, M map, T SAS, ,/. warp.',
    ' detritos removidos': ' debris removed',
    'Seu foguete não tem paraquedas.': 'Your rocket has no parachute.', 'Seu foguete não tem escudo térmico.': 'Your rocket has no heat shield.',
    'Empuxo insuficiente para decolar (TWR ': 'Not enough thrust to lift off (TWR ', 'Instável: CP à frente do CM.': 'Unstable: CP ahead of CM.',
'Só a peça selecionada: ':'Selected part only: ','Cumpra no voo; um novo contrato aparece ao concluir. Concluídos: ':'Complete them in flight; a new contract appears when done. Completed: ','Alcance ':'Reach ',' km de altitude com um foguete de até ':' km altitude with a rocket up to ',' t na decolagem':' t at liftoff',' km de altitude.':' km altitude.','Entre em órbita estável com o periastro acima de ':'Enter a stable orbit with periapsis above ','Atinja ':'Reach ',' m/s de velocidade em relação ao solo':' m/s relative to the ground','Contrato cumprido':'Contract complete','Recompensa ':'Reward ','Máx. altitude':'Max altitude','máx. velocidade':'max speed','máx. aceleração':'max acceleration','duração':'duration',    'Órbita baixa pede ≈4500 m/s: faltam ': 'Low orbit needs ≈4500 m/s: short by ',
    ' peças · ': ' parts · ', ' corpos': ' bodies',
    'Chão chegando rápido: use SAS “RETRÓGRADO”, acenda o motor e freie até ficar abaixo de ~8 m/s antes de tocar o solo.': 'Ground coming up fast: use SAS “RETROGRADE”, fire the engine and brake below ~8 m/s before touching down.',
    'Pressão máxima: o ar esquenta a cápsula. Reduza um pouco a aceleração até passar de ~25 km, depois volte ao máximo.': 'Max-Q: air friction is heating the capsule. Ease the throttle until past ~25 km, then go back to full.',
    'Combustível do estágio acabou: toque em ESTÁGIO para soltar o estágio vazio e seguir para o próximo.': 'Stage fuel is gone: tap STAGE to drop the empty stage and move on to the next.',
    'Aceleração reduzida: aproximando do solo': 'Time warp reduced: approaching the ground',
    'Ir ao Apoastro': 'Warp to Apoapsis', 'Vibração: Ligada': 'Vibration: On', 'Vibração: Desligada': 'Vibration: Off', 'MANOBRA': 'NODE', 'Sem nó de manobra: SAS em MANTER': 'No maneuver node: SAS set to HOLD', 'Ir ao Nó': 'Warp to Node', 'Hora de começar a manobra': 'Time to start the burn', 'Indo ao nó de manobra…': 'Heading to the maneuver node…', 'Já é hora da manobra': 'It is already time for the burn', 'Crie um nó de manobra primeiro': 'Create a maneuver node first', 'Ir ao Periastro': 'Warp to Periapsis', 'Salto de tempo cancelado': 'Time jump canceled', 'Chegou ao apoastro': 'Reached apoapsis', 'Chegou ao periastro': 'Reached periapsis', 'Indo ao apoastro…': 'Heading to apoapsis…', 'Indo ao periastro…': 'Heading to periapsis…', 'Sem órbita fechada para saltar': 'No closed orbit to jump along', 'Salto de tempo só no espaço, sem empuxo': 'Time jump only in space, without thrust',
    'Superaquecendo! Reduza a aceleração (barra ACEL.) até a TEMP. cair, ou a nave será destruída.': 'Overheating! Reduce throttle (THR bar) until TEMP. drops, or the craft will be destroyed.',
    'Órbita de Mira': 'Mira orbit', 'Entre em órbita estável de Mira.': 'Enter a stable orbit of Mira.', 'Órbita de Eos': 'Eos orbit', 'Entre em órbita estável de Eos.': 'Enter a stable orbit of Eos.', 'Retorno da Luna': 'Return from Luna', 'Visite a Luna e volte para pousar inteiro no planeta de origem.': 'Visit Luna and return to land intact on your home planet.',
    'Voar:': 'Fly:', 'Desfazer/Refazer': 'Undo/Redo', 'empuxo': 'thrust', 'tomba': 'tips over',
    'Missão concluída:': 'Mission complete:', 'ALVO ': 'TARGET ',
    'Montar:': 'Build:', 'escolha uma peça na barra de baixo e toque na grade (a célula tocada é o centro da base). Peças precisam se tocar.': 'pick a part in the bottom bar and tap the grid (the tapped cell is the center of the base). Parts must touch.', 'uma sombra verde mostra onde ela vai encaixar; solte para colocar.': 'a green ghost shows where it will snap; release to place.', 'Arraste uma peça já colocada': 'Drag a placed part', 'para movê-la.': 'to move it.', 'gira a peça selecionada (ou a da paleta) 90° — motores girados empurram para o lado. Dois dedos: mover e dar zoom. "Espelho" cria o par simétrico.': 'rotates the selected part (or the palette one) 90° — rotated engines push sideways. Two fingers: pan and zoom. "Mirror" creates the symmetric twin.', 'Booster sólido:': 'Solid booster:', 'prenda-o ao lado com o': 'attach it to the side with the', 'Desacoplador radial': 'Radial decoupler', '(estágio maior que o do booster) e acione o estágio para soltá-lo.': '(a higher stage number than the booster) and trigger that stage to release it.', 'Paraquedas:': 'Parachute:', 'coloque em cima da cápsula (ou use o pequeno e gire para o lado). Selecione uma peça e use': 'put it on top of the capsule (or use the small one and rotate it sideways). Select a part and use', 'para definir em que estágio ela ativa (motores acendem, desacopladores soltam, paraquedas armam). Estágio “—” = nunca.': 'to set the stage in which it activates (engines ignite, decouplers release, parachutes arm). Stage “—” = never.',
    'Para a órbita: suba, incline para o leste, corte o motor ao chegar a ~100 km de apoastro, espere o apoastro e queime prógrado até o periastro passar de': 'To reach orbit: climb, tilt east, cut the engine at ~100 km apoapsis, wait for apoapsis and burn prograde until periapsis passes',
    ' · comb.': ' · fuel', 'Nó de manobra ▴': 'Maneuver node ▴', 'Nó de manobra ▾': 'Maneuver node ▾', 'Nó ': 'Node ', ' · queima ≈ ': ' · burn ≈ ', ' · em ': ' · in ', 'Novo Ap': 'New Ap', 'Novo Pe': 'New Pe', 'CONCLUÍDA': 'DONE', 'PENDENTE': 'PENDING', 'Desbloqueia:': 'Unlocks:', 'Bloqueado: complete a missão': 'Locked: complete the mission', 'Δv circ. Ap': 'Δv circ. Ap', 'Δv circ. Pe': 'Δv circ. Pe', 'Δv → Luna (no Pe)': 'Δv → Luna (at Pe)', 'Vel.': 'Vel.', 'Custo ': 'Cost ', 'Fundos': 'Funds', 'Fundos insuficientes: custo': 'Insufficient funds: cost', ', você tem': ', you have', 'Nave recuperada': 'Craft recovered', 'Recuperado:': 'Recovered:', 'Subsídio de emergência: fundos repostos para': 'Emergency grant: funds restored to', 'Recompensa': 'Reward', '· chegar à órbita baixa de Terra exige ≈ 4150 m/s no melhor caso; mire em 4500 (2250 de velocidade orbital + perdas por gravidade e arrasto).': '· reaching low Earth-like orbit takes ≈ 4150 m/s at best; aim for 4500 (2250 orbital speed + gravity and drag losses).', 'Missões ·': 'Missions ·', 'ESTÁGIO': 'STAGE', 'Foguete Alfa (2 estágios)': 'Rocket Alpha (2 stages)', 'Foguete Beta (boosters + paraquedas)': 'Rocket Beta (boosters + parachutes)', 'Bat ': 'Bat ', 'Wh · Solar': 'Wh · Solar', 'm fora do CM': 'm off the CM', 'Empuxo ': 'Thrust ', ' · est.': ' · stg.',
    'Estágio solto': 'Stage dropped', 'Estágio': 'Stage', 'ativado': 'activated', 'Impacto: quebraram': 'Impact: broke off', 'colidiu a': 'crashed at', 'inclinação': 'tilt', 'peças perdidas:': 'parts lost:',
    'Pouso em': 'Landed on', 'superaqueceu (': 'overheated (', 'entrou na influência de': 'entered the influence of', 'saiu para a influência de': 'left for the influence of',
    'Paraquedas aberto': 'Parachute open', 'Paraquedas armado: abre abaixo de': 'Parachute armed: opens below', 'km ao cair': 'km when falling',
    'desintegrou: carga aerodinâmica lateral de': 'broke apart: lateral aerodynamic load of', 'tombou: centro de massa fora da base de apoio (adicione pernas ou equilibre o peso)': 'tipped over: center of mass outside the support base (add legs or balance the weight)',
    'Peças sobrepostas:': 'Overlapping parts:', 'Há ': 'There are ', ' grupos de peças soltos (precisam se tocar).': ' loose part groups (parts must touch).', 'Falta uma cápsula (ou peça com controle).': 'A capsule (or control part) is missing.',
    'Peça desconhecida no projeto:': 'Unknown part in project:', 'falhou e foi desligado:': 'failed and was shut down:', 'tem pai inexistente:': 'has a nonexistent parent:',
    'Script do mod': 'Mod script', 'Script ': 'Script ', 'Corpo ': 'Body ', 'Dica': 'Tip', 'Pouse': 'Land', 'pouso': 'landing', 'nave': 'craft',
    'queimaram': 'burned', 'Impacto': 'Impact', 'destruída': 'destroyed', 'Nave': 'Craft',
    'batida': 'impact', 'colidiu': 'crashed', 'explodiu': 'exploded', 'Desacoplador': 'Decoupler', 'Chuva': 'Rain', 'Nublado': 'Cloudy', 'Limpo': 'Clear'
  };
  const keys = Object.keys(FRAG).sort((a, b) => b.length - a.length);
  const norm = s => s.replace(/\s+/g, ' ').trim();
  const ENT = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
  function tr(s) {
    if (typeof s !== 'string' || s.length < 2 || !/[A-Za-zÀ-ú]/.test(s)) return s;
    const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), core = m[2], dec = core.replace(/&(amp|lt|gt|quot|#39);/g, x => ENT[x]);
    if (dec.indexOf('🔒 ') >= 0) return m[1] + '🔒 ' + tr(dec.replace('🔒 ', '')) + m[3];
    const key = norm(dec);
    if (Object.prototype.hasOwnProperty.call(EXACT, key)) return m[1] + EXACT[key] + m[3];
    let out = dec, ch = false;
    for (const k of keys) { if (out.indexOf(k) >= 0) { out = out.split(k).join(FRAG[k]); ch = true; } }
    if (!ch) return s;
    { const pre = 'Mission complete: '; if (out.startsWith(pre)) { const r = norm(out.slice(pre.length)); if (Object.prototype.hasOwnProperty.call(EXACT, r)) out = pre + EXACT[r]; } }
    return m[1] + out + m[3];
  }
  function trHTML(h) {
    if (typeof h !== 'string' || h.length < 2) return h;
    const parts = h.split(/(<[^>]*>)/); let inTA = false, inScript = false;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p[0] === '<') {
        const t = p.toLowerCase();
        if (t.startsWith('<textarea')) inTA = true; else if (t.startsWith('</textarea')) inTA = false;
        if (t.startsWith('<script')) inScript = true; else if (t.startsWith('</script')) inScript = false;
        parts[i] = p.replace(/\b(title|placeholder|aria-label|alt)="([^"]*)"/g, (a, k, v) => k + '="' + tr(v).replace(/"/g, '&quot;') + '"');
      } else if (!inTA && !inScript) parts[i] = tr(p);
    }
    return parts.join('');
  }
  const wrapSetter = (proto, prop, fn) => { const d = Object.getOwnPropertyDescriptor(proto, prop); if (d && d.set) Object.defineProperty(proto, prop, { configurable: true, enumerable: d.enumerable, get: d.get, set(v) { d.set.call(this, fn(v, this)); } }); };
  wrapSetter(Element.prototype, 'innerHTML', v => trHTML(String(v)));
  wrapSetter(Node.prototype, 'textContent', (v, el) => (el && el.tagName === 'TEXTAREA') ? v : tr(String(v)));
  const iah = Element.prototype.insertAdjacentHTML; Element.prototype.insertAdjacentHTML = function (p, h) { return iah.call(this, p, trHTML(h)); };
  const cp = CanvasRenderingContext2D.prototype;
  for (const f of ['fillText', 'strokeText', 'measureText']) { const o = cp[f]; cp[f] = function (t, ...r) { return o.call(this, tr(String(t)), ...r); }; }
  for (const f of ['alert', 'confirm', 'prompt']) { const o = window[f]; window[f] = function (m, ...r) { return o.call(window, tr(String(m)), ...r); }; }
  api.tr = tr; api.trHTML = trHTML;
  document.addEventListener('DOMContentLoaded', () => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; const ns = []; while ((n = w.nextNode())) ns.push(n);
    ns.forEach(x => { const t = tr(x.nodeValue); if (t !== x.nodeValue) x.nodeValue = t; });
  });
})();
