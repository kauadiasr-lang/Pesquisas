// Nave pousada inclinada: com base larga assenta e fica em pé; inclinada demais tomba (não fica presa no ângulo)
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const mk = (pid, x, y, st) => ({ pid, x, y, stage: st || 99 });
const run = (parts, tilt, secs) => { const w = S.makeWorld(S.buildConfig(D, [])), v = S.launch(w, { name: 'p', parts }); v.age = 10; v.tilt = tilt; S.stepWorld(w, 0.02, { rot: 0 });
  for (let i = 0; i < secs * 50; i++) S.stepWorld(w, 0.02, { rot: 0 }); return { v, w }; };
const legs = [mk('pod', -1, 5), mk('tank_l', -1, 1), mk('eng_vac', -1, 0, 1), mk('leg', 1, 0), mk('leg', -2, 0)];
const a = run(legs, 0.15, 12), b = run(legs, 0.9, 12);
const lw = [mk('pod', -1, 9), mk('tank_l', -1, 5), mk('tank_l', -1, 1), mk('eng_vac', -1, 0, 1)];
const c = run(lw, 0.3, 12);
console.log('pernas 9°:', a.v.tilt.toFixed(3), a.v.dead, '| pernas 52°:', b.v.dead, b.v.toppled, '| estreito 17°:', c.v.dead, c.v.tilt.toFixed(2));
// 0.33.8: o foguete estreito de 13 m que tomba na Terra bate no chão a ~13 m/s e se parte (só o impacto destrói); deitado inteiro também vale
const ok = !a.v.dead && Math.abs(a.v.tilt) < 0.02 && !b.v.dead && b.v.toppled && (c.v.toppled || /bateu no chão/.test(c.v.reason)) && !/inclinação|centro de massa fora/.test(c.v.reason || '');
console.log(ok ? 'OK   settle' : 'FAIL settle'); process.exit(ok ? 0 : 1);
