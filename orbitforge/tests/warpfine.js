// ×1000 travava: um estágio solto na atmosfera forçava subpassos de 0,02 s (até 500) em todas as naves a cada passo de warp.
// Agora, com a nave ativa em órbita e passo grande (>1 s), os destroços não impõem passo fino; com tempo normal nada muda.
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []); let ok = true; const check = (c, m) => { if (!c) ok = false; console.log((c ? 'PASS ' : 'FAIL ') + m); };
function mk(debris) {
  const w = S.makeWorld(cfg); S.launch(w, D.designs[0]); const v = w.active, B = w.bodies[v.body];
  const r = B.radius + 200000, vc = Math.sqrt(B.mu / r);
  v.landed = false; v.x = 0; v.y = r; v.vx = -vc; v.vy = 0; v.ang = Math.PI / 2 + Math.PI / 2; v.throttle = 0; v.sas = 'off';
  if (debris) { S.launch(w, D.designs[0], { }); const d = w.active; d.landed = false; d.x = 0; d.y = B.radius + 10000; d.vx = -300; d.vy = 0; d.throttle = 0; w.active = v; }
  return w;
}
const timeIt = w => { const t0 = process.hrtime.bigint(); for (let i = 0; i < 20; i++) S.stepWorld(w, 1000 / 60, { rot: 0 }); return Number(process.hrtime.bigint() - t0) / 1e6 / 20; };
const w0 = mk(false), w1 = mk(true);
check(w1.vessels.length === 2 && w0.vessels.length === 1, 'cenário: 2 naves (ativa em órbita + estágio solto a 10 km) e 1 nave');
const a0 = w0.active; timeIt(w0); timeIt(w1);
const t0 = timeIt(mk(false)), t1 = timeIt(mk(true));
console.log('ms/passo ×1000: sem destroço ' + t0.toFixed(2) + ', com destroço ' + t1.toFixed(2));
check(t1 < t0 * 5, 'destroço na atmosfera não multiplica o custo do warp (' + t1.toFixed(2) + ' ms)');
const w2 = mk(false), w3 = mk(false); for (let i = 0; i < 600; i++) { S.stepWorld(w2, 1 / 60, { rot: 0 }); S.stepWorld(w3, 1 / 60, { rot: 0 }); }
check(w2.active.x === w3.active.x && w2.active.y === w3.active.y, 'tempo normal: determinístico (inalterado)');
const wf = mk(true); S.stepWorld(wf, 1000 / 60, { rot: 0 }); const o = wf.active; const e = S.elements(wf, o);
check(!o.dead && e.peAlt > 150000 && e.apAlt < 260000, 'órbita da nave ativa preservada após o passo (Pe ' + (e.peAlt / 1000).toFixed(0) + ' km, Ap ' + (e.apAlt / 1000).toFixed(0) + ' km)');
process.exit(ok ? 0 : 1);
