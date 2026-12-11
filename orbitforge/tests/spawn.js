// Regressão: nave lançada depois de o mundo andar nasce sobre a plataforma (que gira com a Terra), parada em relação ao chão
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg), B = w.bodies[w.rootId];
const des = D.designs[0]; let bad = 0;
for (const t of [0, 1000, 5000, 43210]) {
  w.t = t; const v = S.launch(w, des), a = Math.atan2(v.y, v.x), pad = Math.PI / 2 + B.omega * t;
  const d = Math.abs(Math.atan2(Math.sin(a - pad), Math.cos(a - pad))) * B.radius, sp = S.surfaceSpeed(w, v);
  if (d > 30 || sp > 1) { console.log('FAIL spawn t=' + t + ' desvio ' + d.toFixed(0) + ' m, vel.sup ' + sp.toFixed(2)); bad++; }
}
console.log(bad ? 'FAIL spawn' : 'OK   spawn'); process.exit(bad ? 1 : 0);
