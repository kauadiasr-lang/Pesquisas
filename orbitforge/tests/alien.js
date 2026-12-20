// Itens alienígenas: cada um com sua mecânica própria
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
let bad = 0; const ck = (ok, m) => { if (!ok) { bad++; console.log('FAIL ' + m); } else console.log('ok   ' + m); };
const mk = () => { const w = S.makeWorld(S.buildConfig(D, [])); return w; };
const step = (w, n, dt, ctl) => { for (let i = 0; i < n; i++) S.stepWorld(w, dt || 0.05, ctl || { rot: 0 }); };
const orbitAt = (w, v, alt) => { const B = w.bodies[v.body], r = B.radius + alt, sp = Math.sqrt(B.mu / r); v.landed = false; v.x = 0; v.y = r; v.vx = sp; v.vy = 0; v.ang = 0; v.angVel = 0; };
const solid = [{ pid: 'pod', x: -1, y: 2, stage: 99 }];
// 1) antena passiva: sem bateria, só a Sussurro mantém contato
{ const w = mk(); const a = S.launch(w, { name: 'a', parts: [{ pid: 'tank_s', x: -1, y: 0, stage: 99 }, { pid: 'pod', x: -1, y: 2, stage: 99 }, { pid: 'ant_w', x: -0.5, y: 4, stage: 99 } /* antena presa pela base, em cima da cápsula (0.35.1) */] });
  orbitAt(w, a, 300000); a.charge = 0; step(w, 20); ck(S.hasSignal(w, a) === true || (S.commsNet(w).info[a.id] && S.commsNet(w).info[a.id].hops >= 0), 'antena Sussurro liga sem bateria (órbita 300 km)');
  const w2 = mk(); const b = S.launch(w2, { name: 'b', parts: [{ pid: 'tank_s', x: -1, y: 0, stage: 99 }, { pid: 'pod', x: -1, y: 2, stage: 99 }] }); orbitAt(w2, b, 6.2e6); b.charge = 0; step(w2, 5);
  ck(!S.hasSignal(w2, b), 'sem antena passiva e sem bateria: sem sinal'); }
// 2) motor Mastiga-Pedra: enche pousado, queima pedras, não usa tanque
{ const w = mk(); const v = S.launch(w, { name: 'r', parts: [{ pid: 'eng_rock', x: -1, y: 0, stage: 0 }, { pid: 'pod', x: -1, y: 2, stage: 99 }] });
  step(w, 200); const eng = v.parts.find(p => p.def.id === 'eng_rock'); ck(eng.fuel > 50, 'funil enche pousado (' + eng.fuel.toFixed(0) + ' kg)');
  S.stage(w, v); v.throttle = 1; const f0 = eng.fuel; step(w, 1); ck(v.thrustN > 1000 && eng.fuel < f0 && !v.dead, 'queima pedra e gera empuxo (' + Math.round(v.thrustN) + ' N)'); }
// 3) escudo Casca-Rocha: queima e solta
{ const w = mk(); const v = S.launch(w, { name: 's', parts: [{ pid: 'shield_rock', x: -1, y: 0, stage: 99 }, { pid: 'pod', x: -1, y: 0.25, stage: 99 }] });
  const sh0 = v.shield; v.landed = false; v.x = 0; v.y = w.bodies.terra.radius + 38000; v.vx = 3000; v.vy = -1500; v.ang = Math.PI; v.T = 300; v.heatTol = 1e9;
  step(w, 200); const sp = v.parts.find(p => p.def.ablative); ck(sp && sp.abl < 1 && v.shield < sh0, 'placas queimam (abl ' + (sp ? sp.abl.toFixed(2) : '?') + ', escudo ' + sh0.toFixed(2) + '→' + v.shield.toFixed(2) + ')');
  const T0 = v.T; ck(S.jettison(w, v) && v.T < T0 && !v.parts.some(p => p.def.ablative), 'soltar leva calor (' + Math.round(T0) + '→' + Math.round(v.T) + ' K)'); }
// 4) Tanque-Bomba
{ const w = mk(); const A = S.launch(w, { name: 'A', parts: [{ pid: 'tank_pump', x: -1, y: 0, stage: 99 }, { pid: 'pod', x: -1, y: 3, stage: 99 }, { pid: 'solar_l', x: 1, y: 3, stage: 99 }] });
  orbitAt(w, A, 300000); const B2 = S.launch(w, { name: 'B', parts: [{ pid: 'tank_s', x: -1, y: 0, stage: 99 }, { pid: 'pod', x: -1, y: 2, stage: 99 }] }, {}); B2.landed = false; B2.body = A.body; B2.x = A.x + 20; B2.y = A.y; B2.vx = A.vx; B2.vy = A.vy; B2.ang = 0; B2.angVel = 0;
  w.active = A; B2.parts.forEach(p => { if (p.def.type === 'tank') p.fuel = 0; }); A.charge = A.batCap; A.pump = true; const fa = A.parts.reduce((a, p) => a + (p.def.type === 'tank' ? p.fuel : 0), 0); step(w, 100, 0.1);
  const fb = B2.parts.reduce((a, p) => a + (p.def.type === 'tank' ? p.fuel : 0), 0); ck(fb > 100, 'bomba transferiu ' + fb.toFixed(0) + ' de ' + fa.toFixed(0) + ' kg'); }
