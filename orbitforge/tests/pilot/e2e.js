// Ponta a ponta no MESMO mundo: nave A (relé/estação) sobe e fica em órbita da Terra; nave B (mesmo projeto) é lançada depois, vai à Luna,
// é capturada, e a rede de comunicações liga B → A → Terra. Sem teletransporte: só gás, estágio, SAS e salto de tempo sem empuxo.
const path = __dirname + '/../../app/src/main/assets/www/';
const D = require(path + 'data.js'), S = require(path + 'sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg);
const des = D.designs.find(x => /Relé \/ módulo/.test(x.name));
const say = m => console.log(`[T+${(w.t / 60).toFixed(1).padStart(7)} min] ${m}`);
const el = v => S.elements(w, v), step = dt => S.stepWorld(w, dt, { rot: 0 });
const tankLow = v => v.parts.filter(p => p.def.type === 'tank' && p.gy < 14).reduce((s, p) => s + p.fuel, 0);
function ascend(name) {
  let v = S.launch(w, des); v.name = name; w.active = v; S.stage(w, v); v.sas = 'hold'; v.throttle = 1;
  let phase = 'ascent', staged = false;
  for (let i = 0; i < 900000 && !v.dead; i++) {
    const B = w.bodies[v.body], r = Math.hypot(v.x, v.y), a = r - B.radius, e = el(v), radAng = Math.atan2(v.y, v.x) - Math.PI / 2, sp = S.surfaceSpeed(w, v);
    if (phase === 'ascent') {
      if (a < 800) { v.sas = 'hold'; v.holdAng = radAng; } else if (sp < 160 || a < 1000) { v.sas = 'hold'; v.holdAng = radAng - 0.35; } else v.sas = 'pro';
      v.throttle = (a < 35000 && sp > 400 + a * 0.03) ? 0.35 : 1;
      if (!staged && tankLow(v) <= 1) { S.stage(w, v); staged = true; v = w.active; }
      if (e.bound && e.apAlt >= 110000) { v.throttle = 0; phase = 'coast'; }
    } else if (phase === 'coast') { v.sas = 'pro'; v.throttle = 0; if (a > 70000 && (v.x * v.vx + v.y * v.vy) / r < 15) phase = 'circ'; }
    else {
      const vr = (v.x * v.vx + v.y * v.vy) / r, pro = Math.atan2(-v.vx, v.vy), f = Math.max(0, Math.min(0.9, -vr / 60)), dd = Math.atan2(Math.sin(radAng - pro), Math.cos(radAng - pro));
      v.sas = 'hold'; v.holdAng = pro + f * dd; v.throttle = Math.min(1, Math.max(0.15, (95000 - e.peAlt) / 30000));
      if (e.peAlt > 90000) { v.throttle = 0; v.sas = 'off'; return v; }
    }
    step(0.02 * ((phase === 'coast' && a > 75000) ? 30 : 1));
  }
  throw new Error('ascensão falhou: ' + name);
}
const A = ascend('Estação Alfa'); say(`${A.name} em órbita: Pe ${(el(A).peAlt / 1000).toFixed(0)} km, Ap ${(el(A).apAlt / 1000).toFixed(0)} km`);
const Bv = ascend('Relé lunar'); say(`${Bv.name} em órbita (lançado depois, no mesmo mundo): Pe ${(el(Bv).peAlt / 1000).toFixed(0)} km; naves vivas ${w.vessels.filter(v => !v.dead).length}`);
const aRef = w.vessels.find(v => v.name === 'Estação Alfa'); const B = w.vessels.find(v => v.name === 'Relé lunar');
w.active = B; const moon = w.bodies.luna;
// plano de TLI em cópias do mundo
const clone = () => { const c = S.restore(cfg, S.serialize(w)); c.active = c.vessels.find(v => v.name === 'Relé lunar'); return c; };
function evalPlan(off, dv) { const c = clone(); for (let t = 0; t < off; t += Math.min(10, off - t)) S.stepWorld(c, Math.min(10, off - t), { rot: 0 });
  let v = c.active; const sp = Math.hypot(v.vx, v.vy); v.vx += v.vx / sp * dv; v.vy += v.vy / sp * dv;
  for (let t = 0; t < 120000; t += 20) { S.stepWorld(c, 20, { rot: 0 }); v = c.vessels.find(x => x.name === 'Relé lunar'); if (!v || v.dead) return null; if (v.body === 'luna') return S.elements(c, v).peAlt; } return null; }
const tw = S.transferWindow(w, B, moon); let best = null;
for (let o = Math.max(0, tw - 300); o <= tw + 700; o += 6) { const pe = evalPlan(o, 860); if (pe != null && pe > 30000 && pe < 300000 && (!best || Math.abs(pe - 90000) < Math.abs(best.pe - 90000))) best = { o, pe }; }
if (!best) throw new Error('sem janela de TLI'); say(`Plano de transferência: janela em ${(best.o / 60).toFixed(1)} min, Pe previsto na Luna ${(best.pe / 1000).toFixed(0)} km`);
const t0 = w.t, thr = 70000, burnT = 860 / (thr / B.m) * 0.95;
B.sas = 'pro'; while (w.t < t0 + best.o - burnT / 2 - 30) step(Math.min(10, t0 + best.o - burnT / 2 - 30 - w.t)); while (w.t < t0 + best.o - burnT / 2) step(0.5);
const dv0 = S.currentDv(w, B); B.throttle = 1; say('Ignição de transferência (prógrada)'); let n = 0; while (n++ < 20000 && dv0 - S.currentDv(w, B) < 855) step(0.05); B.throttle = 0; B.sas = 'off';
say(`Corte: Δv gasto ${(dv0 - S.currentDv(w, B)).toFixed(0)} m/s; sinal da nave: ${S.hasSignal(w, B) ? 'sim (via ' + (S.commsChain(w, B) || []).join(' → ') + ')' : 'não'}`);
// coast até a esfera da Luna, com uma correção de meio de curso calculada em cópia
let corr = false; n = 0;
while (!B.dead && B.body === 'terra' && n++ < 4e5) { step(20);
  if (!corr && w.t > t0 + best.o + 3 * 3600) { corr = true; let bc = null;
    for (let d = -40; d <= 40; d += 2) { const c = clone(); let v = c.active; const sp = Math.hypot(v.vx, v.vy); v.vx += v.vx / sp * d; v.vy += v.vy / sp * d;
      for (let t = 0; t < 9e4 && !v.dead; t += 20) { S.stepWorld(c, 20, { rot: 0 }); v = c.vessels.find(x => x.name === 'Relé lunar'); if (v.body === 'luna') { const pe = S.elements(c, v).peAlt; if (pe > 25000 && (!bc || Math.abs(pe - 70000) < Math.abs(bc.pe - 70000))) bc = { d, pe }; break; } } }
    say('Correção de meio de curso: ' + JSON.stringify(bc));
    if (bc && bc.d) { B.sas = bc.d > 0 ? 'pro' : 'retro'; for (let q = 0; q < 30; q++) step(0.5); const s0 = Math.hypot(B.vx, B.vy); B.throttle = 0.4; for (let k = 0; k < 2000 && Math.abs(Math.hypot(B.vx, B.vy) - s0) < Math.abs(bc.d); k++) step(0.05); B.throttle = 0; B.sas = 'off'; } } }
say('bateria ' + B.charge.toFixed(0) + '/' + B.batCap + ' Wh, solar ' + B.solarW + ' W, consumo ' + B.drawW + ' W, balanço ' + (B.powerW||0).toFixed(0) + ' W');
say(`Na esfera da Luna: Pe ${(el(B).peAlt / 1000).toFixed(0)} km; sinal: ${S.hasSignal(w, B) ? 'sim' : 'NÃO (sem relé alcançável)'}`);
const vrad = () => (B.x * B.vx + B.y * B.vy) / Math.hypot(B.x, B.y);
n = 0; while (!B.dead && vrad() < 0 && n++ < 1e6) { const tl = (el(B).alt - el(B).peAlt) / Math.max(50, Math.abs(vrad())); if (tl < 90) B.sas = 'retro'; if (tl < 9) break; step(Math.min(30, tl / 3)); }
B.throttle = 1; n = 0; while (!B.dead && n++ < 600) { step(0.05); const e = el(B); if (e.bound && e.apAlt < 1500000) break; if (e.bound && e.peAlt < 8000) break; } B.throttle = 0;
say(`Captura: Pe ${(el(B).peAlt / 1000).toFixed(0)} km, Ap ${(el(B).apAlt / 1000).toFixed(0)} km, corpo ${B.body}`);
// cobertura: durante 20 min (passos de 5 s) mede quando a sonda lunar tem sinal, quando é pela estação e se, nesses instantes, sem a estação não haveria sinal
let up = 0, viaA = 0, needA = 0, blind = 0, example = null; const tot = 240; B.sas = 'off';
for (let k = 0; k < tot; k++) { step(5); if (S.hasSignal(w, B)) { up++; const ch = S.commsChain(w, B); if (ch.includes('Estação Alfa')) { viaA++; example = example || ch.join(' → ');
    const a0 = aRef.charge; aRef.charge = 0; w._cn = null; if (!S.hasSignal(w, B)) needA++; aRef.charge = a0; w._cn = null; } } else blind++; }
say(`Em 20 min: ${up} amostras com sinal (${viaA} pela estação, ${needA} delas só possíveis por causa dela) e ${blind} sem sinal (atrás da Luna); ex.: ${example}`);
const ok = B.body === 'luna' && !B.dead && !aRef.dead && needA > 0 && blind > 0;
console.log(ok ? 'OK   e2e (a estação em órbita da Terra dá sinal à sonda lunar quando a Luna bloqueia a visada direta)' : 'FAIL e2e'); process.exit(ok ? 0 : 1);
