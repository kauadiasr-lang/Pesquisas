// Paraquedas: abre sozinho ao cair abaixo da altitude, infla sem explodir a física e permite pousar
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []); let ok = true; const check = (c, m) => { if (!c) ok = false; console.log((c ? 'PASS ' : 'FAIL ') + m); };
function drop(parts, arm, ang0) {
  const w = S.makeWorld(cfg), v = S.launch(w, { name: 'c', parts }), T = w.bodies.terra, r = T.radius + 20000;
  v.landed = false; v.x = r; v.y = 0; v.vx = -100; v.vy = 0; v.ang = ang0 || 0; v.age = 10; v.sas = 'off'; if (arm) S.stage(w, v);
  for (let i = 0; i < 100000 && !v.dead && !v.landed && isFinite(v.x); i++) S.stepWorld(w, 0.05, { rot: 0 });
  return { dead: v.dead, landed: v.landed, reason: v.reason, finite: isFinite(v.x) && isFinite(v.angVel), opened: v.parts.some(p => p.deployed) };
}
const pod = [{ pid: 'tank_s', x: -1, y: 0, stage: 99 }, { pid: 'pod', x: -1, y: 2, stage: 99 }];
const a = drop(pod.concat([{ pid: 'chute', x: -1, y: 4, stage: 1 }]), true), b = drop(pod.concat([{ pid: 'chute', x: -1, y: 4, stage: 1 }]), false), c = drop(pod, false);
console.log(JSON.stringify(a), JSON.stringify(b), JSON.stringify(c));
check(a.opened && a.landed && !a.dead && a.finite, 'paraquedas armado abre e a cápsula pousa viva');
check(b.opened && b.landed && !b.dead, 'paraquedas com estágio abre sozinho mesmo sem apertar ESTÁGIO');
check(c.dead, 'sem paraquedas a queda é fatal');
const big = drop(D.designs[1].parts, true, -Math.PI / 2); // cai de cauda (nariz para cima), paraquedas no topo
const big_ = big; console.log(JSON.stringify(big)); check(big.opened && big.landed && !big.dead && big.finite, 'Foguete Beta com paraquedas grande pousa');
process.exit(ok ? 0 : 1);
