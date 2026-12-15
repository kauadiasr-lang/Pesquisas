// Relatório de falha: a caixa-preta grava o estado na perda e o diagnóstico aponta a causa certa e uma correção.
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []); let ok = true; const check = (c, m) => { if (!c) ok = false; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const P = (pid, x, y, stage = 99) => ({ pid, x, y, stage });
function fall(parts, body, alt, set) {
  const w = S.makeWorld(cfg); if (set) Object.assign(w.S, set); const v = S.launch(w, { name: 't', parts }, body ? { body } : undefined), B = w.bodies[v.body];
  v.landed = false; v.age = 100; v.sas = 'off'; const ph = Math.atan2(v.y, v.x), r = B.radius + alt; v.x = r * Math.cos(ph); v.y = r * Math.sin(ph); v.vx = -B.omega * v.y; v.vy = B.omega * v.x; w.active = v;
  for (let i = 0; i < 200000 && !v.dead && !v.landed; i++) S.stepWorld(w, 0.05, { rot: 0 }); return v;
}
const tip = (v, re) => { const d = S.diagnose(v.reason, v.bb); return d.tips.some(t => re.test(t)); };
{ const v = fall([P('pod', -1, 0)], null, 3000); check(v.dead && v.bb && tip(v, /Sem paraquedas/), 'cápsula sem paraquedas na Terra → "adicione paraquedas" (' + S.diagnose(v.reason, v.bb).cause + ')'); }
{ const v = fall([P('pod', -1, 0), P('chute', -1, 2, 99)], null, 3000, { autoChutes: false }); check(v.dead && tip(v, /fora dos estágios/), 'paraquedas fora dos estágios → avisa'); }
{ const v = fall([P('eng_vac', -1, 0, 1), P('tank_l', -1, 1), P('pod', -1, 5)], 'luna', 3000); check(v.dead && !v.bb.atmo && v.bb.fuel > 1 && tip(v, /Ainda havia combustível/), 'queda na Luna com combustível → "queime mais cedo"'); }
{ const w = S.makeWorld(cfg), v = S.launch(w, { name: 'r', parts: [P('pod', -1, 0), P('chute', -1, 2, 1)] }), T = w.bodies.terra; v.landed = false; v.age = 10; v.sas = 'pro';
  const r0 = T.radius + 120000, rp = T.radius + 20000, a = (r0 + rp) / 2; v.x = r0; v.y = 0; v.vx = 0; v.vy = Math.sqrt(T.mu * (2 / r0 - 1 / a)); w.active = v;
  for (let i = 0; i < 400000 && !v.dead && !v.landed; i++) S.stepWorld(w, 0.05, { rot: 0 });
  check(v.dead && /superaqueceu/.test(v.reason) && tip(v, /Sem escudo/), 'reentrada sem escudo → "coloque um escudo"'); }
{ const d = S.diagnose('colidiu com Sonda a 12 m/s', null); check(/outra nave/.test(d.cause), 'colisão entre naves → causa clara'); }
{ const d = S.diagnose('algo novo', null); check(d.cause === 'algo novo' && d.tips.length === 0, 'causa desconhecida: mostra o texto original, sem dica inventada'); }
process.exit(ok ? 0 : 1);
