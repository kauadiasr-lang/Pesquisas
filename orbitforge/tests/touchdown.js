// Pouso sem "teleporte" lateral: no passo do toque a nave não pode saltar para o lado em relação ao chão.
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []); let ok = true; const check = (c, m) => { if (!c) ok = false; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const caps = [{ pid: 'tank_s', x: -1, y: 0, stage: 99 }, { pid: 'pod', x: -1, y: 2, stage: 99 }, { pid: 'chute', x: -1, y: 4, stage: 1 }];
function touch(parts, ang0, dt) {
  const w = S.makeWorld(cfg), v = S.launch(w, { name: 't', parts }), T = w.bodies.terra, ph = () => Math.atan2(v.y, v.x) - T.omega * w.t;
  v.landed = false; v.x = T.radius + 20000; v.y = 0; v.vx = -100; v.vy = 0; v.ang = ang0; v.age = 10; v.sas = 'off'; S.stage(w, v);
  for (let i = 0; i < 400000 && !v.dead; i++) { const p0 = ph(), was = v.landed; S.stepWorld(w, dt, { rot: 0 }); if (v.landed && !was) return { lat: Math.abs((ph() - p0) * T.radius), dead: v.dead }; }
  return { lat: NaN, dead: v.dead };
}
for (const dt of [1 / 60, 0.05, 0.2]) for (const [n, p, a] of [['cápsula', caps, 0], ['Beta', D.designs[1].parts, -Math.PI / 2]]) {
  const r = touch(p, a, dt); console.log(n, 'dt', dt.toFixed(3), JSON.stringify(r));
  check(!r.dead && r.lat < 0.4 + 12 * dt, n + ' dt=' + dt.toFixed(3) + ': salto lateral no toque ' + r.lat.toFixed(2) + ' m');
}
process.exit(ok ? 0 : 1);
