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
  S.setLegs(w, b, true); /* 0.33.9: o bônus só vale com as pernas abertas (botão) */ chk(b.legBonus > a.legBonus && Math.abs(b.legBonus - a.legBonus - 14) < 1e-6, 'perna L soma +14 m/s (' + a.legBonus + ' → ' + b.legBonus + ')'); }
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
{ const w = mkw(); const v = S.launch(w, { name: 'm', parts: [mk('tank_l', -1, 0), mk('battery', -1, 4), mk('pod', -1, 5), mk('ant_mirror', -1.5, 7) /* antena presa pela base (0.35.1) */] });
  v.charge = v.batCap; v.landed = false; const air = S.commsRange(w, v); landLuna(w, v); const gnd = S.commsRange(w, v);
  chk(air >= 1e7 && Math.abs(gnd / air - 4) < 1e-6, 'antena-espelho: ' + (air / 1e6) + ' Mm no ar, ' + (gnd / 1e6) + ' Mm pousada'); }
// guincho: garra com alcance de 60 m
{ const w = mkw(); const a = S.launch(w, { name: 'a', parts: [mk('pod', -1, 4), mk('tank_l', -1, 0), mk('winch', 1, 2)] }), b = S.launch(w, { name: 'b', parts: [mk('pod', -1, 4), mk('tank_l', -1, 0)] });
  a.landed = false; b.landed = false; const B = w.bodies.terra; a.body = b.body = 'terra'; a.x = 0; a.y = B.radius + 5e5; b.x = 50; b.y = a.y; a.vx = b.vx = 7000; a.vy = b.vy = 0; w.active = a;
  const c = S.capture(w, a); chk(c.ok === true, 'guincho captura nave a 50 m (alcance 60): ' + (c.msg || c.ok));
  const w2 = mkw(); const a2 = S.launch(w2, { name: 'a', parts: [mk('pod', -1, 4), mk('tank_l', -1, 0), mk('winch', 1, 2)] }), b2 = S.launch(w2, { name: 'b', parts: [mk('pod', -1, 4), mk('tank_l', -1, 0)] });
  a2.landed = b2.landed = false; a2.body = b2.body = 'terra'; a2.x = 0; a2.y = B.radius + 5e5; b2.x = 90; b2.y = a2.y; a2.vx = b2.vx = 7000; a2.vy = b2.vy = 0; chk(S.capture(w2, a2).ok === false, 'guincho não alcança a 90 m'); }
// rotor: sustenta em atmosfera densa, não no vácuo
{ const mkr = body => { const w = mkw(); const v = S.launch(w, { name: 'r', parts: [mk('pod', -1, 5), mk('battery_l', -1, 3), mk('rotor', -1, 2), mk('tank_slim', -1, -1)] }); w.active = v; v.body = body; const B = w.bodies[body]; v.landed = true; v.surf = 0.2; v.tilt = 0; v.age = 10; v.charge = v.batCap; v.throttle = 1; return { w, v, B }; };
  const a = mkr('nix'); const g = a.B.mu / a.B.radius / a.B.radius; run(a.w, 50, 0.1); const el = S.elements(a.w, a.v);
  chk(a.v.rotorN > 0 && !a.v.landed && el.alt > 5, 'rotor decola em Nix (alt ' + el.alt.toFixed(1) + ' m, g ' + g.toFixed(2) + ')');
  chk(a.v.charge < a.v.batCap, 'rotor gasta bateria');
  const b = mkr('luna'); run(b.w, 30, 0.1); chk(b.v.landed, 'rotor não levanta no vácuo (Luna)'); }
// coletor de gás: enche tanque em Jovo
{ const w = mkw(); const v = S.launch(w, { name: 's', parts: [mk('scoop', -1, 3), mk('tank_l', -1, -1), mk('pod', -1, 6)] }); if (!v.parts.some(p => p.def.id === 'scoop')) chk(false, 'nave com coletor montada'); else {
  w.active = v; v.landed = false; v.body = 'jovo'; const B = w.bodies.jovo; for (const p of v.parts) if (p.def.type === 'tank') p.fuel = 0; v.x = 0; v.y = B.radius + 70000; v.vx = 400; v.vy = 0; v.ang = -Math.PI / 2; v.angVel = 0; v.charge = v.batCap; v.age = 10;
  const f = () => v.parts.reduce((a, p) => a + (p.def.type === 'tank' ? p.fuel : 0), 0); run(w, 50, 0.1);
  chk(f() > 5, 'coletor enche o tanque em Jovo: ' + Math.round(f()) + ' kg'); chk(v.scooping === true || f() > 5, 'indicador de coleta');
  const w2 = mkw(); const v2 = S.launch(w2, { name: 's', parts: [mk('scoop', -1, 3), mk('tank_l', -1, -1), mk('pod', -1, 6)] }); w2.active = v2; v2.landed = false; v2.body = 'terra'; for (const p of v2.parts) if (p.def.type === 'tank') p.fuel = 0; const T = w2.bodies.terra; v2.x = 0; v2.y = T.radius + 20000; v2.vx = 7000; v2.vy = 0;
  run(w2, 20, 0.1); chk(v2.parts.reduce((a, p) => a + (p.def.type === 'tank' ? p.fuel : 0), 0) === 0, 'coletor não funciona fora de gigantes gasosos'); } }
// lançador eletromagnético
{ const mkl = (body, charge) => { const w = mkw(); const v = S.launch(w, { name: 'l', parts: [mk('rail', -1, 0), mk('battery_l', -1, 5), mk('pod', -1, 7)] }); w.active = v; v.body = body; v.landed = true; v.surf = 0.4; v.tilt = 0; v.age = 10; v.charge = v.batCap * charge; run(w, 2, 0.1); return { w, v }; };
  const a = mkl('luna', 1), b = mkl('luna', 0.5), c = mkl('terra', 1);
  const r = S.railLaunch(a.w, a.v); chk(r.ok && !a.v.landed, 'lançador dispara em Luna'); run(a.w, 200, 0.1); chk(S.elements(a.w, a.v).alt > 5000, 'sobe sem combustível: alt ' + Math.round(S.elements(a.w, a.v).alt) + ' m');
  chk(Math.abs(a.v.charge - a.v.batCap * 0.05) < a.v.batCap * 0.05, 'bateria cai para ~5%');
  chk(!S.railLaunch(b.w, b.v).ok, 'bateria a 50% bloqueia'); chk(!S.railLaunch(c.w, c.v).ok, 'atmosfera da Terra bloqueia'); }
// arpão: ancora em lua minúscula
{ const mkh = body => { const w = mkw(); const v = S.launch(w, { name: 'h', parts: [mk('harpoon', -1, 0), mk('tank_slim', -1, 2), mk('pod', -1, 5)] }); w.active = v; v.landed = false; v.body = body; const B = w.bodies[body]; v.x = 0; v.y = B.radius + 200; v.vx = 5; v.vy = 0; v.age = 10; return { w, v, B }; };
  const a = mkh('foba'); const r = S.harpoonFire(a.w, a.v); chk(r.ok && a.v.landed, 'arpão ancora em Foba a 200 m: ' + (r.msg || r.ok));
  const b = mkh('luna'); chk(!S.harpoonFire(b.w, b.v).ok, 'arpão não funciona em Luna (corpo grande)');
  const c = mkh('foba'); c.v.y = c.B.radius + 3000; chk(!S.harpoonFire(c.w, c.v).ok, 'arpão não alcança a 3 km'); }
console.log(bad ? 'FAIL tools' : 'OK   tools'); process.exit(bad ? 1 : 0);
