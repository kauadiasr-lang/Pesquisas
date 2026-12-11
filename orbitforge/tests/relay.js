// O exemplo "Relé / módulo de estação" chega à órbita baixa (piloto automático) com Δv de sobra para a Luna
const path = __dirname + '/../app/src/main/assets/www/';
const D = require(path + 'data.js'), S = require(path + 'sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg);
const des = D.designs.find(x => /Relé \/ módulo/.test(x.name));
let v = S.launch(w, des); S.stage(w, v); v.sas = 'hold'; v.throttle = 1;
const tankF = lo => v.parts.filter(p => p.def.type === 'tank' && (lo ? p.gy < 14 : p.gy >= 14)).reduce((s, p) => s + p.fuel, 0);
let phase = 'ascent', staged = false;
for (let i = 0; i < 600000 && !v.dead; i++) {
  const B = w.bodies[v.body], r = Math.hypot(v.x, v.y), a = r - B.radius, e = S.elements(w, v), radAng = Math.atan2(v.y, v.x) - Math.PI / 2, sp = S.surfaceSpeed(w, v);
  if (phase === 'ascent') {
    if (a < 800) { v.sas = 'hold'; v.holdAng = radAng; } else if (sp < 160 || a < 1000) { v.sas = 'hold'; v.holdAng = radAng - 0.35; } else v.sas = 'pro';
    v.throttle = (a < 35000 && sp > 400 + a * 0.03) ? 0.35 : 1;
    if (!staged && tankF(true) <= 1) { S.stage(w, v); staged = true; v = w.active; }
    if (e.bound && e.apAlt >= 110000) { v.throttle = 0; phase = 'coast'; }
  } else if (phase === 'coast') { v.sas = 'pro'; v.throttle = 0; if (a > 70000 && (v.x * v.vx + v.y * v.vy) / r < 15) phase = 'circ'; }
  else {
    const vr = (v.x * v.vx + v.y * v.vy) / r, pro = Math.atan2(-v.vx, v.vy), f = Math.max(0, Math.min(0.9, -vr / 60)), dd = Math.atan2(Math.sin(radAng - pro), Math.cos(radAng - pro));
    v.sas = 'hold'; v.holdAng = pro + f * dd; v.throttle = Math.min(1, Math.max(0.15, (95000 - e.peAlt) / 30000));
    if (e.peAlt > 90000) { v.throttle = 0; phase = 'done'; break; }
  }
  S.stepWorld(w, 0.02 * ((phase === 'coast' && a > 75000) ? 30 : 1), { rot: 0 });
}
const e = S.elements(w, v), rem = Math.round(S.currentDv(w, v) || 0);
const ok = phase === 'done' && !v.dead && e.peAlt > 85000 && rem > 2000;
console.log((ok ? 'OK   relay' : 'FAIL relay') + ' (pe ' + (e.peAlt / 1000).toFixed(0) + ' km, ap ' + (e.apAlt / 1000).toFixed(0) + ' km, Δv restante ' + rem + ' m/s)');
process.exit(ok ? 0 : 1);
