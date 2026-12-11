// Degraus de largura: tanque estreito sobre largo tem mais arrasto que com adaptador cônico; sem degrau, stepW=0
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg);
const mk = (list) => { let y = 0; const parts = []; for (const [pid, h] of list) { parts.push({ pid, x: 0, y, stage: 99 }); y += h; } return S.launch(w, { name: 't', parts }); };
const noStep = mk([['tank_s', 2], ['tank_s', 2], ['pod', 2]]);
const step = mk([['tank_w', 4], ['tank_s', 2], ['pod', 2]]);
const tapered = mk([['tank_w', 4], ['adapter', 2], ['tank_s', 2], ['pod', 2]]);
console.log('stepW sem degrau', noStep.stepW, '| degrau', step.stepW, '| adaptador', tapered.stepW);
const ok = noStep.stepW === 0 && step.stepW >= 1.5 && tapered.stepW < 0.3;
console.log(ok ? 'OK   steps' : 'FAIL steps'); process.exit(ok ? 0 : 1);
