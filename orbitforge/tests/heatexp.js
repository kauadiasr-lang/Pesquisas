// aquecimento depende da exposição ao escoamento (geometria atual): painel aberto esquenta mais que recolhido
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
let bad = 0; const chk = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const heat = ext => {
  const w = S.makeWorld(S.buildConfig(D, [])), mk = (pid, x, y) => ({ pid, x, y, stage: 99 });
  const v = S.launch(w, { name: 's', parts: [mk('pod', -1, 4), mk('tank_l', -1, 0), mk('solar_l', -6, 3), mk('solar_l', 1, 3)] }), B = w.bodies[v.body];
  v.landed = false; v.heatTol = 1e9; v.x = 0; v.y = B.radius + 45000; v.vx = 7500; v.vy = -200; v.ang = -Math.PI / 2; v.T = 300; for (const p of v.parts) if (p.def.type === 'solar') p.ext = ext;
  for (let i = 0; i < 40; i++) S.stepWorld(w, 0.05); return v.T - 300;
};
const open = heat(1), shut = heat(0), half = heat(0.5);
console.log('ΔT aberto', open.toFixed(1), 'meio', half.toFixed(1), 'recolhido', shut.toFixed(1));
chk(open > 0 && shut > 0, 'há aquecimento na reentrada');
chk(open > shut * 1.2, 'painel aberto esquenta mais que recolhido');
chk(half > shut && half < open, 'meio aberto fica no meio');
console.log(bad ? 'FALHOU' : 'OK'); process.exit(bad ? 1 : 0);
