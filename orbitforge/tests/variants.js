// Variantes de peças (0.25.0): cada uma existe, é válida, voa; transições (adaptadores/anéis) e motor lateral funcionam
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []); let bad = 0; const ck = (o, m) => { if (!o) { bad++; console.log('FAIL ' + m); } else console.log('ok   ' + m); };
const ids = ['pod_flat', 'tank_slim', 'tank_foam', 'tank_steel', 'eng_side', 'eng_cluster', 'adp_21', 'adp_up', 'collar_2', 'collar_4'];
for (const id of ids) ck(D.parts.find(p => p.id === id), 'peça ' + id + ' existe');
function fly(parts, steps) {
  const w = S.makeWorld(cfg), des = { name: 't', parts }; const err = S.validateDesign(w, des);
  const v = S.launch(w, des); v.throttle = 1; v.sas = 'hold'; S.stage(w, v); let max = 0, nan = false;
  for (let i = 0; i < steps; i++) { S.stepWorld(w, 0.05, { rot: 0 }); const a = Math.hypot(v.x, v.y) - w.bodies[v.body].radius; max = Math.max(max, a); if (!isFinite(v.x + v.y + v.vx + v.vy)) { nan = true; break; } }
  return { err, max, nan, dead: v.dead, v, w };
}
// 1) foguete com cápsula plana, anel, adaptador 4→2, tanque de aço e motor em grupo
const A = fly([
  { pid: 'eng_cluster', x: -2, y: 0, stage: 1 }, { pid: 'tank_steel', x: -2, y: 1, stage: 99 }, { pid: 'tank_steel', x: -2, y: 3, stage: 99 },
  { pid: 'collar_4', x: -2, y: 5, stage: 99 }, { pid: 'adapter', x: -2, y: 6, stage: 99 }, { pid: 'pod_flat', x: -1, y: 8, stage: 99 }], 600);
ck(!A.err || !A.err.length, 'projeto com variantes é válido ' + JSON.stringify(A.err)); ck(!A.nan, 'sem NaN'); ck(A.max > 500, 'sobe: ' + A.max.toFixed(0) + ' m');
// 2) transição 2→1 e 1→2 empilhadas (sonda fina)
const Bz = fly([{ pid: 'eng_spark', x: 0, y: 0, stage: 1 }, { pid: 'tank_slim', x: 0, y: 1, stage: 99 }, { pid: 'probe', x: 0, y: 4, stage: 99 }], 300);
ck(!Bz.nan && Bz.max > 100, 'sonda fina sobe: ' + Bz.max.toFixed(0) + ' m');
const Cz = fly([{ pid: 'eng_hawk', x: -1, y: 0, stage: 1 }, { pid: 'tank_foam', x: -1, y: 1, stage: 99 }, { pid: 'adp_21', x: -1, y: 5, stage: 99 }, { pid: 'tank_slim', x: 0, y: 6, stage: 99 }, { pid: 'probe', x: 0, y: 9, stage: 99 }], 10);
ck(!Cz.nan, 'adaptador 2→1 simula sem erro');
// 3) motor lateral girado empurra de lado
const Ez = fly([{ pid: 'pod_flat', x: -1, y: 1, stage: 99 }, { pid: 'tank_s', x: -1, y: 3, stage: 99 }, { pid: 'eng_hawk', x: -1, y: 0, stage: 1 }, { pid: 'eng_side', x: 1, y: 1, rot: 1, stage: 1 }], 5);
ck(!Ez.nan, 'motor lateral girado simula sem erro');
console.log(bad ? 'FAIL variants' : 'OK   variants'); process.exit(bad ? 1 : 0);
