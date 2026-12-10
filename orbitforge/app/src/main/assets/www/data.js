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
      sunAngle: 0.6,          // direção do Sol (rad) no referencial do mundo
      warp: [1, 2, 5, 10, 50, 100, 1000, 10000, 100000],
      maxVessels: 12,
      fuelOrder: 'bottom',   // 'bottom' esvazia tanques de baixo primeiro; 'top' o contrário
      cellPx: 26,             // tamanho de uma célula no editor (px)
      theme: { bg: '#04060e', ui: '#8fb8ff', accent: '#ffb347', good: '#5be37d', bad: '#ff5d6c', ground: '#3b5a3a', trail: '#7fb2ff' }
    },
    bodies: [
      { id: 'terra', name: 'Terra', parent: null, radius: 600000, surfaceG: 9.8, rotPeriod: 21600,
        atmo: { height: 45000, density0: 1.2, scaleHeight: 7000 },
        colors: { ground: '#3d6b3a', ground2: '#2d4f2c', sky: '#4aa3ff', atmo: '#7ec8ff' }, soi: 0, orbit: null },
      { id: 'luna', name: 'Luna', parent: 'terra', radius: 170000, surfaceG: 1.62, rotPeriod: 0,
        atmo: { height: 0, density0: 0, scaleHeight: 1 },
        colors: { ground: '#8d8d93', ground2: '#6f6f76', sky: '#000000', atmo: '#000000' },
        orbit: { a: 15000000, phase: 1.2 } }
    ],
    parts: [
      { id: 'pod', name: 'Cápsula', type: 'pod', w: 2, h: 2, dryMass: 800, cost: 1500, color: '#d9dfec', shape: 'cone',
        torque: 4000, battery: 400, drawW: 25, torqueW: 120, heatTol: 1700, stage: 99, desc: 'Controle, bateria e rodas de reação.' },
      { id: 'tank_s', name: 'Tanque pequeno', type: 'tank', w: 2, h: 2, dryMass: 150, fuel: 1100, cost: 300, color: '#e8eaf0', shape: 'rect', stage: 99 },
      { id: 'tank_l', name: 'Tanque grande', type: 'tank', w: 2, h: 4, dryMass: 280, fuel: 2600, cost: 600, color: '#f0f0f0', shape: 'rect', stage: 99 },
      { id: 'tank_w', name: 'Tanque largo', type: 'tank', w: 4, h: 4, dryMass: 700, fuel: 6000, cost: 1100, color: '#dde3ee', shape: 'rect', stage: 99 },
      { id: 'eng_hawk', name: 'Motor Hawk', type: 'engine', w: 2, h: 1, dryMass: 400, thrust: 160000, ispSL: 240, ispVac: 290, cost: 900,
        color: '#7d8597', shape: 'trap', throttleable: true, stage: 0, desc: 'Motor líquido de uso geral.' },
      { id: 'eng_vac', name: 'Motor Vácuo', type: 'engine', w: 2, h: 1, dryMass: 250, thrust: 45000, ispSL: 120, ispVac: 380, cost: 1400,
        color: '#9a8f6d', shape: 'trap', throttleable: true, stage: 1, desc: 'Eficiente no vácuo, fraco na atmosfera.' },
      { id: 'srb', name: 'Booster sólido', type: 'srb', w: 2, h: 4, dryMass: 300, fuel: 3200, thrust: 180000, ispSL: 190, ispVac: 215, cost: 500,
        color: '#c8553d', shape: 'rect', throttleable: false, stage: 0, desc: 'Empuxo fixo; queima até acabar.' },
      { id: 'dec', name: 'Desacoplador', type: 'decoupler', w: 2, h: 1, dryMass: 60, cost: 100, color: '#555b6b', shape: 'rect', stage: 1, push: 2.5 },
      { id: 'cone', name: 'Cone', type: 'aero', w: 2, h: 2, dryMass: 60, cost: 80, color: '#cfd5e6', shape: 'cone', cdMul: 0.55, stage: 99 },
      { id: 'solar', name: 'Painel solar', type: 'solar', w: 3, h: 1, dryMass: 40, cost: 250, color: '#2a4d9b', shape: 'rect', watts: 260, stage: 99 },
      { id: 'battery', name: 'Bateria', type: 'battery', w: 2, h: 1, dryMass: 90, cost: 150, color: '#35c46a', shape: 'rect', battery: 900, stage: 99 },
      { id: 'chute', name: 'Paraquedas', type: 'chute', w: 2, h: 1, dryMass: 70, cost: 200, color: '#ff8c42', shape: 'rect', chuteArea: 160, deployAlt: 6000, stage: 2 },
      { id: 'shield', name: 'Escudo térmico', type: 'shield', w: 2, h: 1, dryMass: 200, cost: 350, color: '#6b4f3a', shape: 'trap', heatResist: 0.9, stage: 99 }
    ],
    designs: [
      { name: 'Foguete Alfa (2 estágios)', parts: [
        { pid: 'eng_hawk', x: -1, y: 0, stage: 1 },
        { pid: 'tank_l', x: -1, y: 1, stage: 99 },
        { pid: 'tank_l', x: -1, y: 5, stage: 99 },
        { pid: 'dec', x: -1, y: 9, stage: 2 },
        { pid: 'eng_vac', x: -1, y: 10, stage: 3 },
        { pid: 'tank_s', x: -1, y: 11, stage: 99 },
        { pid: 'pod', x: -1, y: 13, stage: 99 },
        { pid: 'solar', x: 1, y: 12, stage: 99 }
      ] }
    ],
    mods: []
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = DEFAULTS; else root.OF_DEFAULTS = DEFAULTS;
})(typeof window !== 'undefined' ? window : this);
