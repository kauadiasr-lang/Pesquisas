// SAS "alvo": a nave gira para a orientação da nave mais próxima
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg);
const mk = () => S.launch(w, { name: 'n', parts: [{ pid: 'pod', x: 0, y: 0, stage: 99 }, { pid: 'tank_s', x: 0, y: 2, stage: 99 }] });
const A = mk(), K = mk(); const B = w.bodies[w.rootId], R = B.radius + 3e5, vc = Math.sqrt(B.mu / R);
for (const v of [A, K]) { v.landed = false; v.angVel = 0; v.x = 0; v.y = R; v.vx = -vc; v.vy = 0; }
K.y = R + 30; A.ang = 0.6; K.ang = 0; K.sas = 'target'; A.sas = 'off'; w.active = K;
for (let i = 0; i < 600; i++) S.stepWorld(w, 0.05, { rot: 0 });
const err = Math.abs(S.wrap(K.ang - A.ang));
console.log('erro de atitude', err.toFixed(3), 'rad');
const ok = err < 0.05; console.log(ok ? 'OK   sastarget' : 'FAIL sastarget'); process.exit(ok ? 0 : 1);
