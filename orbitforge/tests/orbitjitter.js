// A linha da órbita não pode tremer com a interpolação: o estado REAL fica disponível (_rv) na vista e é limpo ao restaurar.
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js'), O = require('../app/src/main/assets/www/timestep.js');
let ok = true; const check = (c, m) => { if (!c) ok = false; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg), v = S.launch(w, D.designs[0]), T = w.bodies.terra, r = T.radius + 200000;
v.landed = false; v.age = 10; v.x = r; v.y = 0; v.vx = 0; v.vy = Math.sqrt(T.mu / r) * 1.05; v.ang = 0; v.sas = 'off';
const st = O.create(); for (let i = 0; i < 2; i++) O.advance(st, w, 1 / 60, h => S.stepWorld(w, h, { rot: 0 }));
const real = S.elements(w, v), rx = v.x, ry = v.y; let maxd = 0, interp = true;
for (const al of [0.1, 0.3, 0.5, 0.7, 0.9]) {
  const rs = O.view(st, w, al, 1 / 60); const moved = v.x !== rx || v.y !== ry; interp = interp && moved && !!v._rv && v._rv.x === rx && v._rv.y === ry;
  const e = S.elements(w, Object.assign({}, v, v._rv)); maxd = Math.max(maxd, Math.abs(e.argPe - real.argPe) * r, Math.abs(e.a - real.a)); rs();
}
check(interp, 'na vista interpolada a posição muda e o estado real (_rv) está disponível');
check(maxd < 1e-6, 'elementos do estado real são idênticos em qualquer alpha (desvio ' + maxd + ' m)');
check(v.x === rx && v.y === ry && v._rv === undefined, 'ao restaurar, posição real volta e _rv é removido');
process.exit(ok ? 0 : 1);
