// Ciclo dia/noite: a direção do Sol vem da órbita real (Terra gira em torno de Solis)
const Sim = require('../app/src/main/assets/www/sim.js'), D = require('../app/src/main/assets/www/data.js');
let bad = 0; const chk = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const w = Sim.makeWorld(Sim.buildConfig(D, []));
const dif = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const T = w.bodies.terra, ts = Sim.bodyRel(w, T, 0);
chk(dif(Sim.sunAngleAt(w, 'terra', 0), Math.atan2(-ts.y, -ts.x)) < 1e-9, 'Sol aponta de Terra para Solis');
chk(dif(Sim.sunAngleAt(w, 'luna', 0), Sim.sunAngleAt(w, 'terra', 0)) < 0.01, 'Luna vê o Sol quase como Terra (órbita lunar é minúscula)');
const year = 2 * Math.PI / T.n;
chk(dif(Sim.sunAngleAt(w, 'terra', year / 2), Sim.sunAngleAt(w, 'terra', 0)) > 3, 'meio ano depois o Sol está do lado oposto');
chk(dif(Sim.sunAngleAt(w, 'terra', year), Sim.sunAngleAt(w, 'terra', 0)) < 1e-6, 'um ano fecha o ciclo');
chk(dif(Sim.sunAngleAt(w, 'vulc', 0), Sim.sunAngleAt(w, 'terra', 0)) > 0.01, 'planetas diferentes veem o Sol em ângulos diferentes');
// fases da Lua: nova quando Luna está na direção do Sol, cheia no oposto
const L = w.bodies.luna; let seen = new Set();
for (let t = 0; t < 2 * Math.PI / L.n; t += 2 * Math.PI / L.n / 16) {
  const r = Sim.bodyRel(w, L, t), s = Sim.sunAngleAt(w, 'terra', t);
  seen.add(Math.round(((1 + (Math.cos(s) * -r.x + Math.sin(s) * -r.y) / Math.hypot(r.x, r.y)) / 2) * 4));
}
chk(seen.size >= 4, 'a Lua passa por todas as fases (' + [...seen].sort() + ')');
console.log(bad ? 'FALHOU' : 'OK'); process.exit(bad ? 1 : 0);
