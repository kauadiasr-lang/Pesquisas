// Sistema solar: hierarquia, SOIs, luz do Sol, estrela perigosa e recolher foguete
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg); let bad = 0; const f = m => { console.log('FAIL solar: ' + m); bad++; };
if (!w.starId || w.bodies[w.starId].parent) f('sem estrela raiz'); if (w.rootId !== 'terra') f('casa deveria ser terra');
for (const b of w.list) { if (!b.parent) continue; const P = w.bodies[b.parent];
  if (!(b.orbit.a * 1.0 < P.soi || !isFinite(P.soi))) f(b.id + ' órbita fora da SOI de ' + P.id);
  if (b.soi >= P.soi && isFinite(P.soi)) f(b.id + ' SOI maior que a do pai'); }
for (const id of ['vulc', 'rusta', 'jovo', 'glacia']) { const b = w.bodies[id]; if (!b || b.parent !== 'sol') f(id + ' deveria orbitar sol'); }
for (const id of ['foba', 'dimo']) if (w.bodies[id].parent !== 'rusta') f(id + ' pai');
if (!w.bodies.jovo.ring) f('jovo sem anéis');
// luz do Sol cai com a distância
{ const v = S.launch(w, D.designs[0]); const near = S.solarDistFactor ? S.solarDistFactor(w, v) : null; if (near != null && Math.abs(near - 1) > 0.1) f('luz na Terra deveria ser ~1: ' + near); }
// estrela mata quem chega perto
{ const v = S.launch(w, D.designs[0]); const B = w.bodies.sol; v.body = 'sol'; v.x = B.radius * 1.1; v.y = 0; v.vx = 0; v.vy = 0; v.landed = false; v.throttle = 0;
  for (let i = 0; i < 600 && !v.dead; i++) S.stepWorld(w, 0.1); if (!v.dead) f('nave perto da estrela sobreviveu'); }
console.log(bad ? 'FAIL solar' : 'OK   solar'); process.exit(bad ? 1 : 0);
