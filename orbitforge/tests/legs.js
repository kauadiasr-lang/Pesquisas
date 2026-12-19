// Pouso com e sem pernas: 10 m/s vertical (crashSpeed padrão = 8)
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
function run(design, vy) {
  const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg);
  const v = S.launch(w, design), R = w.bodies.terra.radius; S.setLegs(w, v, true); // 0.33.9: as pernas só abrem pelo botão
  v.landed = false; v.surf = 0; v.x = 0; v.y = R + 3; v.vx = -w.bodies.terra.omega * v.y; v.vy = -(vy || 10); v.ang = 0; v.angVel = 0;
  for (let i = 0; i < 400 && !v.dead && !v.landed; i++) S.stepWorld(w, 0.02, { rot: 0 });
  return { dead: v.dead, landed: v.landed, bonus: v.legBonus, reason: v.reason, parts: v.parts.length, events: w.events.filter(e => e.kind === 'warn').map(e => e.msg).join(';') };
}
const base = [{ pid: 'tank_s', x: -1, y: 0, stage: 99 }, { pid: 'pod', x: -1, y: 2, stage: 99 }];
const a = run({ name: 'sem', parts: base }), b = run({ name: 'com', parts: base.concat([{ pid: 'leg', x: -2, y: 0, stage: 99 }, { pid: 'leg', x: 1, y: 0, stage: 99 }]) });
const c = run({ name: 'sem', parts: base }, 25), d = run({ name: 'com', parts: base.concat([{ pid: 'leg', x: -2, y: 0, stage: 99 }, { pid: 'leg', x: 1, y: 0, stage: 99 }]) }, 14);
console.log('sem pernas 10 m/s:', JSON.stringify(a)); console.log('com pernas 10 m/s:', JSON.stringify(b)); console.log('sem pernas 25 m/s:', JSON.stringify(c)); console.log('com pernas 14 m/s:', JSON.stringify(d));
const ok = a.parts < 2 && !!a.events && b.landed && !b.dead && b.parts === 4 && b.bonus === 8 && c.dead && d.parts >= 2;
console.log(ok ? 'PASS pernas absorvem impacto; sem pernas quebram peças; impacto extremo destrói' : 'FAIL pernas'); process.exit(ok ? 0 : 1);
