/* Orbitforge — dados padrão. TUDO aqui é editável pelo jogador (Oficina) ou por mods (JSON).
   Unidades: metros, segundos, quilogramas, newtons, watts, watt-hora. */
(function (root) {
  'use strict';
  const DEFAULTS = {
    settings: {
      g0: 9.80665,            // gravidade padrão para o ISP
      gravityMul: 1,          // multiplica a gravidade de todos os corpos
      thrustMul: 1,           // multiplica o empuxo de todos os motores
      fuelMul: 1,             // multiplica o combustível de todos os tanques
      dragMul: 1,             // multiplica o arrasto atmosférico
      heatMul: 1,             // multiplica o aquecimento de reentrada
      crashSpeed: 8,          // m/s: acima disso, o pouso destrói a nave
      crashTilt: 35,          // graus: inclinação máxima no pouso
      torqueMul: 1,           // multiplica o torque das rodas de reação
      aeroTorque: 1,          // intensidade do torque aerodinâmico (centro de pressão × centro de massa)
      maxLatG: 14,            // g lateral aerodinâmico máximo antes de a nave se desintegrar
      gimbalMul: 1,           // multiplica o ângulo de vetoração dos motores
      autoChutes: true,       // paraquedas com estágio abrem sozinhos ao cair abaixo da altitude de abertura
      machDrag: true,         // arrasto transônico/supersônico (pico perto de Mach 1)
      bodyLift: 0.25,         // força normal do corpo esbelto (0 desliga)
      windMax: 14,            // vento máximo (m/s) na faixa de ventos de altitude; 0 desliga
      partBreak: true,        // impactos fortes quebram só as peças que tocam o solo (e não a nave inteira)
      tipOver: true,          // naves com centro de massa fora da base tombam no solo
      sunAngle: 0.6,          // direção do Sol (rad) no referencial do mundo
      warp: [1, 2, 5, 10, 50, 100, 1000, 10000, 100000, 500000, 1000000, 2000000],
      maxVessels: 40,
      commsMode: true,        // telemetria (órbita, combustível, Δv) só com enlace até o centro de controle, direto ou por relés
      groundRange: 5000000,   // m: alcance do centro de controle na Terra
      basicRange: 1500000,    // m: alcance do transponder básico de qualquer nave com energia
      fuelOrder: 'bottom',   // 'bottom' esvazia tanques de baixo primeiro; 'top' o contrário
      home: 'terra',         // corpo onde o jogador lança (a estrela e os outros planetas ficam em órbita do Sol)
      cellPx: 26,             // tamanho de uma célula no editor (px)
      theme: { bg: '#05070b', ui: '#9db2ca', accent: '#d9a441', good: '#6fbf73', bad: '#d9534f', ground: '#4d5638', trail: '#d9a441' }
    },
    bodies: [
      { id: 'sol', name: 'Solis', parent: null, radius: 50000000, surfaceG: 48, rotPeriod: 0, star: true, kind: 'Estrela',
        atmo: { height: 0, density0: 0, scaleHeight: 1 },
        colors: { ground: '#ffc861', ground2: '#ff8a2e', sky: '#000000', atmo: '#ffcf80' }, orbit: null },
      { id: 'vulc', name: 'Vulcano', parent: 'sol', radius: 380000, surfaceG: 6.2, rotPeriod: 40000, kind: 'Planeta rochoso quente',
        atmo: { height: 0, density0: 0, scaleHeight: 1 },
        colors: { ground: '#7a5a4a', ground2: '#c0562a', sky: '#000000', atmo: '#000000' }, orbit: { a: 4500000000, phase: 2.4 } },
      { id: 'terra', name: 'Terra', parent: 'sol', radius: 600000, surfaceG: 9.8, rotPeriod: 21600, breathable: true, kind: 'Planeta natal',
        atmo: { height: 45000, density0: 1.2, scaleHeight: 7000 },
        colors: { ground: '#566040', ground2: '#353b26', sky: '#3c6a9c', atmo: '#8fb0d4' }, orbit: { a: 10000000000, phase: 0.6 } },
      { id: 'luna', name: 'Luna', parent: 'terra', radius: 170000, surfaceG: 1.62, rotPeriod: 0,
        atmo: { height: 0, density0: 0, scaleHeight: 1 },
        colors: { ground: '#8d8d93', ground2: '#6f6f76', sky: '#000000', atmo: '#000000' },
        orbit: { a: 15000000, phase: 1.2 }, colony: { surf: 0.55, name: 'Colônia dos Luaginigenas', radius: 700 } },
      { id: 'mira', name: 'Mira', parent: 'terra', radius: 90000, surfaceG: 0.9, rotPeriod: 0,
        atmo: { height: 0, density0: 0, scaleHeight: 1 },
        colors: { ground: '#8a6a55', ground2: '#5e4536', sky: '#000000', atmo: '#000000' },
        orbit: { a: 34000000, phase: 3.9 } },
      { id: 'nix', name: 'Nix', parent: 'terra', radius: 220000, surfaceG: 3.2, rotPeriod: 0,
        atmo: { height: 30000, density0: 0.35, scaleHeight: 4500 },
        colors: { ground: '#b5764a', ground2: '#7a4a2c', sky: '#d99a63', atmo: '#e6b080' },
        orbit: { a: 70000000, phase: 5.2 } },
      { id: 'eos', name: 'Eos', parent: 'terra', radius: 60000, surfaceG: 0.55, rotPeriod: 0,
        atmo: { height: 0, density0: 0, scaleHeight: 1 },
        colors: { ground: '#cfd8e0', ground2: '#9fb0c0', sky: '#000000', atmo: '#000000' },
        orbit: { a: 100000000, phase: 0.4 } },
      { id: 'rusta', name: 'Rusta', parent: 'sol', radius: 350000, surfaceG: 4.2, rotPeriod: 24500, kind: 'Planeta deserto',
        atmo: { height: 22000, density0: 0.12, scaleHeight: 5200 },
        colors: { ground: '#b2542f', ground2: '#7d3820', sky: '#d9946b', atmo: '#e8a77c' }, orbit: { a: 16000000000, phase: 4.1 } },
      { id: 'foba', name: 'Foba', parent: 'rusta', radius: 22000, surfaceG: 0.06, rotPeriod: 0, kind: 'Lua minúscula',
        atmo: { height: 0, density0: 0, scaleHeight: 1 },
        colors: { ground: '#6f6862', ground2: '#4a443f', sky: '#000000', atmo: '#000000' }, orbit: { a: 9000000, phase: 0.8 } },
      { id: 'dimo', name: 'Dimo', parent: 'rusta', radius: 14000, surfaceG: 0.04, rotPeriod: 0, kind: 'Lua minúscula',
        atmo: { height: 0, density0: 0, scaleHeight: 1 },
        colors: { ground: '#807468', ground2: '#574d44', sky: '#000000', atmo: '#000000' }, orbit: { a: 22000000, phase: 3.3 } },
      { id: 'jovo', gas: true, name: 'Jovo', parent: 'sol', radius: 2000000, surfaceG: 14, rotPeriod: 36000, kind: 'Gigante gasoso', ring: { inner: 1.45, outer: 2.2, color: '#d8c9a4' },
        atmo: { height: 160000, density0: 3.2, scaleHeight: 30000 },
        colors: { ground: '#c99a64', ground2: '#8c5d3b', sky: '#d8b27a', atmo: '#e6c79a' }, orbit: { a: 22000000000, phase: 5.6 } },
      { id: 'cinza', name: 'Cinza', parent: 'jovo', radius: 150000, surfaceG: 1.3, rotPeriod: 0, kind: 'Lua vulcânica',
        atmo: { height: 0, density0: 0, scaleHeight: 1 },
        colors: { ground: '#c9b24a', ground2: '#7a3a24', sky: '#000000', atmo: '#000000' }, orbit: { a: 90000000, phase: 1.9 } },
      { id: 'gelo', name: 'Gelo', parent: 'jovo', radius: 210000, surfaceG: 1.1, rotPeriod: 0, kind: 'Lua gelada',
        atmo: { height: 0, density0: 0, scaleHeight: 1 },
        colors: { ground: '#d5e3ee', ground2: '#8fa9c0', sky: '#000000', atmo: '#000000' }, orbit: { a: 170000000, phase: 4.4 } },
      { id: 'titan', name: 'Titã', parent: 'jovo', radius: 280000, surfaceG: 1.5, rotPeriod: 0, kind: 'Lua com atmosfera densa',
        atmo: { height: 40000, density0: 0.9, scaleHeight: 6500 },
        colors: { ground: '#9a7a3a', ground2: '#5c4620', sky: '#c88a3c', atmo: '#d9a050' }, orbit: { a: 320000000, phase: 0.3 } },
      { id: 'glacia', gas: true, name: 'Glacia', parent: 'sol', radius: 900000, surfaceG: 5.5, rotPeriod: 50000, kind: 'Gigante de gelo',
        atmo: { height: 90000, density0: 1.6, scaleHeight: 20000 },
        colors: { ground: '#7fc2d9', ground2: '#3f7f9a', sky: '#7fc2d9', atmo: '#a6dcec' }, orbit: { a: 36000000000, phase: 2.0 } },
      { id: 'nevo', name: 'Nevo', parent: 'glacia', radius: 120000, surfaceG: 0.9, rotPeriod: 0, kind: 'Lua gelada',
        atmo: { height: 0, density0: 0, scaleHeight: 1 },
        colors: { ground: '#e8f0f5', ground2: '#a9bccb', sky: '#000000', atmo: '#000000' }, orbit: { a: 60000000, phase: 3.7 } }
    ],
    parts: [
      { id: 'pod', impactTol: 11, crew: true, name: 'Cápsula', type: 'pod', w: 2, h: 2, dryMass: 800, cost: 1500, color: '#d9dfec', shape: 'cone',
        torque: 4000, battery: 400, drawW: 25, torqueW: 120, heatTol: 1700, stage: 99, desc: 'Controle, bateria e rodas de reação.' },
      { id: 'pod_chute', impactTol: 11, crew: true, name: 'Cápsula com paraquedas', type: 'pod', w: 2, h: 2, dryMass: 870, cost: 1870, color: '#d9dfec', shape: 'cone', chuteTip: true, chuteArea: 1000, deployAlt: 6000,
        torque: 4000, battery: 400, drawW: 25, torqueW: 120, heatTol: 1700, stage: 99, desc: 'Cápsula com paraquedas embutido na ponta: abre sozinho ao cair no ar. Preço: cápsula + paraquedas + 10%.' },
      { id: 'port', impactTol: 6, name: 'Porta de acoplamento', type: 'decoupler', port: true, w: 2, h: 1, dryMass: 90, cost: 500, color: '#b8c0d4', shape: 'rect', stage: 99, push: 0.6, desc: 'Acopla duas naves em órbita (as duas precisam ter uma porta, alinhadas e devagar). Também desacopla.' },
      { id: 'rcs', impactTol: 4, name: 'Propulsores RCS', type: 'rcs', w: 1, h: 1, dryMass: 30, cost: 400, color: '#9aa3b8', shape: 'rect', rcsTorque: 6000, rcsFlow: 0.4, rcsThrust: 1500, stage: 99, desc: 'Giro extra sem energia elétrica e empuxo linear (botões RCS no voo) para aproximar e alinhar naves. Gasta combustível dos tanques.' },
      { id: 'rcs_mini', impactTol: 4, name: 'RCS mini', type: 'rcs', look: 'mini', w: 1, h: 1, dryMass: 12, cost: 220, color: '#b8c0d0', shape: 'rect', rcsTorque: 2200, rcsFlow: 0.15, rcsThrust: 500, stage: 99, desc: 'Bico RCS leve para sondas e satélites: pouco empuxo, quase nenhum peso.' },
      { id: 'rcs_ring', impactTol: 4, name: 'Anel de RCS', type: 'rcs', look: 'ring', w: 2, h: 1, dryMass: 55, cost: 900, color: '#9aa3b8', shape: 'rect', rcsTorque: 15000, rcsFlow: 0.8, rcsThrust: 4000, stage: 99, desc: 'Quatro bicos em anel: giro forte e empuxo linear para estações e naves pesadas.' },
      { id: 'rcs_tank', impactTol: 6, name: 'Tanque de monopropelente', type: 'tank', mono: true, look: 'mono', w: 1, h: 1, dryMass: 18, fuel: 90, cost: 160, color: '#d6b25a', shape: 'rect', stage: 99, desc: 'Combustível só do RCS: o RCS gasta este tanque primeiro e poupa o combustível dos motores.' },
      { id: 'wheel', impactTol: 6, name: 'Roda de reação', type: 'rcs', look: 'wheel', w: 1, h: 1, dryMass: 60, cost: 600, color: '#8f9bb5', shape: 'rect', torque: 3500, drawW: 18, torqueW: 90, stage: 99, desc: 'Giro elétrico sem gastar combustível (usa bateria). Some ao giro da cápsula.' },
      { id: 'battery_l', impactTol: 8, name: 'Bateria grande', type: 'battery', w: 2, h: 2, dryMass: 300, cost: 520, color: '#2fae60', shape: 'rect', battery: 3600, stage: 99, desc: 'Quatro vezes a carga da bateria comum, para noites longas em órbita.' },
      { id: 'solar_s', impactTol: 3, name: 'Painel pequeno', type: 'solar', w: 2, h: 1, dryMass: 18, cost: 120, color: '#2a4d9b', shape: 'rect', watts: 110, stage: 99, desc: 'Painel dobrável compacto para sondas.' },
      { id: 'wheel_s', impactTol: 12, name: 'Roda de rover', type: 'leg', wheel: true, w: 1, h: 1, dryMass: 35, cost: 380, color: '#59627a', shape: 'rect', crashBonus: 3, driveF: 4000, speed: 10, driveW: 200, stage: 99, desc: 'Roda motorizada: com a nave pousada, os botões ◀ ▶ dirigem pelo chão. Gasta 200 W cada: um painel só não sustenta, leve bateria. Use 2 ou mais. Só a Cabine de rover comanda as rodas.' },
      { id: 'wheel_l', impactTol: 14, name: 'Roda grande', type: 'leg', wheel: true, w: 2, h: 2, dryMass: 140, cost: 1100, color: '#59627a', shape: 'rect', crashBonus: 6, driveF: 14000, speed: 16, driveW: 500, stage: 99, desc: 'Roda larga e rápida para rovers pesados. Gasta 500 W cada: precisa de bateria grande ou estação. Só a Cabine de rover comanda as rodas.' },
      { id: 'track', impactTol: 16, name: 'Esteira', type: 'leg', wheel: true, look: 'track', w: 2, h: 1, dryMass: 120, cost: 1800, color: '#4b5266', shape: 'rect', crashBonus: 5, driveF: 22000, speed: 6, driveW: 350, stage: 99, desc: 'Lenta, mas com muita força: sobe carga pesada em baixa gravidade. Só a Cabine de rover comanda as rodas.' },
      { id: 'rover_cab', impactTol: 9, name: 'Cabine de rover', type: 'pod', roverCab: true, flat: true, w: 2, h: 1, dryMass: 220, cost: 1500, color: '#c8ccd6', shape: 'rect', torque: 800, battery: 600, drawW: 10, torqueW: 20, heatTol: 1400, stage: 99, desc: 'Comando compacto para rovers: bateria e controle, sem tanque.' },
      { id: 'rover_mini', impactTol: 7, name: 'Cabine compacta de rover', type: 'pod', roverCab: true, flat: true, w: 1, h: 1, dryMass: 105, cost: 3400, color: '#c8ccd6', shape: 'rect', torque: 420, battery: 260, drawW: 6, torqueW: 12, heatTol: 1400, stage: 99, desc: 'Cabine mínima (1×1) para rovers e sondas pequenas: metade do tamanho e da massa da cabine de rover, mas bem mais cara e com bateria menor. Comanda as rodas.' },
      { id: 'charger', impactTol: 8, name: 'Estação de recarga', type: 'battery', w: 2, h: 2, dryMass: 380, cost: 2400, color: '#35c46a', shape: 'rect', battery: 8000, chargeRate: 500, stage: 99, desc: 'Bateria grande que recarrega (500 W) rovers e sondas pousados a menos de 25 m que tenham uma Tomada de recarga. Ligue painéis solares a ela para encher o estoque.' },
      { id: 'depot', impactTol: 9, name: 'Depósito de combustível', type: 'tank', look: 'steel', w: 2, h: 2, dryMass: 420, fuel: 6000, cost: 1600, color: '#9aa3b2', shape: 'rect', depot: true, depotRate: 150, stage: 99, desc: 'Tanque-base: bombeia combustível (150/s, gasta 40 W) para naves pousadas a menos de 25 m com Tomada de recarga. Monte uma base e reabasteça seu lander. Encha-o levando combustível até lá.' },
      { id: 'plug', impactTol: 6, name: 'Tomada de recarga', type: 'battery', w: 1, h: 1, dryMass: 12, cost: 150, color: '#8e98b4', shape: 'rect', plug: true, stage: 99, desc: 'Encaixe de cabo: deixa a nave receber energia e combustível de uma Estação de recarga ou Depósito próximos.' },
      { id: 'tank_s', impactTol: 9, name: 'Tanque pequeno', type: 'tank', w: 2, h: 2, dryMass: 150, fuel: 1100, cost: 300, color: '#e8eaf0', shape: 'rect', stage: 99 },
      { id: 'tank_l', impactTol: 9, name: 'Tanque grande', type: 'tank', w: 2, h: 4, dryMass: 280, fuel: 2600, cost: 600, color: '#f0f0f0', shape: 'rect', stage: 99 },
      { id: 'tank_w', impactTol: 9, name: 'Tanque largo', type: 'tank', w: 4, h: 4, dryMass: 700, fuel: 6000, cost: 1100, color: '#dde3ee', shape: 'rect', stage: 99 },
      { id: 'eng_hawk', impactTol: 6.5, name: 'Motor Hawk', type: 'engine', w: 2, h: 1, dryMass: 400, thrust: 190000, ispSL: 240, ispVac: 290, cost: 900,
        color: '#7d8597', shape: 'trap', throttleable: true, gimbal: 6, stage: 0, desc: 'Motor líquido de uso geral.' },
      { id: 'eng_vac', impactTol: 5.5, name: 'Motor Vácuo', type: 'engine', w: 2, h: 1, dryMass: 250, thrust: 70000, ispSL: 120, ispVac: 380, cost: 1400,
        color: '#9a8f6d', shape: 'trap', throttleable: true, gimbal: 5, stage: 1, desc: 'Eficiente no vácuo, fraco na atmosfera.' },
      { id: 'srb', impactTol: 9, name: 'Booster sólido', type: 'srb', w: 2, h: 4, dryMass: 300, fuel: 3200, thrust: 180000, ispSL: 190, ispVac: 215, cost: 500,
        color: '#c8553d', shape: 'rect', throttleable: false, stage: 0, desc: 'Empuxo fixo; queima até acabar.' },
      { id: 'dec', name: 'Desacoplador', type: 'decoupler', w: 2, h: 1, dryMass: 60, cost: 100, color: '#555b6b', shape: 'rect', stage: 1, push: 2.5 },
      { id: 'dec_r', name: 'Desacoplador radial', type: 'decoupler', radial: true, w: 1, h: 2, dryMass: 40, cost: 120, color: '#555b6b', shape: 'rect', stage: 1, push: 3.5, desc: 'Solta o que estiver do lado de fora (boosters laterais).' },
      { id: 'chute_l', name: 'Paraquedas grande', type: 'chute', w: 4, h: 1, dryMass: 160, cost: 480, color: '#ff8c42', shape: 'rect', chuteArea: 4200, deployAlt: 7000, stage: 2, desc: 'Para naves pesadas (vários toneladas).' },
      { id: 'chute_s', name: 'Paraquedas pequeno', type: 'chute', w: 1, h: 1, dryMass: 35, cost: 120, color: '#ff8c42', shape: 'rect', chuteArea: 450, deployAlt: 5000, stage: 2, desc: 'Cabe em cima da cápsula ou no lado (gire a peça).' },
      { id: 'fin', impactTol: 5, name: 'Aleta', type: 'fin', w: 1, h: 3, dryMass: 60, cost: 150, color: '#8b93a3', shape: 'rect', latMul: 6, lift: 1.4, stage: 99, desc: 'Estabiliza o voo na atmosfera: coloque na base (atrás do centro de massa).' },
      { id: 'cone', impactTol: 6, name: 'Cone', type: 'aero', w: 2, h: 2, dryMass: 60, cost: 80, color: '#cfd5e6', shape: 'cone', cdMul: 0.55, stage: 99 },
      { id: 'solar', impactTol: 3, name: 'Painel solar', type: 'solar', w: 3, h: 1, dryMass: 40, cost: 250, color: '#2a4d9b', shape: 'rect', watts: 260, stage: 99 },
      { id: 'rtg', impactTol: 6, name: 'Gerador nuclear (RTG)', type: 'battery', w: 1, h: 1, dryMass: 70, cost: 1200, color: '#8a8f3a', shape: 'rect', battery: 150, genW: 110, stage: 99, desc: 'Gera 110 W o tempo todo, mesmo na sombra do planeta. Ideal para sondas e missões longas.' },
      { id: 'battery', impactTol: 8, name: 'Bateria', type: 'battery', w: 2, h: 1, dryMass: 90, cost: 150, color: '#35c46a', shape: 'rect', battery: 900, stage: 99 },
      { id: 'chute', impactTol: 5, name: 'Paraquedas', type: 'chute', w: 2, h: 1, dryMass: 70, cost: 200, color: '#ff8c42', shape: 'rect', chuteArea: 1000, deployAlt: 6000, stage: 2 },
      { id: 'tank_xl', impactTol: 9, name: 'Tanque gigante', type: 'tank', w: 4, h: 6, dryMass: 1000, fuel: 10500, cost: 1800, color: '#e6e8ec', shape: 'rect', stage: 99 },
      { id: 'eng_big', impactTol: 7, name: 'Motor Titã', type: 'engine', gimbal: 5, w: 4, h: 2, dryMass: 1500, thrust: 620000, ispSL: 270, ispVac: 312, cost: 3200,
        color: '#6f7683', shape: 'trap', throttleable: true, stage: 0, desc: 'Motor pesado para o primeiro estágio.' },
      { id: 'tank_xxl', impactTol: 9, name: 'Tanque colossal', type: 'tank', w: 6, h: 6, dryMass: 1500, fuel: 16000, cost: 2800, color: '#e4e7ee', shape: 'rect', stage: 99, desc: 'Diâmetro de 6: para lançadores pesados. Reduza para 4 com o Adaptador colossal.' },
      { id: 'adapter_xl', impactTol: 8, name: 'Adaptador colossal', type: 'aero', w: 6, h: 2, dryMass: 160, cost: 300, color: '#cfd3da', shape: 'poly', poly: [[0, 0], [1, 0], [0.8333, 1], [0.1667, 1]], cdMul: 0.7, stage: 99, desc: 'Reduz de 6 para 4 de largura.' },
      { id: 'eng_giant', impactTol: 7, name: 'Motor Colosso', type: 'engine', gimbal: 4, w: 6, h: 3, dryMass: 3200, thrust: 1400000, ispSL: 275, ispVac: 315, cost: 7000,
        color: '#6a7080', shape: 'trap', throttleable: true, stage: 0, desc: 'Motor de 6 de largura para o primeiro estágio de um lançador pesado.' },
      { id: 'eng_ion', impactTol: 4, name: 'Motor Íon', type: 'engine', w: 2, h: 1, dryMass: 150, thrust: 3500, ispSL: 200, ispVac: 3200, cost: 2600,
        color: '#5a6a80', shape: 'trap', throttleable: true, stage: 1, desc: 'Empuxo mínimo, eficiência enorme. Só no vácuo.' },
      { id: 'nose', impactTol: 5, name: 'Ogiva', type: 'aero', w: 1, h: 2, dryMass: 25, cost: 60, color: '#d5d9e0', shape: 'cone', cdMul: 0.4, stage: 99 },
      { id: 'ogive', impactTol: 5, name: 'Ogiva aerodinâmica', type: 'aero', w: 2, h: 3, dryMass: 60, cost: 140, color: '#e3e6ec', shape: 'ogive', cdMul: 0.3, stage: 99, desc: 'Cone suave de baixo arrasto para foguetes largos.' },
      { id: 'ant_s', impactTol: 4, name: 'Antena de rádio', type: 'antenna', shape: 'whip', w: 1, h: 1, dryMass: 15, cost: 180, color: '#c9ced8', antenna: 2500000, drawW: 6, stage: 99, desc: 'Rádio de médio alcance (2 500 km). Liga a nave a estações, relés e à Terra. Gasta 6 W.' },
      { id: 'ant_rv', impactTol: 4, name: 'Antena de rover', type: 'antenna', shape: 'dish', w: 1, h: 1, dryMass: 28, cost: 420, color: '#cfd5e0', antenna: 8000000, drawW: 12, stage: 99, desc: 'Prato compacto (8 000 km) para rovers e sondas: fala com a Terra por relés. Gasta 12 W: sem bateria o sinal cai.' },
      { id: 'ant_l', impactTol: 4, name: 'Antena parabólica', type: 'antenna', shape: 'dish', w: 2, h: 1, dryMass: 55, cost: 900, color: '#d6dbe6', antenna: 30000000, drawW: 30, stage: 99, desc: 'Prato de longo alcance (30 000 km): serve de estação-tronco ou relé entre a Terra e a Luna. Gasta 30 W; precisa de bateria ou painel solar.' },
      { id: 'truss_h', impactTol: 7, name: 'Viga estrutural', type: 'aero', w: 4, h: 1, dryMass: 60, cost: 40, color: '#8a93a6', shape: 'truss', stage: 99, desc: 'Estrutura leve e barata para ligar peças afastadas e montar plataformas, rovers e suportes.' },
      { id: 'truss_v', impactTol: 7, name: 'Coluna estrutural', type: 'aero', w: 1, h: 4, dryMass: 60, cost: 40, color: '#8a93a6', shape: 'truss', stage: 99, desc: 'Coluna leve de treliça para espaçar andares da nave.' },
      { id: 'truss_n', impactTol: 6, name: 'Nó estrutural', type: 'aero', w: 1, h: 1, dryMass: 12, cost: 10, color: '#8a93a6', shape: 'truss', stage: 99, desc: 'Cubo mínimo de treliça (1×1): ligação e espaçador para rovers e sondas pequenas.' },
      { id: 'truss_h2', impactTol: 7, name: 'Viga curta', type: 'aero', w: 2, h: 1, dryMass: 26, cost: 20, color: '#8a93a6', shape: 'truss', stage: 99, desc: 'Viga leve de 2×1: suportes e braços curtos de rover.' },
      { id: 'truss_v2', impactTol: 7, name: 'Coluna curta', type: 'aero', w: 1, h: 2, dryMass: 26, cost: 20, color: '#8a93a6', shape: 'truss', stage: 99, desc: 'Coluna leve de 1×2: eleva antenas, painéis e instrumentos de rover.' },
      { id: 'truss_h3', impactTol: 7, name: 'Viga média', type: 'aero', w: 3, h: 1, dryMass: 40, cost: 30, color: '#8a93a6', shape: 'truss', stage: 99, desc: 'Viga de 3×1: meio-termo entre a curta e a estrutural padrão.' },
      { id: 'truss_v3', impactTol: 7, name: 'Coluna média', type: 'aero', w: 1, h: 3, dryMass: 40, cost: 30, color: '#8a93a6', shape: 'truss', stage: 99, desc: 'Coluna de 1×3: mastros e andares curtos.' },
      { id: 'truss_h6', impactTol: 6, name: 'Viga longa', type: 'aero', w: 6, h: 1, dryMass: 88, cost: 60, color: '#8a93a6', shape: 'truss', stage: 99, desc: 'Viga de 6×1 para plataformas largas e eixos de rover grandes. Mais longa = mais flexível: quebra com impactos menores.' },
      { id: 'truss_v6', impactTol: 6, name: 'Coluna longa', type: 'aero', w: 1, h: 6, dryMass: 88, cost: 60, color: '#8a93a6', shape: 'truss', stage: 99, desc: 'Coluna de 1×6 para torres e espaçamento entre andares.' },
      { id: 'truss_h8', impactTol: 5, name: 'Viga extra longa', type: 'aero', w: 8, h: 1, dryMass: 116, cost: 80, color: '#8a93a6', shape: 'truss', stage: 99, desc: 'Viga de 8×1 para bases lunares e braços de estação. A mais frágil.' },
      { id: 'truss_v8', impactTol: 5, name: 'Coluna extra longa', type: 'aero', w: 1, h: 8, dryMass: 116, cost: 80, color: '#8a93a6', shape: 'truss', stage: 99, desc: 'Coluna de 1×8 para torres de relé e mastros de pouso.' },
      { id: 'truss_q', impactTol: 8, name: 'Quadro estrutural', type: 'aero', w: 2, h: 2, dryMass: 60, cost: 45, color: '#8a93a6', shape: 'truss', stage: 99, desc: 'Quadro treliçado 2×2: chassi rígido e base de rover, resiste melhor a impactos.' },
      { id: 'adapter', impactTol: 8, name: 'Adaptador cônico', type: 'aero', w: 4, h: 2, dryMass: 90, cost: 160, color: '#cfd3da', shape: 'taper', cdMul: 0.7, stage: 99, desc: 'Reduz de 4 para 2 de largura entre tanques.' },
      { id: 'probe', impactTol: 9, name: 'Núcleo robótico', type: 'pod', w: 1, h: 1, dryMass: 120, cost: 700, color: '#c8ccd6', shape: 'poly', poly: [[0.05,0],[0.95,0],[1,0.55],[0.75,1],[0.25,1],[0,0.55]],
        torque: 600, battery: 120, drawW: 8, torqueW: 20, heatTol: 1500, stage: 99, desc: 'Controle leve sem tripulação: giroscópio e bateria pequenos.' },
      { id: 'tank_m', impactTol: 9, name: 'Tanque médio', type: 'tank', w: 2, h: 3, dryMass: 210, fuel: 1800, cost: 450, color: '#eceef4', shape: 'rect', stage: 99 },
      { id: 'eng_spark', impactTol: 6.5, name: 'Motor Fagulha', type: 'engine', gimbal: 7, w: 1, h: 1, dryMass: 90, thrust: 28000, ispSL: 230, ispVac: 310, cost: 650, color: '#8d7a62', shape: 'trap', throttleable: true, stage: 1, desc: 'Motor compacto e ágil para sondas e pouso.' },
      { id: 'leg', legDrop: 2.0, legAng: 38, impactTol: 16, name: 'Perna de pouso', type: 'leg', w: 1, h: 2, dryMass: 45, cost: 150, color: '#8f969f', shape: 'rect', crashBonus: 4, stage: 99, desc: 'Abre em diagonal e o pé desce 2 m abaixo da peça. Absorve impacto: +4 m/s de tolerância por perna.' },
      { id: 'solar_l', impactTol: 2.5, name: 'Painel grande', type: 'solar', w: 5, h: 1, dryMass: 70, cost: 420, color: '#243a6e', shape: 'rect', watts: 620, stage: 99 },
      { id: 'shield', name: 'Escudo térmico', type: 'shield', w: 2, h: 0.25, dryMass: 200, cost: 350, color: '#6b4f3a', shape: 'trap', heatResist: 0.9, stage: 99 },
      /* ── variantes de módulos (0.25.0): cápsula de topo plano, tanques de outras texturas/tamanhos, motores laterais, adaptadores e anéis de junção ── */
      { id: 'pod_flat', impactTol: 10, crew: true, name: 'Cápsula modular', type: 'pod', flat: true, w: 2, h: 2, dryMass: 950, cost: 1900, color: '#d9dfec', shape: 'rect', torque: 4500, battery: 500, drawW: 28, torqueW: 130, heatTol: 1500, stage: 99, desc: 'Sem cone aerodinâmico: topo plano com anel de encaixe, para continuar a construção por cima (laboratório, adaptador, outra cápsula).' },
      { id: 'tank_slim', impactTol: 8, name: 'Tanque fino', type: 'tank', w: 1, h: 3, dryMass: 90, fuel: 520, cost: 180, color: '#e8eaf0', shape: 'rect', stage: 99, desc: 'Largura 1: para sondas e estágios leves.' },
      { id: 'tank_foam', impactTol: 9, name: 'Tanque isolado', type: 'tank', look: 'foam', w: 2, h: 4, dryMass: 300, fuel: 2700, cost: 560, color: '#e0a35a', shape: 'rect', stage: 99, desc: 'Espuma isolante laranja: igual ao tanque grande, outro visual.' },
      { id: 'tank_steel', impactTol: 10, name: 'Tanque de aço', type: 'tank', look: 'steel', w: 4, h: 2, dryMass: 420, fuel: 2900, cost: 650, color: '#9aa3b2', shape: 'rect', stage: 99, desc: 'Curto e largo, casco de aço rebitado.' },
      { id: 'eng_side', impactTol: 6, name: 'Motor lateral', type: 'engine', w: 1, h: 2, dryMass: 140, thrust: 60000, ispSL: 235, ispVac: 295, cost: 520, color: '#8a8f9c', shape: 'trap', throttleable: true, gimbal: 0, stage: 1, desc: 'Nacele fina para as laterais: gire (R) para apontar para o lado e mova a nave, ou use em pares com o espelho.' },
      { id: 'eng_cluster', impactTol: 6, name: 'Motor em grupo', type: 'engine', w: 4, h: 1, dryMass: 700, thrust: 380000, ispSL: 250, ispVac: 295, cost: 1700, color: '#858c9c', shape: 'trap', throttleable: true, gimbal: 3, stage: 0, desc: 'Quatro bocais lado a lado sob um tanque largo.' },
      { id: 'adp_21', impactTol: 8, name: 'Adaptador 2→1', type: 'aero', w: 2, h: 1, dryMass: 30, cost: 60, color: '#cfd3da', shape: 'poly', poly: [[0, 0], [1, 0], [0.75, 1], [0.25, 1]], cdMul: 0.6, stage: 99, desc: 'Reduz de 2 para 1 de largura.' },
      { id: 'adp_up', impactTol: 8, name: 'Adaptador 2→4', type: 'aero', w: 4, h: 2, dryMass: 100, cost: 170, color: '#cfd3da', shape: 'poly', poly: [[0.25, 0], [0.75, 0], [1, 1], [0, 1]], cdMul: 0.7, stage: 99, desc: 'Alarga de 2 (embaixo) para 4 (em cima): motor pequeno sob tanque largo.' },
      { id: 'collar_2', impactTol: 9, name: 'Anel de junção 2', type: 'aero', look: 'collar', w: 2, h: 1, dryMass: 20, cost: 30, color: '#7b8496', shape: 'rect', stage: 99, desc: 'Anel estrutural fino: dá acabamento entre duas peças de largura 2.' },
      { id: 'collar_4', impactTol: 9, name: 'Anel de junção 4', type: 'aero', look: 'collar', w: 4, h: 1, dryMass: 45, cost: 50, color: '#7b8496', shape: 'rect', stage: 99, desc: 'Anel estrutural fino para largura 4.' },
      /* ── carenagem (0.26.0): base + ponta envolvem o que está entre elas; protegem do calor e do arrasto até serem soltas ── */
      { id: 'fair_base_2', impactTol: 8, name: 'Base de carenagem 2', type: 'fairing', look: 'collar', w: 2, h: 1, dryMass: 90, cost: 160, color: '#9aa3b6', shape: 'rect', stage: 2, desc: 'Anel de onde sobe a carenagem. Ponha a carga acima dele e feche com uma Ponta de carenagem de mesma largura. Ao acionar o estágio, a carenagem se abre e solta a ponta.' },
      { id: 'fair_base_4', impactTol: 8, name: 'Base de carenagem 4', type: 'fairing', look: 'collar', w: 4, h: 1, dryMass: 200, cost: 320, color: '#9aa3b6', shape: 'rect', stage: 2, desc: 'Base larga para cargas grandes (largura 4).' },
      { id: 'fair_tip_2', impactTol: 5, name: 'Ponta de carenagem 2', type: 'aero', fairTip: true, w: 2, h: 3, dryMass: 140, cost: 200, color: '#e3e6ec', shape: 'ogive', cdMul: 0.3, stage: 99, desc: 'Fecha a carenagem de largura 2 e corta o ar. Cai junto com a carenagem quando ela é solta.' },
      { id: 'fair_tip_4', impactTol: 5, name: 'Ponta de carenagem 4', type: 'aero', fairTip: true, w: 4, h: 4, dryMass: 330, cost: 420, color: '#e3e6ec', shape: 'ogive', cdMul: 0.3, stage: 99, desc: 'Fecha a carenagem de largura 4.' },
      /* ── itens alienígenas (vendidos pelo Joaquim; price = compra única, cost = custo por lançamento) ── */
      { id: 'eng_rock', gimbal: 5, alien: true, price: 45000, impactTol: 6, name: 'Motor Mastiga-Pedra', type: 'engine', w: 2, h: 2, dryMass: 380, thrust: 90000, ispSL: 180, ispVac: 180, rockCap: 1500, rockRate: 6, cost: 4500, color: '#8a7a62', shape: 'trap', throttleable: true, stage: 1, desc: 'Usa pedras como propelente (sem tanque). Pousado em qualquer corpo, o funil se enche sozinho (6 kg/s, até 1 500 kg). Eficiência baixa (180 s).' },
      { id: 'tank_pump', alien: true, price: 28000, impactTol: 8, name: 'Tanque-Bomba', type: 'tank', w: 1, h: 3, dryMass: 200, fuel: 1000, cost: 2800, color: '#2c8f8a', shape: 'rect', stage: 99, pump: true, pumpRate: 60, drawW: 0, pumpW: 40, desc: 'Bomba embutida: transfere combustível para outra nave a menos de 50 m (botão Bombear). Gasta 40 W bombeando.' },
      { id: 'ant_w', alien: true, price: 18000, impactTol: 4, name: 'Antena Sussurro', type: 'antenna', shape: 'whip', w: 1, h: 2, dryMass: 25, cost: 1800, color: '#b69bff', antenna: 4000000, passive: true, drawW: 0, stage: 99, desc: 'Funciona sem energia: mesmo com a bateria vazia a nave continua sendo nó da rede e repassa o sinal dos outros. Alcance 4 000 km.' },
      { id: 'solar_beam', alien: true, price: 24000, impactTol: 3, name: 'Painel Raio-de-Cristal', type: 'solar', w: 3, h: 1, dryMass: 60, cost: 2400, color: '#4cc9b0', shape: 'rect', watts: 260, beamW: 150, beamRange: 20000, stage: 99, desc: 'Painel solar que também emite um feixe: manda até 150 W para outra nave a menos de 20 km (perde 20%). Botão Raio.' },
      { id: 'shield_rock', alien: true, price: 15000, impactTol: 6, name: 'Escudo Casca-Rocha', type: 'shield', w: 2, h: 0.25, dryMass: 150, cost: 1500, color: '#7a5a44', shape: 'trap', heatResist: 0.95, ablative: true, stage: 99, desc: 'As placas queimam na reentrada (a proteção cai de 95% para ~60%). Com o botão Soltar escudo, as placas levam o calor embora.' },
      { id: 'leg_anchor', alien: true, price: 12000, impactTol: 20, name: 'Pata-Âncora', type: 'leg', w: 1, h: 2, dryMass: 80, cost: 1200, color: '#8d8478', shape: 'rect', crashBonus: 9, anchor: true, mineRate: 2, stage: 99, desc: 'Crava garras no solo (botão Ancorar): a nave não escorrega nem tomba e colhe Pedras (2 kg/s). Solta sozinha quando você acelera para decolar.' },
      { id: 'probe_cyc', alien: true, price: 22000, impactTol: 9, name: 'Núcleo Ciclope', type: 'pod', w: 1, h: 1, dryMass: 100, cost: 2200, color: '#cfd3da', shape: 'poly', poly: [[0.05,0],[0.95,0],[1,0.55],[0.75,1],[0.25,1],[0,0.55]], torque: 960, battery: 400, genW: 20, drawW: 8, torqueW: 20, heatTol: 1500, assist: true, assistW: 35, stage: 99, desc: 'Sonda alienígena: gira mais, tem bateria e gera 20 W. Botão Pouso assistido segura a velocidade de descida sozinho (abaixo de 30 km, gasta 35 W).' },
      { id: 'claw', alien: true, price: 32000, impactTol: 6, name: 'Garra de Pedra', type: 'claw', w: 2, h: 2, dryMass: 110, cost: 3200, color: '#8d8478', shape: 'rect', clawRange: 30, clawSpeed: 1, stage: 99, desc: 'Captura qualquer nave a menos de 30 m e menos de 1 m/s, sem precisar de porta, e a leva junto. Botão Capturar/Soltar.' },
      /* ── Conjunto Fundação (Terra) e Conjunto Pioneiro lunar (Luna): liberados por missões da carreira ── */
      { id: 'leg_t1', set: 'fundacao', tele: true, legDrop: 2.6, legAng: 36, impactTol: 19, name: 'Perna telescópica S', type: 'leg', w: 1, h: 3, dryMass: 70, cost: 420, color: '#8f969f', shape: 'rect', crashBonus: 6, stage: 99, desc: 'Perna de tubos que deslizam: ao abrir o pé desce 2,6 m abaixo da peça; recolhe junto ao casco. +6 m/s de tolerância de pouso.' },
      { id: 'leg_t2', set: 'fundacao', tele: true, legDrop: 3.4, legAng: 34, impactTol: 22, name: 'Perna telescópica M', type: 'leg', w: 1, h: 4, dryMass: 100, cost: 700, color: '#8f969f', shape: 'rect', crashBonus: 9, stage: 99, desc: 'Versão média da perna telescópica: o pé desce 3,4 m abaixo da peça; +9 m/s de tolerância. Abre e recolhe pelo botão Pernas.' },
      { id: 'leg_t3', set: 'fundacao', tele: true, legDrop: 4.6, legAng: 32, impactTol: 26, name: 'Perna telescópica L', type: 'leg', w: 1, h: 6, dryMass: 160, cost: 1200, color: '#8f969f', shape: 'rect', crashBonus: 14, stage: 99, desc: 'Perna longa para pousar em terreno irregular: o pé desce 4,6 m abaixo da peça; +14 m/s de tolerância, base larga. Mais alta: cuidado com o centro de massa.' },
      { id: 'grid_fin', set: 'fundacao', impactTol: 6, name: 'Aleta de grade', type: 'fin', w: 2, h: 3, dryMass: 55, cost: 380, color: '#7e879b', shape: 'rect', latMul: 5, lift: 2.3, stage: 99, desc: 'Aleta em grade: sustentação 60% maior que a aleta comum e menos carga lateral. Estabiliza a descida de um estágio na atmosfera.' },
      { id: 'shield_infl', set: 'fundacao', impactTol: 4, name: 'Escudo inflável', type: 'shield', w: 3, h: 1, dryMass: 110, cost: 900, color: '#59616f', shape: 'rect', heatResist: 0.93, inflate: true, stage: 99, desc: 'Escudo leve que infla sozinho ao esquentar na reentrada (ou ao acionar o estágio). Recolhido protege só 20%: precisa abrir antes do pico de calor.' },
      { id: 'drill_reg', set: 'pioneiro', impactTol: 6, name: 'Perfurador de regolito', type: 'drill', w: 3, h: 4, dryMass: 260, cost: 2600, color: '#8a93a6', shape: 'rect', drillRate: 4, drillW: 150, stage: 99, desc: 'Pousado e em pé, perfura o solo e junta 4 kg/s de rocha (gasta 150 W). A rocha abastece funis de motor, a Refinaria e a venda ao Joaquim. Os projetos sobem em até 5 t.' },
      { id: 'isru', set: 'pioneiro', impactTol: 6, name: 'Refinaria ISRU', type: 'isru', w: 3, h: 4, dryMass: 340, cost: 3400, color: '#c9bba0', shape: 'rect', isruRate: 3, isruYield: 0.4, isruW: 400, stage: 99, desc: 'Pousada, refina a rocha da nave (3 kg/s, gasta 400 W) em combustível: 0,4 kg de combustível por kg de rocha, direto nos tanques. Combine com Perfurador ou Pata-Âncora.' },
      { id: 'winch', set: 'pioneiro', impactTol: 6, name: 'Guincho com cabo', type: 'claw', winch: true, w: 2, h: 2, dryMass: 140, cost: 3000, color: '#8a93a6', shape: 'rect', clawRange: 60, clawSpeed: 1.5, stage: 99, desc: 'Cabo com gancho: prende rover ou carga a até 60 m (velocidade relativa até 1,5 m/s) e puxa para perto. Botão Capturar/Soltar. Serve para montar bases.' },
      { id: 'rail', set: 'pioneiro', impactTol: 6, name: 'Lançador eletromagnético', type: 'rail', w: 2, h: 5, dryMass: 420, cost: 4200, color: '#9aa3b8', shape: 'rect', railDv: 1000, railMax: 3000, stage: 99, desc: 'Pousado em corpo sem atmosfera, com a bateria cheia (≥90%), lança a nave a 1 000 m/s sem gastar combustível. Só até 3 t. A bateria cai para 5%.' },
      { id: 'harpoon', set: 'saltador', impactTol: 4, name: 'Arpão de ancoragem', type: 'harpoon', w: 1, h: 2, dryMass: 60, cost: 1500, color: '#aab2c4', shape: 'rect', stage: 99, desc: 'Em luas minúsculas (raio até 30 km) prende um cabo no solo: perto do chão (até 500 m) e abaixo de 60 m/s a nave ancora sem motor. Botão Arpoar.' },
      { id: 'rotor', set: 'aereo', impactTol: 4, name: 'Rotor', type: 'rotor', w: 3, h: 1, dryMass: 180, cost: 2200, color: '#7e879b', shape: 'rect', rotorN: 14000, rotorW: 1200, stage: 99, desc: 'Levanta a nave em atmosfera densa (Nix, Titã, Terra) como um drone: empurra para cima conforme o GÁS e a densidade do ar. Gasta 1 200 W: limitado pela bateria.' },
      { id: 'scoop', set: 'gigantes', impactTol: 4, name: 'Coletor de gás', type: 'scoop', w: 2, h: 3, dryMass: 200, cost: 2800, color: '#6f8aa8', shape: 'rect', scoopRate: 0.012, stage: 99, desc: 'Em voo baixo e rápido (acima de 250 m/s) na atmosfera de um gigante gasoso (Jovo, Glacia), enche os tanques de combustível. O calor da passagem é por sua conta.' },
      { id: 'ant_mirror', contractOnly: true, impactTol: 4, name: 'Antena-espelho', type: 'antenna', shape: 'dish', w: 3, h: 2, dryMass: 90, cost: 2400, color: '#d6dbe6', antenna: 10000000, landedBoost: 4, drawW: 20, stage: 99, desc: 'Prato para crateras: pousada, apoia o espelho no relevo e o alcance sobe 4× (40 000 km). No ar vale 10 000 km. Peça exclusiva de contratos raros.' },
    ],
    designs: [
      { name: 'Foguete Alfa (2 estágios)', parts: [
        { pid: 'eng_hawk', x: -1, y: 0, stage: 1 },
        { pid: 'tank_l', x: -1, y: 1, stage: 99 },
        { pid: 'tank_l', x: -1, y: 5, stage: 99 },
        { pid: 'tank_l', x: -1, y: 9, stage: 99 },
        { pid: 'dec', x: -1, y: 13, stage: 2 },
        { pid: 'eng_vac', x: -1, y: 14, stage: 3 },
        { pid: 'tank_l', x: -1, y: 15, stage: 99 },
        { pid: 'pod', x: -1, y: 19, stage: 99 },
        { pid: 'solar', x: 1, y: 18, stage: 99 },
        { pid: 'fin', x: 1, y: 0, stage: 99 },
        { pid: 'fin', x: -2, y: 0, stage: 99 }
      ] },
      { name: 'Foguete Beta (boosters + paraquedas)', parts: [
        { pid: 'eng_hawk', x: -1, y: 0, stage: 1 },
        { pid: 'tank_l', x: -1, y: 1, stage: 99 },
        { pid: 'tank_l', x: -1, y: 5, stage: 99 },
        { pid: 'pod', x: -1, y: 9, stage: 99 },
        { pid: 'chute_l', x: -2, y: 11, stage: 3 },
        { pid: 'dec_r', x: 1, y: 2, stage: 2 },
        { pid: 'srb', x: 2, y: 1, stage: 1 },
        { pid: 'dec_r', x: -2, y: 2, stage: 2 },
        { pid: 'fin', x: 4, y: 1, stage: 99 },
        { pid: 'fin', x: -5, y: 1, stage: 99 },
        { pid: 'srb', x: -4, y: 1, stage: 1 }
      ] },
      { name: 'Relé / módulo de estação (antena + porta)', noAuto: true, parts: [
        { pid: 'eng_hawk', x: -1, y: 0, stage: 1 },
        { pid: 'tank_l', x: -1, y: 1, stage: 99 },
        { pid: 'tank_l', x: -1, y: 5, stage: 99 },
        { pid: 'tank_l', x: -1, y: 9, stage: 99 },
        { pid: 'dec', x: -1, y: 13, stage: 2 },
        { pid: 'eng_vac', x: -1, y: 14, stage: 2 },
        { pid: 'tank_l', x: -1, y: 15, stage: 99 },
        { pid: 'battery', x: -1, y: 19, stage: 99 },
        { pid: 'probe', x: -1, y: 20, stage: 99 },
        { pid: 'ant_l', x: 1, y: 16, rot: 3, stage: 99 }, // antena presa pela base, de lado no tanque (0.35.1: a antena não segura peça em cima)
        { pid: 'port', x: -1, y: 21, stage: 99 },
        { pid: 'solar', x: 1, y: 19, stage: 99 },
        { pid: 'fin', x: 1, y: 0, stage: 99 },
        { pid: 'fin', x: -2, y: 0, stage: 99 }
      ] }
    ],
    mods: []
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = DEFAULTS; else root.OF_DEFAULTS = DEFAULTS;
})(typeof window !== 'undefined' ? window : this);
