// RCS pode ser desligado: sem giro/translação por RCS e sem gasto de combustível
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const run = off => {
  const w = S.makeWorld(S.buildConfig(D, [])), mk = (pid, x, y) => ({ pid, x, y, stage: 99 });
  const v = S.launch(w, { name: 'r', parts: [mk('pod', 1, 3), mk('rcs_tank', 1, 2), mk('rcs', 2, 2), mk('tank_s', 0, 0)].filter(Boolean) });
  v.landed = false; v.rcsOff = off; const f0 = v.parts.reduce((a, p) => a + p.fuel, 0);
  for (let i = 0; i < 20; i++) S.stepWorld(w, 0.05, { rot: 0, tx: 1, ty: 0 });
  return f0 - v.parts.reduce((a, p) => a + p.fuel, 0);
};
const on = run(false), off = run(true); console.log('gasto ligado', on.toFixed(3), 'desligado', off.toFixed(3));
const ok = on > 0 && off === 0; console.log(ok ? 'OK   rcsoff' : 'FAIL rcsoff'); process.exit(ok ? 0 : 1);
