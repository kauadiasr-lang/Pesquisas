// 0.33.9: as pernas de pouso só abrem pelo botão. Antes abriam sozinhas abaixo de 600 m (e sempre a menos de 20 m do chão).
// Recolhidas: não descem (a nave apoia no motor), não somam o bônus de impacto e a colisão usa o contorno dobrado.
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []); let ok = true; const check = (c, m) => { if (!c) ok = false; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const lander = { name: 'L', parts: [{ pid: 'pod', x: -1, y: 5, stage: 99 }, { pid: 'tank_l', x: -1, y: 1, stage: 99 }, { pid: 'eng_hawk', x: -1, y: 0, stage: 0 }, { pid: 'leg_t1', x: 1, y: 0, stage: 99 }, { pid: 'leg_t1', x: -2, y: 0, stage: 99 }] };
const low = v => { let lo = Infinity; for (const p of v.parts) for (const q of p.pts) lo = Math.min(lo, q[1]); return lo; };
const lowOf = (v, pred) => { let lo = Infinity; for (const p of v.parts) if (pred(p)) for (const q of p.pts) lo = Math.min(lo, q[1]); return lo; };
const w = S.makeWorld(cfg), v = S.launch(w, lander); w.active = v;
check(!v.legsWant, 'nave nova: pernas recolhidas');
check(v.legBonus === 0, 'recolhidas não somam bônus de impacto (' + v.legBonus + ')');
check(lowOf(v, p => p.def.legDrop) > lowOf(v, p => p.def.type === 'engine') - 0.15, 'recolhidas: nada da perna desce abaixo do motor (só a placa de fixação, rente à base)');
{ // queda livre até o chão: as pernas não abrem sozinhas
  const R = w.bodies.terra.radius; v.landed = false; v.age = 10; v.sas = 'off'; v.x = 0; v.y = R + 300; v.vx = -w.bodies.terra.omega * v.y; v.vy = -5; v.ang = 0; v.angVel = 0;
  let minAlt = Infinity; for (let i = 0; i < 4000 && !v.landed && !v.dead; i++) { S.stepWorld(w, 0.02, { rot: 0 }); minAlt = Math.min(minAlt, S.groundAlt(w, v)); }
  check(!v.legsWant && v.parts.every(p => !p.def.legDrop || p.legIn), 'desceu 300 m até o chão e as pernas continuaram recolhidas');
}
const lo0 = low(v);
check(S.setLegs(w, v, true) === true && v.legsWant, 'botão abre as pernas');
check(v.legBonus > 0, 'abertas: bônus de impacto ' + v.legBonus + ' m/s');
check(low(v) < lo0 - 1, 'abertas: o pé desce ' + (lo0 - low(v)).toFixed(2) + ' m abaixo do motor');
if (v.landed) check(S.setLegs(w, v, false) === true && v.legsWant, 'pousada: recolher é recusado (a nave está apoiada nelas)');
{ // salvar e restaurar mantém as pernas abertas
  const w2 = S.restore(cfg, S.serialize(w)), v2 = w2.vessels.find(q => q.id === v.id);
  check(v2 && v2.legsWant && v2.legBonus === v.legBonus && Math.abs(low(v2) - low(v)) < 1e-9, 'salvar/restaurar mantém as pernas abertas');
}
{ // no ar, recolher volta ao contorno dobrado
  const w3 = S.makeWorld(cfg), u = S.launch(w3, lander); u.landed = false; S.setLegs(w3, u, true); const a = low(u); S.setLegs(w3, u, false);
  check(!u.legsWant && u.legBonus === 0 && low(u) > a + 1, 'no ar, o botão recolhe as pernas');
}
if (!ok) { console.log('legbutton: FALHOU'); process.exit(1); } console.log('legbutton: OK');
