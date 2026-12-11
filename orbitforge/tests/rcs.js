// RCS: gira sem energia elétrica, gastando combustível dos tanques
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
function run(withRcs, hasPower, rot = 1) {
  const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg);
  const parts = [{ pid: 'tank_l', x: 0, y: 0, stage: 99 }, { pid: 'pod', x: 0, y: 4, stage: 99 }];
  if (withRcs) parts.push({ pid: 'rcs', x: 2, y: 4, stage: 99 });
  const v = S.launch(w, { name: 't', parts });
  v.x = 0; v.y = (cfg.bodies.find&&cfg.bodies.find(b=>b.id===w.rootId)||cfg.bodies[w.rootId]||D.bodies[0]).radius + 1e6; v.vx = 0; v.vy = 0; v.landed = false; v.sas = 'off';
  const fuel = () => v.parts.filter(p => p.def.type === 'tank').reduce((a, p) => a + p.fuel, 0), f0 = fuel();
  for (let i = 0; i < 100; i++) { v.charge = hasPower ? v.batCap : 0; S.stepWorld(w, 0.05, { rot }); }
  return { av: Math.abs(v.angVel), burned: f0 - fuel() };
}
const a = run(true, false), b = run(false, false), c = run(true, true, 0.3);
console.log('com RCS sem energia', a, '| sem RCS sem energia', b, '| energia+manche suave', c);
const ok = a.av > 0.01 && b.av < 1e-6 && a.burned > 0.05 && c.burned < 1e-6;
// translação linear por RCS (sem motor): empurra para frente e gasta combustível (comparado a um controle sem empuxo)
{
  const run2 = ty => {
    const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg);
    const v = S.launch(w, { name: 't', parts: [{ pid: 'tank_l', x: 0, y: 0, stage: 99 }, { pid: 'pod', x: 0, y: 4, stage: 99 }, { pid: 'rcs', x: 2, y: 4, stage: 99 }] });
    const B = w.bodies[w.rootId], R = B.radius + 3e5, vc = Math.sqrt(B.mu / R);
    v.landed = false; v.ang = 0; v.angVel = 0; v.sas = 'off'; v.x = 0; v.y = R; v.vx = -vc; v.vy = 0;
    const fuel = () => v.parts.filter(p => p.def.type === 'tank').reduce((a, p) => a + p.fuel, 0), f0 = fuel();
    for (let i = 0; i < 100; i++) S.stepWorld(w, 0.05, { rot: 0, ty });
    return { vy: v.vy, used: f0 - fuel() };
  };
  const a = run2(1), b = run2(0), dv = a.vy - b.vy;
  console.log('RCS linear: Δv frente', dv.toFixed(2), 'm/s, combustível', a.used.toFixed(2), 'kg (controle', b.used.toFixed(2) + ')');
  if (!(dv > 0.5 && a.used > 0.01 && b.used < 1e-6)) { console.log('FAIL rcs linear'); process.exit(1); }
}
console.log(ok ? 'OK   rcs' : 'FAIL rcs'); process.exit(ok ? 0 : 1);
