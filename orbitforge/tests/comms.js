// Comunicações: telemetria só com enlace; cadeia Terra → estação → relé → nave na Luna
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg);
const mk = (n) => ({ name: 'N', parts: [{ pid: 'probe', x: 0, y: 0, stage: 99 }, { pid: 'battery', x: 0, y: 1, stage: 99 }, { pid: 'solar', x: 0, y: 2, stage: 99 }].concat(n) });
const core = (id) => [{ pid: 'probe', x: 0, y: 0, stage: 99 }, { pid: 'battery', x: 0, y: 1, stage: 99 }, { pid: 'solar', x: -3, y: 2, stage: 99 }, { pid: id, x: 0, y: 2, stage: 99 }];
const st = S.launch(w, { name: 'Estação', parts: core('ant_l') }, { angle: 0.0 });
const rl = S.launch(w, { name: 'Relé lunar', parts: core('ant_l') }, { angle: 1.0 });
const small = S.launch(w, { name: 'Sonda', parts: core('ant_s') }, { angle: 2.0 });
const ok = [];
const chk = (n, c) => { ok.push(c); console.log(c ? 'ok  ' : 'FAIL', n); };
const T = w.bodies.terra, L = w.bodies.luna;
const orbit = (v, body, r, th) => { const B = w.bodies[body]; v.body = body; v.landed = false; v.x = r * Math.cos(th); v.y = r * Math.sin(th); const vc = Math.sqrt(B.mu / r); v.vx = -vc * Math.sin(th); v.vy = vc * Math.cos(th); v.charge = v.batCap; v.sas = 'off'; };
w.t = 0;
const lunaAbs = S.bodyAbs ? S.bodyAbs(w, L, 0) : { x: L.orbit.a * Math.cos(L.orbit.phase || 0), y: L.orbit.a * Math.sin(L.orbit.phase || 0) };
const th = Math.atan2(lunaAbs.y, lunaAbs.x);
const put = () => { // estação em órbita baixa da Terra (lado da Luna); relé no lado da Terra da Luna; sonda no mesmo lado
  orbit(st, 'terra', T.radius + 3e5, th); orbit(rl, 'luna', L.radius + 1e5, th + Math.PI); orbit(small, 'luna', L.radius + 1e5, th + Math.PI + 0.4); w._cn = null; };
put();
chk('cadeia Terra → estação → relé → sonda', S.hasSignal(w, small) && S.commsChain(w, small).length === 4);
console.log('cadeia:', S.commsChain(w, small).join(' → '));
rl.charge = 0; w._cn = null; chk('sem energia no relé, a sonda perde o sinal', !S.hasSignal(w, small)); rl.charge = rl.batCap;
st.charge = 0; w._cn = null; const rlDirect = S.hasSignal(w, rl); console.log('relé direto à Terra sem estação:', rlDirect); st.charge = st.batCap; w._cn = null;
orbit(small, 'luna', L.radius + 1e5, th); w._cn = null; chk('a Luna bloqueia a linha: sonda no lado oculto sem sinal', !S.hasSignal(w, small));
w.S.commsMode = false; chk('regra desligada: sempre sinal', S.hasSignal(w, small)); w.S.commsMode = true;
put(); small.vx += 0; small.charge = 0; w._cn = null; chk('nave sem energia não tem sinal', !S.hasSignal(w, small));
console.log(ok.every(Boolean) ? 'OK   comms' : 'FAIL comms'); process.exit(ok.every(Boolean) ? 0 : 1);
