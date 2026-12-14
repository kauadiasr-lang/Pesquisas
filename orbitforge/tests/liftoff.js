// Decolar de novo: nave pousada inclinada no relevo (ex.: 3–17°) com empuxo > peso tem de sair do chão, sem reaterrissar no mesmo passo
// (antes: o toque era detectado de novo a cada passo, o acelerador era zerado e a nave ficava presa queimando todo o combustível).
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []); let ok = true; const check = (c, m) => { if (!c) ok = false; console.log((c ? 'PASS ' : 'FAIL ') + m); };
for (const tl of [0, 0.05, 0.13, 0.3]) {
  const w = S.makeWorld(cfg); S.launch(w, D.designs[0]); const v = w.active;
  for (let i = 0; i < 10; i++) S.stepWorld(w, 1 / 60, { rot: 0 });
  v.tilt = tl; v.sas = 'off'; v.throttle = 1; S.stage(w, v);
  const f0 = v.parts.reduce((a, p) => a + (p.fuel || 0), 0);
  for (let i = 0; i < 240; i++) S.stepWorld(w, 1 / 60, { rot: 0 });
  const alt = S.groundAlt(w, v), f1 = v.parts.reduce((a, p) => a + (p.fuel || 0), 0);
  check(!v.dead && !v.landed && alt > 20, 'inclinação ' + tl + ' rad: decolou (alt ' + alt.toFixed(1) + ' m, landed=' + v.landed + ')');
  check(f1 > f0 * 0.5, 'inclinação ' + tl + ': não queimou o combustível preso no chão');
}
process.exit(ok ? 0 : 1);
