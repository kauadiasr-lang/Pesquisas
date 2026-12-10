// Pouso com e sem pernas: 10 m/s vertical (crashSpeed padrão = 8)
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
function run(design) {
  const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg);
  const v = S.launch(w, design), R = w.bodies.terra.radius;
  v.landed = false; v.surf = 0; v.x = 0; v.y = R + 3; v.vx = -w.bodies.terra.omega * v.y; v.vy = -10; v.ang = 0; v.angVel = 0;
  for (let i = 0; i < 400 && !v.dead && !v.landed; i++) S.stepWorld(w, 0.02, { rot: 0 });
  return { dead: v.dead, landed: v.landed, bonus: v.legBonus, reason: v.reason };
}
const base = [{ pid: 'tank_s', x: -1, y: 0, stage: 99 }, { pid: 'pod', x: -1, y: 2, stage: 99 }];
const a = run({ name: 'sem', parts: base });
const b = run({ name: 'com', parts: base.concat([{ pid: 'leg', x: -2, y: 0, stage: 99 }, { pid: 'leg', x: 1, y: 0, stage: 99 }]) });
console.log('sem pernas:', JSON.stringify(a)); console.log('com pernas:', JSON.stringify(b));
const ok = a.dead && b.landed && !b.dead && b.bonus === 8;
console.log(ok ? 'PASS pernas absorvem impacto' : 'FAIL pernas'); process.exit(ok ? 0 : 1);
