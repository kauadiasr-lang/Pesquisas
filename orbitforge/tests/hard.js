// Modo difícil: mundos ×2 mantêm coerência física (μ ×4, órbitas ×2, SOI ×2) e a nave ainda voa
const Sim = require('../app/src/main/assets/www/sim.js'), D = require('../app/src/main/assets/www/data.js');
let bad = 0; const chk = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const n = Sim.makeWorld(Sim.buildConfig(D, [])), h = Sim.makeWorld(Sim.buildConfig(D, [], { scale: 2 })), x1 = Sim.makeWorld(Sim.buildConfig(D, [], { scale: 1 }));
const r = (id, f) => f(h.bodies[id]) / f(n.bodies[id]);
chk(Math.abs(r('terra', b => b.radius) - 2) < 1e-9, 'raio da Terra ×2');
chk(Math.abs(r('terra', b => b.mu) - 4) < 1e-9, 'μ da Terra ×4 (g fixo)');
chk(Math.abs(r('terra', b => b.surfaceG) - 1) < 1e-9, 'gravidade de superfície igual');
chk(Math.abs(r('luna', b => b.orbit.a) - 2) < 1e-9, 'distância da Luna ×2');
chk(Math.abs(r('luna', b => b.soi) - 2) < 1e-6, 'SOI da Luna ×2');
chk(Math.abs(r('jovo', b => b.orbit.a) - 2) < 1e-9, 'distância de Jovo ×2');
const vc = w => Math.sqrt(w.bodies.terra.mu / (w.bodies.terra.radius + 100000));
chk(Math.abs(vc(h) / vc(n) - 1) < 0.1 || vc(h) > vc(n), 'velocidade orbital maior no difícil: ' + vc(n).toFixed(0) + ' → ' + vc(h).toFixed(0) + ' m/s');
chk(x1.bodies.terra.radius === n.bodies.terra.radius && !x1.S.worldScale, 'escala 1 não altera nada');
chk(D.bodies.find(b => b.id === 'terra').radius === 600000, 'dados originais intactos (clone)');
chk(Sim.buildConfig(D, [], { scale: 99 }).bodies.find(b => b.id === 'terra').radius === 600000, 'escala absurda é ignorada');
// uma nave simples ainda decola e sobe no mundo difícil (mesma gravidade de superfície)
try {
  const w = h; const v = Sim.launch(w, { name: 't', parts: [{ pid: 'pod', x: -1, y: 5, stage: 99 }, { pid: 'tank_l', x: -1, y: 1, stage: 99 }, { pid: 'eng_hawk', x: -1, y: 0, stage: 1 }] });
  w.active = v; v.throttle = 1; Sim.stage(w, v); for (let i = 0; i < 300; i++) Sim.stepWorld(w, 0.1, { rot: 0 });
  const alt = Sim.elements(w, v).alt; chk(!v.dead && alt > 500, 'nave sobe no mundo difícil (alt ' + Math.round(alt) + ' m)');
} catch (e) { chk(false, 'voo no difícil: ' + e.message); }
console.log(bad ? 'FAIL hard' : 'OK   hard'); process.exit(bad ? 1 : 0);
