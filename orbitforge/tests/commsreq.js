// Comunicação obrigatória (carreira): sonda sem enlace não obedece; nave tripulada sempre obedece; liga de novo com enlace
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
let bad = 0; const chk = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const mkw = req => { const cfg = S.buildConfig(D, []); cfg.settings.commsRequired = req; return S.makeWorld(cfg); };
const mk = (pid, x, y, st) => ({ pid, x, y, stage: st == null ? 99 : st });
const probe = w => { const v = S.launch(w, { name: 'P', parts: [mk('eng_spark', 0, 0, 1), mk('tank_slim', 0, 1), mk('probe', 0, 4), mk('battery', 0, 5)] }); return v; };
const crew = w => S.launch(w, { name: 'C', parts: [mk('pod', -1, 5), mk('tank_l', -1, 1), mk('eng_hawk', -1, 0, 1), mk('battery', 1, 5)] });
const farOrbit = (w, v) => { const L = w.bodies.luna, r = L.radius + 1e5, sp = Math.sqrt(L.mu / r); v.body = 'luna'; v.landed = false; v.x = r; v.y = 0; v.vx = 0; v.vy = sp; v.age = 10; v.charge = v.batCap; w._cn = null; };
const run = (w, v, n) => { for (let i = 0; i < n; i++) S.stepWorld(w, 0.1, { rot: 0 }); };
// 1) decolagem na Terra: tem enlace, comanda normalmente
{ const w = mkw(true); const v = probe(w); w.active = v; v.throttle = 1; S.stage(w, v); run(w, v, 40); chk(!v.noLink && v.throttle > 0 && S.elements(w, v).alt > 50, 'na Terra o enlace existe: a sonda obedece (alt ' + Math.round(S.elements(w, v).alt) + ')'); }
// 2) sonda longe sem relé: motor desliga e sinaliza
{ const w = mkw(true); const v = probe(w); w.active = v; farOrbit(w, v); S.stage(w, v); v.throttle = 1; run(w, v, 10);
  chk(!S.hasSignal(w, v) && v.noLink === true && v.throttle === 0, 'sonda sem enlace na Luna: motor bloqueado (throttle ' + v.throttle + ')');
  chk(w.events.some(e => /Sem enlace/.test(e.msg)), 'aviso “Sem enlace” emitido'); }
// 3) regra desligada (sandbox): obedece mesmo sem enlace
{ const w = mkw(false); const v = probe(w); w.active = v; farOrbit(w, v); S.stage(w, v); v.throttle = 1; run(w, v, 10); chk(!v.noLink && v.throttle === 1, 'sandbox: sonda sem enlace obedece'); }
// 4) tripulada: sempre obedece
{ const w = mkw(true); const v = crew(w); w.active = v; farOrbit(w, v); S.stage(w, v); v.throttle = 1; run(w, v, 10); chk(!S.hasSignal(w, v) && !v.noLink && v.throttle === 1, 'cápsula tripulada sem enlace continua obedecendo'); }
// 5) volta o enlace: libera
{ const w = mkw(true); const v = probe(w); w.active = v; farOrbit(w, v); run(w, v, 5); chk(v.noLink, 'bloqueada sem enlace');
  v.body = 'terra'; v.x = w.bodies.terra.radius + 3e5; v.y = 0; w._cn = null; const T = w.bodies.terra, sp = Math.sqrt(T.mu / v.x); v.vx = 0; v.vy = sp; run(w, v, 5); chk(!v.noLink && w.events.some(e => /restabelecido/.test(e.msg)), 'enlace volta: comandos liberados'); }
console.log(bad ? 'FAIL commsreq' : 'OK   commsreq'); process.exit(bad ? 1 : 0);
