// Motor ainda apagado de uma nave acoplada continua com estágio e pode ser aceso depois
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg);
const V = S.launch(w, { name: 'Duo', parts: [{ pid: 'eng_vac', x: 0, y: 0, stage: 1 }, { pid: 'tank_l', x: 0, y: 1, stage: 99 }, { pid: 'port', x: 0, y: 5, stage: 99 }, { pid: 'port', x: 0, y: 6, stage: 99 }, { pid: 'tank_l', x: 0, y: 7, stage: 99 }, { pid: 'pod', x: 0, y: 11, stage: 99 }] /* motor embaixo do tanque: o bocal não prende em nada (0.35.1) */ });
const r0 = w.bodies[w.rootId].radius + 300000, vc = Math.sqrt(w.bodies[w.rootId].mu / r0);
V.landed = false; V.ang = 0; V.angVel = 0; V.sas = 'off'; V.x = 0; V.y = r0; V.vx = -vc; V.vy = 0;
const un = S.undock(w, V), K = w.vessels.find(v => v !== V && !v.dead);
if (!un || !K) { console.log('FAIL dock4 undock'); process.exit(1); }
K.vy = V.vy + 0.5; K.vx = V.vx; K.angVel = V.angVel; for (let i = 0; i < 200; i++) S.stepWorld(w, 0.05, { rot: 0 }); K.vy = V.vy - 0.25; K.vx = V.vx;
let r = null; for (let i = 0; i < 4000 && !r; i++) { S.stepWorld(w, 0.05, { rot: 0 }); if (S.dockCandidate(w, V)) { const d = S.dock(w, V); if (d.ok) r = d; } }
if (!r) { console.log('FAIL dock4 não reacoplou'); process.exit(1); }
const N = r.vessel; w.active = N;
const eng = N.parts.find(p => p.def.type === 'engine');
const ok = eng && !eng.fired && eng.stage === 1 && N.stageIdx === 1 && S.stage(w, N) && eng.active;
console.log(ok ? 'OK   dock4' : 'FAIL dock4', eng && eng.stage, N.stageIdx); process.exit(ok ? 0 : 1);
