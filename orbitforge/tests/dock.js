// Acoplamento: junta duas naves com portas, conserva momento e permite desacoplar
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg);
const A = S.launch(w, { name: 'A', parts: [{ pid: 'pod', x: 0, y: 0, stage: 99 }, { pid: 'tank_l', x: 0, y: 2, stage: 99 }, { pid: 'port', x: 0, y: 6, stage: 99 }] });
const B = S.launch(w, { name: 'B', parts: [{ pid: 'port', x: 0, y: 0, stage: 99 }, { pid: 'tank_l', x: 0, y: 1, stage: 99 }, { pid: 'probe', x: 0.5, y: 5, stage: 99 }] });
const Bd = S.launch; // B launched last → active; coloca ambas em órbita baixa circular
const R = w.bodies[w.rootId].radius, r0 = R + 300000, vc = Math.sqrt(w.bodies[w.rootId].mu / r0);
for (const v of [A, B]) { v.landed = false; v.ang = 0; v.angVel = 0; v.sas = 'off'; v.throttle = 0; v.x = 0; v.y = r0; v.vx = -vc; v.vy = 0; }
// B 40 m acima de A (mesma orientação) e se aproximando a 0,5 m/s
B.y = r0 + 40 + 0; B.vy = -0.5; A.y = r0; A.ang = 0; B.ang = 0; B.x = 0.3;
w.active = A;
const m0 = A.m + B.m, n0 = A.parts.length + B.parts.length;
let got = null;
for (let i = 0; i < 4000 && !got; i++) { S.stepWorld(w, 0.05, { rot: 0 }); if (S.dockCandidate(w, A) && Math.hypot(B.x - A.x, B.y - A.y) < 20) { const r = S.dock(w, A); if (r.ok) got = r; else { console.log(r.msg); break; } } }
if (!got) { console.log('FAIL não acoplou', Math.hypot(B.x - A.x, B.y - A.y)); process.exit(1); }
const V = got.vessel;
const okm = Math.abs(V.m - m0) < 1e-6 && V.parts.length === n0 && w.vessels.filter(v => !v.dead).length === 1 && w.active === V;
for (let i = 0; i < 400; i++) S.stepWorld(w, 0.05, { rot: 0 });
const alive = !V.dead;
const un = S.undock(w, V);
const n = w.vessels.filter(v => !v.dead).length;
console.log('massa', V.m.toFixed(0), '/', m0.toFixed(0), 'peças', V.parts.length, 'vivo', alive, 'undock', un, 'naves após', n);
const ok = okm && alive && un && n === 2;
console.log(ok ? 'OK   dock' : 'FAIL dock'); process.exit(ok ? 0 : 1);
