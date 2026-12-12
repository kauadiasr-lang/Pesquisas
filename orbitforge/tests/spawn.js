// Regressão: nave lançada depois de o mundo andar nasce sobre a plataforma (que gira com a Terra), parada em relação ao chão
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []);
const des = D.designs[0]; let bad = 0;
for (const t of [0, 1000, 5000, 43210]) {
  const w = S.makeWorld(cfg), B = w.bodies[w.rootId]; w.t = t; const v = S.launch(w, des), a = Math.atan2(v.y, v.x), pad = Math.PI / 2 + B.omega * t;
  const d = Math.abs(Math.atan2(Math.sin(a - pad), Math.cos(a - pad))) * B.radius, sp = S.surfaceSpeed(w, v);
  if (d > 30 || sp > 1) { console.log('FAIL spawn t=' + t + ' desvio ' + d.toFixed(0) + ' m, vel.sup ' + sp.toFixed(2)); bad++; }
}
{ const w = S.makeWorld(cfg), B = w.bodies[w.rootId]; // nave assimétrica (painel só de um lado): o eixo do projeto, não o centro de massa, fica sobre a plataforma
  const v = S.launch(w, { name: 'a', parts: [{ pid: 'pod', x: -1, y: 0, stage: 99 }, { pid: 'solar_l', x: 1, y: 0, stage: 99 }] }), q = v.parts[0], cxd = (q.gx + q.w / 2) - q.lx;
  const ax = [v.x - cxd * Math.cos(v.ang), v.y - cxd * Math.sin(v.ang)], pad = Math.PI / 2 + B.omega * w.t, dev = Math.abs(Math.atan2(Math.sin(Math.atan2(ax[1], ax[0]) - pad), Math.cos(Math.atan2(ax[1], ax[0]) - pad))) * B.radius;
  if (dev > 0.5) { console.log('FAIL spawn assimétrico: eixo ' + dev.toFixed(2) + ' m fora da plataforma'); bad++; }
}
console.log(bad ? 'FAIL spawn' : 'OK   spawn'); process.exit(bad ? 1 : 0);
