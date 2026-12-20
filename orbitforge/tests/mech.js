// Mecânicas que não tinham teste próprio: arpão, lançador eletromagnético, broca + refinaria, garra (captura/soltura),
// placas ablativas, painéis solares, janela de transferência, paraquedas automático e recolhimento ao pousar, salvar/restaurar.
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []); let ok = true; const check = (c, m) => { if (!c) ok = false; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const P = (pid, x, y, stage = 99) => ({ pid, x, y, stage });
const L = (w, parts, body) => S.launch(w, { name: 't', parts }, body ? { body } : undefined);
const orbit = (v, B, alt, ph = 0) => { const r = B.radius + alt, sp = Math.sqrt(B.mu / r); v.landed = false; v.age = 100; v.sas = 'off'; v.x = r * Math.cos(ph); v.y = r * Math.sin(ph); v.vx = -Math.sin(ph) * sp; v.vy = Math.cos(ph) * sp; v.angVel = 0; };
const small = cfg.bodies.filter(b => b.parent && b.radius <= 30000 && !(b.atmo && b.atmo.height > 0)).sort((a, b) => a.radius - b.radius)[0];

// ── arpão
{ const w = S.makeWorld(cfg), v = L(w, [P('pod', -1, 0), P('harpoon', 1, 0)]);
  orbit(v, w.bodies.terra, 300); check(!S.harpoonFire(w, v).ok, 'arpão recusa corpo grande (Terra)');
  const w2 = S.makeWorld(cfg), B = w2.bodies[small.id], u = L(w2, [P('pod', -1, 0), P('harpoon', 1, 0)], small.id);
  u.landed = false; u.age = 100; const r = Math.hypot(u.x, u.y); u.x *= (r + 2000) / r; u.y *= (r + 2000) / r;
  check(!S.harpoonFire(w2, u).ok, 'arpão recusa a 2 km do chão (' + small.id + ')');
  u.x *= (r + 200) / (r + 2000); u.y *= (r + 200) / (r + 2000); const vr = S.relVel(w2, B, u.x, u.y, u.vx, u.vy); u.vx -= vr[0]; u.vy -= vr[1];
  const res = S.harpoonFire(w2, u); check(res.ok && u.landed, 'arpão fixa a nave a 200 m, parada (' + (res.msg || 'ok') + ')'); }

// ── lançador eletromagnético
{ const w = S.makeWorld(cfg), body = cfg.bodies.find(b => b.id === 'luna') ? 'luna' : small.id, v = L(w, [P('rail', -1, 0), P('probe', -1, 5), P('battery_l', 1, 0)], body);
  v.charge = 0; check(!S.railLaunch(w, v).ok, 'lançador recusa com bateria vazia');
  v.charge = v.batCap; const m = v.m, B = w.bodies[body], [a0, b0] = S.relVel(w, B, v.x, v.y, v.vx, v.vy), res = S.railLaunch(w, v);
  if (m > v.railMax) check(!res.ok, 'lançador recusa nave pesada demais');
  else { const [a1, b1] = S.relVel(w, B, v.x, v.y, v.vx, v.vy), dv = Math.hypot(a1 - a0, b1 - b0); check(res.ok && !v.landed && Math.abs(dv - v.railDv) < 1, 'lançador dá ' + v.railDv + ' m/s (medido ' + dv.toFixed(1) + ') e gasta a bateria (' + (v.charge / v.batCap * 100).toFixed(0) + '%)'); }
  const w3 = S.makeWorld(cfg), u = L(w3, [P('rail', -1, 0), P('probe', -1, 5), P('battery_l', 1, 0)]); u.charge = u.batCap; check(!S.railLaunch(w3, u).ok, 'lançador recusa em corpo com atmosfera (Terra)'); }

// ── broca + refinaria: pousado e com energia, rocha vira combustível
{ const body = 'luna', w = S.makeWorld(cfg), v = L(w, [P('drill_reg', -2, 0), P('isru', 1, 0), P('tank_s', -1, 4), P('pod', -1, 6), P('charger', 1, 4)], body);
  const tk = v.parts.find(p => p.def.id === 'tank_s'); tk.fuel = 0; v.charge = v.batCap; v.massDirty = true; w.active = v;
  for (let i = 0; i < 600; i++) S.stepWorld(w, 1, { rot: 0 });
  check(v.landed && (v.rocks > 0 || tk.fuel > 0), 'broca extrai rocha pousada (rocha ' + (v.rocks || 0).toFixed(0) + ')');
  check(tk.fuel > 0, 'refinaria enche o tanque (' + tk.fuel.toFixed(1) + ' de combustível)');
  const used = v.batCap - v.charge; check(used > 0, 'broca/refinaria gastam energia (' + used.toFixed(1) + ' Wh)'); }

// ── garra: captura conserva momento; soltar devolve 2 naves
{ const w = S.makeWorld(cfg), T = w.bodies.terra, a = L(w, [P('pod', -1, 0), P('claw', -1, 2)]), b = L(w, [P('probe', 0, 0)]);
  orbit(a, T, 300000); orbit(b, T, 300000); const [ux, uy] = [Math.cos(a.ang + Math.PI / 2), Math.sin(a.ang + Math.PI / 2)];
  b.x = a.x + ux * 8; b.y = a.y + uy * 8; b.vx = a.vx + 0.3; b.vy = a.vy;
  const p0 = [a.m * a.vx + b.m * b.vx, a.m * a.vy + b.m * b.vy], r = S.capture(w, a);
  check(r.ok && w.vessels.filter(x => !x.dead).length === 1, 'garra captura a sonda (' + (r.msg || 'ok') + ')');
  if (r.ok) { const dp = Math.hypot(a.m * a.vx - p0[0], a.m * a.vy - p0[1]); check(dp < 1e-6 * Math.hypot(...p0), 'captura conserva momento linear');
    check(S.releaseClaw(w, a) && w.vessels.filter(x => !x.dead).length === 2, 'garra solta: volta a 2 naves'); } }
{ const w = S.makeWorld(cfg), T = w.bodies.terra, a = L(w, [P('pod', -1, 0), P('claw', -1, 2)]), b = L(w, [P('probe', 0, 0)]);
  orbit(a, T, 300000); orbit(b, T, 300000); b.x = a.x + 3; b.vx = a.vx + 5; check(S.capture(w, a).ok === false, 'garra recusa velocidade relativa alta (5 m/s)'); }

// ── placas ablativas: soltar leva massa e calor
{ const w = S.makeWorld(cfg), v = L(w, [P('shield_rock', -1, 0), P('pod', -1, 0.25)]); orbit(v, w.bodies.terra, 300000); v.T = 1200; const m = v.m;
  check(S.jettison(w, v) && v.m < m && v.T < 1200 && !v.parts.some(p => p.def.ablative), 'placas soltas: massa ' + (m | 0) + '→' + (v.m | 0) + ' kg, ' + 1200 + '→' + (v.T | 0) + ' K');
  check(S.jettison(w, v) === false, 'sem placas: soltar não faz nada'); }

// ── painéis solares: alternar
{ const w = S.makeWorld(cfg), v = L(w, [P('probe', 0, 0), P('solar', 1, 0)]) /* painel preso de lado */; const s1 = S.toggleSolar(w, v), s2 = S.toggleSolar(w, v);
  check(s1 !== s2 && typeof s1 === 'boolean', 'painel solar alterna abrir/fechar'); const u = L(S.makeWorld(cfg), [P('probe', 0, 0)]); check(S.toggleSolar(w, u) === null, 'sem painel: nada a alternar'); }

// ── janela de transferência: esperar o tempo indicado e queimar Hohmann leva ao encontro com a Luna
{ const w = S.makeWorld(cfg), T = w.bodies.terra, M = w.bodies.luna, v = L(w, [P('probe', 0, 0)]); orbit(v, T, 100000);
  const tw = S.transferWindow(w, v, M); check(tw != null && tw >= 0 && tw < 2 * Math.PI / (Math.sqrt(T.mu / Math.pow(T.radius + 1e5, 3)) - M.n) + 1, 'janela de transferência dentro de um período sinódico (' + (tw | 0) + ' s)');
  for (let t = 0; t < tw;) { const d = Math.min(2, tw - t); S.stepWorld(w, d, { rot: 0 }); t += d; }
  const r = Math.hypot(v.x, v.y), a = (r + M.orbit.a) / 2, vp = Math.sqrt(T.mu * (2 / r - 1 / a)), sp = Math.hypot(v.vx, v.vy); v.vx *= vp / sp; v.vy *= vp / sp;
  let hit = false; for (let i = 0; i < 40000 && !hit; i++) { S.stepWorld(w, 5, { rot: 0 }); if (v.body === 'luna') hit = true; }
  check(hit, 'seguindo a janela, a sonda entra na esfera da Luna');
  const u = L(S.makeWorld(cfg), [P('probe', 0, 0)]); orbit(u, T, 100000); u.vx = -u.vx; u.vy = -u.vy; check(S.transferWindow(w, u, M) === null, 'órbita retrógrada: sem janela'); }

// ── paraquedas: não abre acima da altitude de abertura nem subindo; fecha ao pousar
{ const w = S.makeWorld(cfg), T = w.bodies.terra, v = L(w, [P('pod', -1, 0), P('chute', -1, 2, 1)]), def = cfg.parts.find(p => p.id === 'chute');
  v.landed = false; v.age = 100; v.sas = 'off'; const r = T.radius + def.deployAlt + 3000; v.x = r; v.y = 0; v.vx = 0; v.vy = T.omega * r; v.ang = -Math.PI / 2; w.active = v;
  let openAlt = null; for (let i = 0; i < 100000 && !v.dead && !v.landed; i++) { S.stepWorld(w, 0.05, { rot: 0 }); if (openAlt == null && v.parts.some(p => p.deployed)) openAlt = Math.hypot(v.x, v.y) - T.radius; }
  check(openAlt != null && openAlt <= def.deployAlt + 1 && openAlt > def.deployAlt - 500, 'paraquedas automático abre ao cruzar ' + def.deployAlt + ' m descendo (abriu a ' + (openAlt | 0) + ' m)');
  check(v.landed && !v.dead, 'pousa inteiro');
  for (let i = 0; i < 40; i++) S.stepWorld(w, 0.05, { rot: 0 }); check(!v.parts.some(p => p.deployed), 'paraquedas fecha depois do pouso'); }

// ── salvar/restaurar: o mundo restaurado continua igual
{ const w = S.makeWorld(cfg), T = w.bodies.terra, v = L(w, [P('eng_hawk', -1, 0, 1), P('tank_l', -1, 1), P('pod', -1, 5)]); orbit(v, T, 200000); w.active = v;
  for (let i = 0; i < 50; i++) S.stepWorld(w, 1, { rot: 0 });
  const w2 = S.restore(cfg, JSON.parse(JSON.stringify(S.serialize(w)))), v2 = w2.vessels.find(x => x.id === v.id) || w2.active;
  for (let i = 0; i < 200; i++) { S.stepWorld(w, 1, { rot: 0 }); S.stepWorld(w2, 1, { rot: 0 }); }
  const d = Math.hypot(v.x - v2.x, v.y - v2.y); check(d < 1e-3, 'restaurar e seguir 200 s: diferença ' + d.toExponential(1) + ' m'); }
process.exit(ok ? 0 : 1);
