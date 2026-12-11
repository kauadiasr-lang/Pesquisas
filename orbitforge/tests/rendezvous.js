// Encontro orbital só com RCS: duas metades se separam ~30 m e o piloto automático (RCS linear) reacopla
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg);
const V = S.launch(w, { name: 'Duo', parts: [{ pid: 'pod', x: 0, y: 0, stage: 99 }, { pid: 'rcs', x: 2, y: 0, stage: 99 }, { pid: 'tank_l', x: 0, y: 2, stage: 99 }, { pid: 'port', x: 0, y: 6, stage: 99 }, { pid: 'port', x: 0, y: 7, stage: 99 }, { pid: 'tank_l', x: 0, y: 8, stage: 99 }, { pid: 'rcs', x: 2, y: 8, stage: 99 }, { pid: 'probe', x: 0.5, y: 12, stage: 99 }] });
const B = w.bodies[w.rootId], R = B.radius + 3e5, vc = Math.sqrt(B.mu / R);
V.landed = false; V.ang = 0; V.angVel = 0; V.sas = 'hold'; V.x = 0; V.y = R; V.vx = -vc; V.vy = 0;
const n0 = V.parts.length;
S.undock(w, V); const K = w.vessels.find(v => v !== V);
K.sas = 'hold'; K.ang = V.ang; K.angVel = 0; K.vx += 0; K.vy += 0.6; // K se afasta
w.active = K; // pilota a nave de cima (K) com RCS em direção à de baixo (V), que fica parada
for (let i = 0; i < 300; i++) S.stepWorld(w, 0.05, { rot: 0 });
const sep0 = Math.hypot(K.x - V.x, K.y - V.y);
let docked = false, t = 0;
for (; t < 40000 && !docked; t++) {
  // erro no referencial da nave V (alinhado, ang ≈ 0): alvo = K 1 unidade (porta) acima do topo; dy desejado ≈ altura entre CoMs
  const [rx, ry] = S.rot(K.x - V.x, K.y - V.y, -V.ang), [rvx, rvy] = S.rot(K.vx - V.vx, K.vy - V.vy, -V.ang);
  const tx0 = 0, ty0 = 9.2; // distância aproximada CoM-CoM com portas casando (ajustada pelo candidato)
  const ex = rx - tx0 * 0 , ey = ry - ty0;
  const want = (e, vel) => Math.max(-0.6, Math.min(0.6, -e * 0.08)) - vel; // velocidade desejada proporcional ao erro
  const cx = Math.max(-1, Math.min(1, want(ex, rvx) * 3)), cy = Math.max(-1, Math.min(1, want(ey, rvy) * 3));
  S.stepWorld(w, 0.05, { rot: 0, tx: cx, ty: cy });
  K.ang = V.ang; K.angVel = 0; // mantém alinhamento (SAS ideal para o teste)
  const c = S.dockCandidate(w, K); if (c && Math.hypot(K.x - V.x, K.y - V.y) < 40) { const r = S.dock(w, K); if (r.ok) docked = r.vessel; }
}
const ok = docked && docked.parts.length === n0;
console.log('separação inicial', sep0.toFixed(1), 'm; acoplou', !!docked, 'em', (t * 0.05).toFixed(0), 's de simulação; peças', docked && docked.parts.length, '/', n0);
console.log(ok ? 'OK   rendezvous' : 'FAIL rendezvous'); process.exit(ok ? 0 : 1);