// 5) Raio de Cristal
{ const w = mk(); const A = S.launch(w, { name: 'A', parts: [{ pid: 'tank_s', x: -1, y: 0, stage: 99 }, { pid: 'pod', x: -1, y: 2, stage: 99 }, { pid: 'solar_beam', x: 1, y: 2, stage: 99 }] });
  orbitAt(w, A, 300000); const B2 = S.launch(w, { name: 'B', parts: [{ pid: 'tank_s', x: -1, y: 0, stage: 99 }, { pid: 'pod', x: -1, y: 2, stage: 99 }] }); B2.landed = false; B2.body = A.body; B2.x = A.x + 5000; B2.y = A.y; B2.vx = A.vx; B2.vy = A.vy; B2.ang = 0; B2.angVel = 0; w.active = A;
  B2.charge = 0; A.charge = A.batCap; A.beam = true; step(w, 60, 1); ck(B2.charge > 0.05, 'feixe carregou a outra nave (' + B2.charge.toFixed(2) + ' Wh)'); }
// 6) Pata-Âncora
{ const w = mk(); const v = S.launch(w, { name: 'L', parts: [{ pid: 'leg_anchor', x: -2, y: 0, stage: 99 }, { pid: 'tank_s', x: -1, y: 0, stage: 99 }, { pid: 'pod', x: -1, y: 2, stage: 99 }] });
  v.anchored = true; step(w, 100, 0.5); ck(v.anchored && v.rocks > 50, 'âncora minera pedras (' + (v.rocks || 0).toFixed(0) + ' kg)'); }
// 7) Pouso assistido
{ const w = mk(); const v = S.launch(w, { name: 'P', parts: [{ pid: 'eng_rock', x: -1, y: 0, stage: 0 }, { pid: 'probe_cyc', x: -1, y: 2, stage: 99 }, { pid: 'leg', x: -2, y: 0, stage: 99 }, { pid: 'leg', x: 1, y: 0, stage: 99 }] });
  const eng = v.parts.find(p => p.def.id === 'eng_rock'); eng.fuel = 1500; S.stage(w, v); const B = w.bodies.luna; v.body = 'luna'; v.landed = false; v.x = 0; v.y = B.radius + 9000; v.vx = 0; v.vy = -80; v.ang = 0; v.holdAng = 0; v.throttle = 0; v.charge = v.batCap; v.assist = true;
  for (let i = 0; i < 3000 && !v.landed && !v.dead; i++) S.stepWorld(w, 0.1, { rot: 0 }); ck(v.landed && !v.dead, 'pouso assistido na Luna (landed=' + v.landed + ', dead=' + v.dead + ', ' + (v.reason || '') + ')'); }
// 8) Garra
{ const w = mk(); const A = S.launch(w, { name: 'A', parts: [{ pid: 'tank_s', x: -1, y: 0, stage: 99 }, { pid: 'pod', x: -1, y: 2, stage: 99 }, { pid: 'claw', x: -1, y: 4, stage: 99 }] });
  orbitAt(w, A, 300000); const B2 = S.launch(w, { name: 'B', parts: [{ pid: 'tank_s', x: -1, y: 0, stage: 99 }, { pid: 'pod', x: -1, y: 2, stage: 99 }] }); B2.landed = false; B2.body = A.body; B2.x = A.x + 15; B2.y = A.y; B2.vx = A.vx + 0.2; B2.vy = A.vy; B2.ang = 0; B2.angVel = 0; w.active = A;
  const n0 = A.parts.length; const r = S.capture(w, A); ck(r.ok && A.parts.length === n0 + 2 && w.vessels.length === 1, 'garra captura nave sem porta: ' + (r.msg || 'ok'));
  step(w, 20); ck(!A.dead, 'conjunto estável'); ck(S.releaseClaw(w, A) && w.vessels.filter(v => !v.dead).length === 2, 'solta e a nave volta a ser separada'); }
console.log(bad ? 'FAIL alien' : 'OK   alien'); process.exit(bad ? 1 : 0);
