// Booster sólido + desacoplador radial: após acionar, boosters saem pelos lados e a nave principal segue; motor girado empurra de lado
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []);
// 1) radial
let w = S.makeWorld(cfg);
const design = { name: 't', parts: [
  { pid: 'eng_hawk', x: -1, y: 0, stage: 0 }, { pid: 'tank_l', x: -1, y: 1, stage: 99 }, { pid: 'pod', x: -1, y: 5, stage: 99 },
  { pid: 'dec_r', x: 1, y: 1, stage: 2 }, { pid: 'srb', x: 2, y: 1, stage: 1 },
  { pid: 'dec_r', x: -2, y: 1, stage: 2 }, { pid: 'srb', x: -4, y: 1, stage: 1 } ] };
const v = S.launch(w, design);
const n0 = v.parts.length;
S.stage(w, v); S.stage(w, v);
for (let t = 0; t < 120; t++) S.stepWorld(w, 0.05, { rot: 0 });
const before = w.vessels.length; S.stage(w, v);
for (let t = 0; t < 40; t++) S.stepWorld(w, 0.05, { rot: 0 });
const main = w.active, kids = w.vessels.filter(x => x !== main);
const names = k => k.parts.map(p => p.def.id).join(',');
console.log('antes', before, 'depois', w.vessels.length, 'principal:', names(main)); kids.forEach(k => console.log(' filho:', names(k), 'dx', (k.x - main.x).toFixed(1)));
const sides = kids.filter(k => k.parts.some(p => p.def.id === 'srb'));
const okR = before === 1 && sides.length === 2 && names(main).includes('pod') && !names(main).includes('srb') && sides.some(k => k.x - main.x > 1) && sides.some(k => k.x - main.x < -1);
// 2) motor girado: íon virado para o lado empurra lateralmente
w = S.makeWorld(cfg);
const v2 = S.launch(w, { name: 'r', parts: [{ pid: 'tank_s', x: -1, y: 0, stage: 99 }, { pid: 'pod', x: -1, y: 2, stage: 99 }, { pid: 'eng_ion', x: 1, y: 1, rot: 1, stage: 0 }] });
const es = S.instParts(w, { parts: [{ pid: 'eng_ion', x: 0, y: 0, rot: 1 }] })[0];
console.log('rot ok', es.w, es.h, es.def.w, es.def.h);
// motor girado 90° (aponta para a esquerda do foguete) empurra a nave para a direita
{ const w2 = S.makeWorld(cfg), T = w2.bodies.terra, r = T.radius + 400000;
  const v3 = S.launch(w2, { name: 'r', parts: [{ pid: 'tank_s', x: -1, y: 0, stage: 99 }, { pid: 'pod', x: -1, y: 2, stage: 99 }, { pid: 'eng_ion', x: 1, y: 1, rot: 1, stage: 0 }, ] });
  v3.landed = false; v3.x = r; v3.y = 0; v3.vx = 0; v3.vy = Math.sqrt(T.mu / r); v3.ang = 0; v3.angVel = 0; v3.sas = 'off';
  S.stage(w2, v3); v3.throttle = 1; const vx0 = v3.vx; for (let i = 0; i < 40; i++) S.stepWorld(w2, 0.1, { rot: 0 });
  console.log('Δvx com motores girados:', (v3.vx - vx0).toFixed(3), 'angVel', v3.angVel.toFixed(4), 'thrust', v3.thrustN);
  global.okRot = v3.thrustN > 0 && (v3.vx - vx0) < -0.01; }
console.log(okR && okRot ? 'PASS desacoplador radial separa boosters e motor girado empurra de lado' : 'FAIL radial/rot ' + okR + ' ' + okRot); process.exit(okR && okRot ? 0 : 1);
