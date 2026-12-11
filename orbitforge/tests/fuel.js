// Combustível por estágio: o motor só gasta dos tanques ligados a ele sem atravessar desacopladores
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg), v = S.launch(w, D.designs[0]);
v.sas = 'hold'; v.throttle = 1; S.stage(w, v);
const fuelOf = pred => v.parts.filter(p => p.def.type === 'tank' && pred(p)).reduce((s, p) => s + p.fuel, 0);
const upper0 = fuelOf(p => p.gy >= 10), lower0 = fuelOf(p => p.gy < 10);
for (let i = 0; i < 200000 && fuelOf(p => p.gy < 10) > 0.5 && !v.dead; i++) S.stepWorld(w, 0.05, { rot: 0 });
const upper = fuelOf(p => p.gy >= 10), lower = fuelOf(p => p.gy < 10);
console.log('inferior', lower0.toFixed(0), '→', lower.toFixed(0), ' superior', upper0.toFixed(0), '→', upper.toFixed(0), 'vivo', !v.dead);
const ok = lower <= 0.5 && Math.abs(upper - upper0) < 1;
console.log(ok ? 'PASS o 1º estágio só gasta os tanques conectados a ele' : 'FAIL combustível vazou entre estágios'); process.exit(ok ? 0 : 1);
