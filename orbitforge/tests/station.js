// Estação montada por acoplagem: o módulo de energia/antena, depois de acoplado ao núcleo, dá alcance à estação toda e fecha a cadeia até a Luna
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg);
const V = S.launch(w, { name: 'Estação', parts: [{ pid: 'probe', x: 0, y: 0, stage: 99 }, { pid: 'battery', x: 0, y: 1, stage: 99 }, { pid: 'port', x: 0, y: 2, stage: 99 }, { pid: 'port', x: 0, y: 3, stage: 99 }, { pid: 'solar', x: -3, y: 4, stage: 99 }, { pid: 'ant_l', x: 0, y: 4, stage: 99 }] });
const Rl = S.launch(w, { name: 'Relé', parts: [{ pid: 'probe', x: 0, y: 0, stage: 99 }, { pid: 'battery', x: 0, y: 1, stage: 99 }, { pid: 'solar', x: -3, y: 2, stage: 99 }, { pid: 'ant_l', x: 0, y: 2, stage: 99 }] }, { angle: 1 });
const Pr = S.launch(w, { name: 'Sonda', parts: [{ pid: 'probe', x: 0, y: 0, stage: 99 }, { pid: 'battery', x: 0, y: 1, stage: 99 }, { pid: 'ant_s', x: 0, y: 2, stage: 99 }] }, { angle: 2 });
const T = w.bodies.terra, L = w.bodies.luna, ok = [];
const chk = (n, c) => { ok.push(!!c); console.log(c ? 'ok  ' : 'FAIL', n); };
const orbit = (v, body, r, th) => { const B = w.bodies[body]; v.body = body; v.landed = false; v.x = r * Math.cos(th); v.y = r * Math.sin(th); const vc = Math.sqrt(B.mu / r); v.vx = -vc * Math.sin(th); v.vy = vc * Math.cos(th); v.charge = v.batCap; v.sas = 'off'; v.ang = th - Math.PI / 2; v.angVel = 0; };
S.undock(w, V); const parts = w.vessels.filter(v => v.parts.some(p => p.def.port)); const A = parts.find(v => v.parts.some(p => p.def.id === 'probe')), B = parts.find(v => v !== A);
chk('núcleo e módulo de antena são naves separadas', A && B && A !== B);
const th = Math.atan2(L.orbit.a * Math.sin(L.orbit.phase || 0), L.orbit.a * Math.cos(L.orbit.phase || 0));
{ const r0 = T.radius + 3e5, tx = r0 * Math.cos(th), ty = r0 * Math.sin(th), vc = Math.sqrt(T.mu / r0), tvx = -vc * Math.sin(th), tvy = vc * Math.cos(th);
  const dx = tx - A.x, dy = ty - A.y; for (const v of [A, B]) { v.body = 'terra'; v.landed = false; v.x += dx; v.y += dy; v.vx = tvx; v.vy = tvy; v.angVel = 0; v.sas = 'off'; v.charge = v.batCap || 0; v.ang = 0; } B.vx = tvx; B.vy = tvy; }
orbit(Rl, 'luna', L.radius + 1e5, th + Math.PI); orbit(Pr, 'luna', L.radius + 1e5, th + Math.PI + 0.4);
w.t = 0; w._cn = null; w.active = Pr;
chk('antes de acoplar: a sonda não tem sinal (relé não alcança a estação sem antena)', !S.hasSignal(w, Pr));
// aproximação lenta e acoplamento
B.vy += 0.5; for (let i = 0; i < 200; i++) S.stepWorld(w, 0.05, { rot: 0 }); B.vy = A.vy - 0.25; B.vx = A.vx; let r = null;
for (let i = 0; i < 6000 && !r; i++) { S.stepWorld(w, 0.05, { rot: 0 }); if (S.dockCandidate(w, A)) { const d = S.dock(w, A); if (d.ok) r = d; } }
chk('acoplou', !!r);
const N = r && r.vessel; if (N) { N.charge = N.batCap; N.sas = 'off'; }
w._cn = null; w.t += 0;
chk('estação acoplada herda a antena parabólica', N && N.antR >= 3e7);
// reposiciona o relé/sonda como antes (o passo de acoplagem andou no tempo)
const th2 = Math.atan2(L.orbit.a * Math.sin((L.orbit.phase || 0) + L.n * w.t), L.orbit.a * Math.cos((L.orbit.phase || 0) + L.n * w.t));
orbit(Rl, 'luna', L.radius + 1e5, th2 + Math.PI); orbit(Pr, 'luna', L.radius + 1e5, th2 + Math.PI + 0.4); w._cn = null;
const chain = N && S.commsChain(w, Pr); console.log('cadeia:', chain && chain.join(' → '));
chk('cadeia fecha: Terra → Estação → Relé → Sonda', chain && chain.length === 4);
console.log(ok.every(Boolean) ? 'OK   station' : 'FAIL station'); process.exit(ok.every(Boolean) ? 0 : 1);
