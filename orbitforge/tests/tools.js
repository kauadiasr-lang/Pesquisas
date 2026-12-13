// Peças novas: perna telescópica, aleta de grade, escudo inflável, perfurador, refinaria ISRU, antena-espelho
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
let bad = 0; const chk = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const mkw = () => { const cfg = S.buildConfig(D, []); cfg.settings.commsRequired = false; return S.makeWorld(cfg); };
const mk = (pid, x, y, st) => ({ pid, x, y, stage: st == null ? 99 : st });
const run = (w, n, dt) => { for (let i = 0; i < n; i++) S.stepWorld(w, dt || 0.1, { rot: 0 }); };
const part = id => D.parts.find(p => p.id === id);
const landLuna = (w, v) => { v.body = 'luna'; v.landed = true; v.surf = 0.3; v.tilt = 0; v.age = 10; v.vx = v.vy = 0; w.active = v; };
// dados
for (const id of ['leg_t1', 'leg_t2', 'leg_t3', 'grid_fin', 'shield_infl', 'drill_reg', 'isru', 'ant_mirror']) chk(!!part(id) && part(id).desc && part(id).name, 'peça ' + id + ' existe com nome e descrição');
chk(part('leg_t1').crashBonus < part('leg_t2').crashBonus && part('leg_t2').crashBonus < part('leg_t3').crashBonus, 'pernas S<M<L em tolerância de pouso');
chk(part('grid_fin').lift > part('fin') .lift, 'aleta de grade sustenta mais que a aleta comum (' + part('grid_fin').lift + ' > ' + part('fin').lift + ')');
// escudo inflável: recolhido protege 20%, aberto 93%
{ const w = mkw(); const v = S.launch(w, { name: 's', parts: [mk('pod', -1, 5), mk('shield_infl', -1, 4), mk('tank_l', -1, 0)] });
  chk(Math.abs(v.shield - 0.93 * 0.2) < 1e-6, 'escudo inflável recolhido: ' + v.shield.toFixed(3));
  w.active = v; v.body = 'terra'; v.landed = false; const B = w.bodies.terra; v.x = 0; v.y = B.radius + 60000; v.vx = 0; v.vy = -3500; v.T = 430; run(w, 3);
  chk(v.parts.find(p => p.def.id === 'shield_infl').fired && Math.abs(v.shield - 0.93) < 1e-6, 'abre sozinho ao passar de 420 K (shield ' + v.shield.toFixed(2) + ')');
  chk(w.events.some(e => /inflável aberto/.test(e.msg)), 'aviso de abertura'); }
// perna telescópica: soma a tolerância de pouso
{ const w = mkw(); const a = S.launch(w, { name: 'a', parts: [mk('pod', -1, 4), mk('tank_l', -1, 0)] }), b = S.launch(w, { name: 'b', parts: [mk('pod', -1, 4), mk('tank_l', -1, 0), mk('leg_t3', 1, 0)] });
  chk(b.legBonus > a.legBonus && Math.abs(b.legBonus - a.legBonus - 11) < 1e-6, 'perna L soma +11 m/s (' + a.legBonus + ' → ' + b.legBonus + ')'); }
// perfurador: junta rocha pousado; sem energia/em pé não
{ const w = mkw(); const v = S.launch(w, { name: 'd', parts: [mk('drill_reg', -1, 0), mk('tank_l', -1, 4), mk('battery_l', -1, 8), mk('pod', -1, 10)] });
  if (!v.parts.some(p => p.def.id === 'drill_reg')) { chk(false, 'nave com perfurador montada'); } else {
  landLuna(w, v); v.charge = v.batCap; const r0 = v.rocks || 0; run(w, 100, 0.1);
  chk((v.rocks || 0) - r0 > 20 && v.drilling, 'perfurador pousado junta rocha: ' + Math.round((v.rocks || 0) - r0) + ' kg em 10 s');
  chk(v.charge < v.batCap, 'gasta energia (' + v.charge.toFixed(3) + ' < ' + v.batCap + ')');
  v.charge = 0; const r1 = v.rocks; run(w, 50, 0.1); chk(v.rocks === r1, 'sem bateria não perfura');
  v.charge = v.batCap; v.landed = false; v.vy = 50; v.x = 0; v.y = w.bodies.luna.radius + 5000; const r2 = v.rocks; run(w, 20, 0.1); chk(v.rocks === r2, 'no ar não perfura'); } }
// ISRU: transforma rocha em combustível
{ const w = mkw(); const v = S.launch(w, { name: 'i', parts: [mk('isru', -1, 0), mk('tank_l', -1, 4), mk('battery_l', -1, 8), mk('pod', -1, 10)] });
  if (!v.parts.some(p => p.def.id === 'isru')) chk(false, 'nave com ISRU montada'); else {
  landLuna(w, v); for (const p of v.parts) if (p.def.type === 'tank') p.fuel = 0; v.charge = v.batCap; v.rocks = 100; run(w, 1);
  const fuel = () => v.parts.reduce((a, p) => a + (p.def.type === 'tank' ? p.fuel : 0), 0); const f0 = fuel(); run(w, 100, 0.1);
  chk(fuel() - f0 > 10, 'ISRU produz combustível: +' + Math.round(fuel() - f0) + ' kg'); chk(v.rocks < 100 && v.refining !== undefined, 'consome rocha (' + Math.round(v.rocks) + ' restantes)');
  const ratio = (fuel() - f0) / (100 - v.rocks); chk(Math.abs(ratio - 0.4) < 0.02, 'rendimento 0,4 (medido ' + ratio.toFixed(3) + ')'); } }
// antena-espelho: alcance ×4 pousada
{ const w = mkw(); const v = S.launch(w, { name: 'm', parts: [mk('tank_l', -1, 0), mk('battery', -1, 4), mk('pod', -1, 5), mk('ant_mirror', 1, 5)] });
  v.charge = v.batCap; v.landed = false; const air = S.commsRange(w, v); landLuna(w, v); const gnd = S.commsRange(w, v);
  chk(air >= 1e7 && Math.abs(gnd / air - 4) < 1e-6, 'antena-espelho: ' + (air / 1e6) + ' Mm no ar, ' + (gnd / 1e6) + ' Mm pousada'); }
console.log(bad ? 'FAIL tools' : 'OK   tools'); process.exit(bad ? 1 : 0);
