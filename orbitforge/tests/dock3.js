// Depois de acoplar, o motor de uma metade usa o combustível da outra (tanques ligados pela porta)
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg);
const V = S.launch(w, { name: 'Duo', parts: [{ pid: 'eng_vac', x: 0, y: 0, stage: 1 }, { pid: 'tank_l', x: 0, y: 1, stage: 99 }, { pid: 'port', x: 0, y: 5, stage: 99 }, { pid: 'port', x: 0, y: 6, stage: 99 }, { pid: 'tank_l', x: 0, y: 7, stage: 99 }, { pid: 'pod', x: 0, y: 11, stage: 99 }] });
const r0 = w.bodies[w.rootId].radius + 300000, vc = Math.sqrt(w.bodies[w.rootId].mu / r0);
V.landed = false; V.ang = 0; V.angVel = 0; V.sas = 'off'; V.x = 0; V.y = r0; V.vx = -vc; V.vy = 0;
S.stage(w, V); V.throttle = 0;
const un = S.undock(w, V), K = w.vessels.find(v => v !== V && !v.dead);
if (!un || !K) { console.log('FAIL dock3 undock'); process.exit(1); }
const A = V.parts.some(p => p.def.type === 'engine') ? V : K, B = A === V ? K : V;
for (const p of A.parts) if (p.def.type === 'tank') p.fuel = 0; // motor sem combustível próprio
K.x = V.x; K.y = V.y; K.vx = V.vx; K.vy = V.vy - 0.4; K.ang = V.ang; K.angVel = V.angVel;
let r = null; for (let i = 0; i < 4000 && !r; i++) { S.stepWorld(w, 0.05, { rot: 0 }); if (S.dockCandidate(w, V)) { const d = S.dock(w, V); if (d.ok) r = d; } }
if (!r) { console.log('FAIL dock3 não reacoplou'); process.exit(1); }
const N = r.vessel; w.active = N; N.sas = 'off';
const fb = () => N.parts.filter(p => p.def.type === 'tank').reduce((s, p) => s + p.fuel, 0), f0 = fb();
N.throttle = 1; for (let i = 0; i < 100; i++) S.stepWorld(w, 0.05, { rot: 0 });
const used0 = 0; const used = f0 - fb(), thrust = N.thrustN;
console.log(N.parts.map(p=>p.def.id+':'+p.gx+','+p.gy+','+p.w+'x'+p.h+(p.docked?'D':'')).join(' '));
console.log('eng', N.parts.filter(p=>p.def.type==='engine').map(p=>[p.active,p.fired,(p.feed||[]).length]), 'tanks', N.parts.filter(p=>p.def.type==='tank').map(p=>p.fuel|0), 'thr', N.throttle);
console.log('combustível usado', used.toFixed(1), 'kg; empuxo', thrust.toFixed(0), 'N');
const ok = used > 1 && thrust > 0; console.log(ok ? 'OK   dock3' : 'FAIL dock3'); process.exit(ok ? 0 : 1);
