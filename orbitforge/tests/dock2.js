// Projeto com duas portas encostadas: desacopla em voo e reacopla
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg);
const V = S.launch(w, { name: 'Duo', parts: [{ pid: 'pod', x: 0, y: 0, stage: 99 }, { pid: 'tank_l', x: 0, y: 2, stage: 99 }, { pid: 'port', x: 0, y: 6, stage: 99 }, { pid: 'port', x: 0, y: 7, stage: 99 }, { pid: 'tank_l', x: 0, y: 8, stage: 99 }, { pid: 'probe', x: 0.5, y: 12, stage: 99 }] });
const r0 = w.bodies[w.rootId].radius + 300000, vc = Math.sqrt(w.bodies[w.rootId].mu / r0);
V.landed = false; V.ang = 0; V.angVel = 0; V.sas = 'off'; V.x = 0; V.y = r0; V.vx = -vc; V.vy = 0;
const n0 = V.parts.length, m0 = V.m;
const un = S.undock(w, V); const kids = w.vessels.filter(v => v !== V && !v.dead);
console.log('undock', un, 'filhos', kids.length);
if (!un || kids.length !== 1) { console.log('FAIL dock2'); process.exit(1); }
const K = kids[0]; // afasta devagar e volta
K.vy += 0.8; K.sas = 'off'; K.x = V.x; 
for (let i = 0; i < 200; i++) S.stepWorld(w, 0.05, { rot: 0 });
const sep = Math.hypot(K.x - V.x, K.y - V.y);
K.vx = V.vx; K.vy = V.vy - 0.5; K.ang = V.ang; K.angVel = V.angVel; // aproximação lenta, alinhada
let r = null;
for (let i = 0; i < 3000 && !r; i++) { S.stepWorld(w, 0.05, { rot: 0 }); if (S.dockCandidate(w, V)) { const d = S.dock(w, V); if (d.ok) r = d; else { console.log(d.msg); break; } } }
const ok = r && r.vessel.parts.length === n0 && Math.abs(r.vessel.m - m0) < 1e-3;
console.log('separou a', sep.toFixed(1), 'm; reacoplou', !!r, r && r.vessel.parts.length, n0);
console.log(ok ? 'OK   dock2' : 'FAIL dock2'); process.exit(ok ? 0 : 1);
