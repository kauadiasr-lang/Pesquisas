// Janela de transferência: queimando no instante da janela, o apoastro da órbita de transferência encosta na órbita da Luna e a nave chega perto dela
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg), T = w.bodies.terra, moon = w.bodies.luna;
const mkV = () => { const w = S.makeWorld(cfg), v = S.launch(w, { name: 'j', parts: [{ pid: 'probe', x: 0, y: 0, stage: 99 }, { pid: 'solar', x: 1, y: 0, stage: 99 }] });
  const r = T.radius + 2e5; v.landed = false; v.sas = 'off'; v.x = r; v.y = 0; v.vx = 0; v.vy = Math.sqrt(T.mu / r); v.age = 100; return [w, v]; };
const run = extra => { const [w, v] = mkV(), moon = w.bodies.luna, tw = S.transferWindow(w, v, moon); let t = 0; const tb = tw + extra;
  while (t < tb) { const dt = Math.min(5, tb - t); S.stepWorld(w, dt, { rot: 0 }); t += dt; }
  const r1 = Math.hypot(v.x, v.y), r2 = moon.orbit.a, sp = Math.hypot(v.vx, v.vy), dv = Math.sqrt(T.mu / r1) * (Math.sqrt(2 * r2 / (r1 + r2)) - 1);
  v.vx += v.vx / sp * dv; v.vy += v.vy / sp * dv; const tH = Math.PI * Math.sqrt(Math.pow((r1 + r2) / 2, 3) / T.mu); let minD = Infinity; t = 0;
  while (t < tH * 1.15) { S.stepWorld(w, 10, { rot: 0 }); t += 10; const m = S.bodyRel(w, moon, w.t); minD = Math.min(minD, Math.hypot(v.x - m.x, v.y - m.y)); }
  return [tw, minD, r2]; };
const [tw, dOk, r2] = run(0), [, dBad] = run(1500);
console.log('janela em', (tw / 3600).toFixed(2), 'h | distância mínima na janela', (dOk / 1000).toFixed(0), 'km | 25 min depois', (dBad / 1000).toFixed(0), 'km | raio da órbita da Luna', (r2 / 1000).toFixed(0), 'km');
const ok = tw >= 0 && dOk < 0.25 * r2 && dBad > dOk * 1.5;
console.log(ok ? 'OK   window' : 'FAIL window'); process.exit(ok ? 0 : 1);
