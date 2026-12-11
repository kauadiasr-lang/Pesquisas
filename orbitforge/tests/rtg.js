// RTG gera energia sem sol: bateria não descarrega sob consumo pequeno
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
function run(withRtg) {
  const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg);
  const parts = [{ pid: 'pod', x: 0, y: 0, stage: 99 }, { pid: 'tank_s', x: 0, y: 2, stage: 99 }]; if (withRtg) parts.push({ pid: 'rtg', x: 2, y: 0, stage: 99 });
  const v = S.launch(w, { name: 't', parts }); const B = w.bodies[w.rootId], R = B.radius + 3e5, vc = Math.sqrt(B.mu / R);
  v.landed = false; v.ang = 0; v.angVel = 0; v.x = 0; v.y = R; v.vx = -vc; v.vy = 0; v.sas = 'off';
  const c0 = v.charge; for (let i = 0; i < 2000; i++) S.stepWorld(w, 0.5, { rot: 0 });
  return { c0, c1: v.charge, gen: v.genW };
}
const a = run(true), b = run(false); console.log('com RTG', a, 'sem', b);
const ok = a.gen === 110 && a.c1 >= b.c1 - 1e-9 && (a.c1 - b.c1 > 0.5 || a.c1 >= a.c0 - 1e-6);
console.log(ok ? 'OK   rtg' : 'FAIL rtg'); process.exit(ok ? 0 : 1);
