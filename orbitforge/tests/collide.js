// naves que colidem forte explodem; nave nova não nasce dentro de outra; painel com estágio só abre ao disparar
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []); let bad = 0; const f = m => { console.log('FAIL collide: ' + m); bad++; };
{ const w = S.makeWorld(cfg), a = S.launch(w, D.designs[0]), b = S.launch(w, D.designs[0]);
  const A = a.parts[0], B = b.parts[0]; if (Math.hypot(a.x - b.x, a.y - b.y) < 3) f('segunda nave nasceu em cima da primeira');
  for (let i = 0; i < 20; i++) S.stepWorld(w, 0.1); if (a.dead || b.dead) f('naves paradas lado a lado explodiram'); }
{ const w = S.makeWorld(cfg), a = S.launch(w, D.designs[0]); const b = S.launch(w, D.designs[0]);
  w.t += 100; a.landed = false; b.landed = false; b.x = a.x + 1; b.y = a.y; b.vx = 40; b.vy = 0; a.vx = a.vy = 0; S.collideVessels(w, [a, b]); if (!a.dead || !b.dead) f('colisão a 40 m/s não destruiu'); }
{ const w = S.makeWorld(cfg), v = S.launch(w, { name: 's', parts: [{ pid: 'pod', x: -1, y: 0, stage: 99 }, { pid: 'solar_l', x: 1, y: 0, stage: 1 }] });
  v.landed = false; const B = w.bodies[v.body]; v.y = B.radius + 5e6; v.x = 0; v.vx = 0; v.vy = 0;
  for (let i = 0; i < 50; i++) S.stepWorld(w, 0.5); const sp = v.parts.find(p => p.def.type === 'solar'); if (sp.ext > 0.05) f('painel com estágio abriu sozinho: ' + sp.ext); }
// toque lento e fora do centro no espaço: o impulso no ponto de contato gira as naves e conserva a quantidade de movimento
{ const w = S.makeWorld(cfg), mk = () => S.launch(w, { name: 'x', parts: [{ pid: 'pod', x: -1, y: 0, stage: 99 }, { pid: 'tank_l', x: -1, y: -4, stage: 99 }] });
  const a = mk(), b = mk(); const B = w.bodies[a.body]; for (const v of [a, b]) { v.landed = false; v.ang = 0; v.angVel = 0; v.vx = v.vy = 0; v.x = 0; v.y = B.radius + 5e6; }
  b.x = a.x - 1.9; b.y = a.y + 1.5; b.vx = 1; b.vy = 0; w.t += 100; const px0 = a.m * a.vx + b.m * b.vx;
  S.collideVessels(w, [a, b]);
  if (a.dead || b.dead) f('toque a 1 m/s destruiu');
  else {
    if (Math.abs(a.angVel) < 0.01 && Math.abs(b.angVel) < 0.01) f('choque fora do centro não girou as naves');
    if (Math.abs(a.m * a.vx + b.m * b.vx - px0) > 0.02 * Math.abs(px0)) f('quantidade de movimento não conservada');
    if (!(a.vx > 0.05 && b.vx < 1)) f('as naves não trocaram velocidade');
  }
}
console.log(bad ? 'FAIL collide' : 'OK   collide'); process.exit(bad ? 1 : 0);
