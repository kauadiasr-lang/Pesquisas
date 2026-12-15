// Revisão de física: a troca de referencial na fronteira da SOI é contínua (posição/velocidade absolutas não "saltam" ~ v_corpo·dt) e a energia elétrica não é duplicada ao separar.
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []); let ok = true; const check = (c, m) => { if (!c) ok = false; console.log((c ? 'PASS ' : 'FAIL ') + m); };
for (const dtTot of [0.5, 2, 20]) {
  const w = S.makeWorld(cfg), T = w.bodies.terra, L = w.bodies.luna, v = S.launch(w, { name: 's', parts: [{ pid: 'probe', x: 0, y: 0, stage: 99 }, { pid: 'solar', x: 1, y: 0, stage: 99 }] });
  v.landed = false; v.sas = 'off'; v.age = 100;
  const m = t => { const a = L.orbit.a, th = (L.orbit.phase || 0) + L.n * t; return { x: a * Math.cos(th), y: a * Math.sin(th), vx: -a * L.n * Math.sin(th), vy: a * L.n * Math.cos(th) }; };
  const m0 = m(0), d = L.soi * 1.02, ux = m0.x / Math.hypot(m0.x, m0.y), uy = m0.y / Math.hypot(m0.x, m0.y);
  v.x = m0.x - ux * d; v.y = m0.y - uy * d; v.vx = m0.vx + ux * 300; v.vy = m0.vy + uy * 300;
  const abs = () => { if (v.body === 'terra') return [v.x, v.y, v.vx, v.vy]; const s = m(w.t); return [v.x + s.x, v.y + s.y, v.vx + s.vx, v.vy + s.vy]; };
  let prev = abs(), jump = null;
  for (let i = 0; i < 4000 && !jump; i++) { S.stepWorld(w, dtTot, { rot: 0 }); const a = abs(); if (v.body !== 'terra') { jump = { dpos: Math.hypot(a[0] - prev[0], a[1] - prev[1]), expect: Math.hypot(prev[2], prev[3]) * dtTot }; break; } prev = abs(); }
  check(jump && Math.abs(jump.dpos - jump.expect) < 0.01 * jump.expect + 1, 'SOI da Luna, passo ' + dtTot + ' s: salto de posição ' + (jump ? jump.dpos.toFixed(1) : '?') + ' m ≈ movimento natural ' + (jump ? jump.expect.toFixed(1) : '?') + ' m');
}
{ const w = S.makeWorld(cfg), T = w.bodies.terra, v = S.launch(w, { name: 't', parts: [{ pid: 'pod', x: -1, y: 0, stage: 99 }, { pid: 'dec', x: -1, y: 2, stage: 1 }, { pid: 'pod_flat', x: -1, y: 3, stage: 99 }, { pid: 'tank_s', x: -1, y: 5, stage: 99 }] });
  v.landed = false; v.sas = 'off'; v.age = 100; v.x = T.radius + 4e5; v.y = 0; v.vx = 0; v.vy = Math.sqrt(T.mu / v.x); v.charge = 300;
  S.stage(w, v); const tot = w.vessels.reduce((s, a) => s + a.charge, 0);
  check(Math.abs(tot - 300) < 1e-6, 'separação conserva a carga elétrica (300 Wh → ' + tot.toFixed(2) + ' Wh)'); }
process.exit(ok ? 0 : 1);
