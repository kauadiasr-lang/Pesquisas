// Habilidades de voo da tripulação (0.36.2): cada uma só vale com v.sk[id] (posto pela interface quando o tripulante está a bordo).
// Compara a mesma situação com e sem a habilidade.
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []); let ok = true; const ck = (c, m) => { if (!c) ok = false; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const P = (pid, x, y, stage = 99, fx) => ({ pid, x, y, stage, fx });
const mk = (parts, sk, cf) => { const w = S.makeWorld(cf || cfg), v = S.launch(w, { name: 't', parts }); w.active = v; if (sk) v.sk = { [sk]: true }; return { w, v }; };
const orbit = (w, v, alt) => { const B = w.bodies.terra, r = B.radius + alt, sp = Math.sqrt(B.mu / r); v.landed = false; v.age = 100; v.sas = 'off'; v.x = r; v.y = 0; v.vx = 0; v.vy = sp; v.angVel = 0; v.throttle = 0; v.ang = 0; };
const run = (w, n, dt, ctl) => { for (let i = 0; i < n; i++) S.stepWorld(w, dt, ctl || { rot: 0 }); };
const fuel = v => v.parts.reduce((a, p) => a + (p.def.type === 'tank' ? p.fuel || 0 : 0), 0);
const ROCK = [P('eng_hawk', -1, 0, 1), P('tank_l', -1, 1), P('pod', -1, 5)];
// 12 Poupador: mesma queima, 10% menos combustível
{ const r = sk => { const { w, v } = mk(ROCK, sk); orbit(w, v, 300000); S.stage(w, v); v.throttle = 1; const f0 = fuel(v); run(w, 100, 0.02); return f0 - fuel(v); };
  const a = r(), b = r(12); ck(Math.abs(b / a - 0.9) < 0.01, 'Poupador: gastou ' + b.toFixed(1) + ' kg em vez de ' + a.toFixed(1) + ' (×' + (b / a).toFixed(3) + ')');
  const { w, v } = mk(ROCK); S.stage(w, v); const d0 = S.currentDv(w, v); v.sk = { 12: true }; ck(Math.abs(S.currentDv(w, v) / d0 - 1 / 0.9) < 1e-9, 'Poupador: Δv do painel sobe 11%'); }
// 1 Mão firme: o toque de giro entra em rampa; o SAS segura mais firme
{ const r = (sk, n) => { const { w, v } = mk([P('pod', -1, 0), P('battery', -1, -1)], sk); orbit(w, v, 300000); v.charge = v.batCap; run(w, n, 0.02, { rot: 1 }); return Math.abs(v.angVel); };
  const a = r(0, 3), b = r(1, 3); ck(b < 0.5 * a, 'Mão firme: no começo do toque gira mais suave (' + b.toFixed(4) + ' × ' + a.toFixed(4) + ' rad/s)');
  const s = sk => { const { w, v } = mk([P('pod', -1, 0), P('battery', -1, -1)], sk); orbit(w, v, 300000); v.charge = v.batCap; v.sas = 'hold'; v.holdAng = v.ang + 0.05; let e = 0; for (let i = 0; i < 150; i++) { S.stepWorld(w, 0.02, { rot: 0 }); e += Math.abs(v.holdAng - v.ang) * 0.02; } return e; };
  const c = s(0), d = s(1); ck(d < 0.97 * c, 'Mão firme: SAS chega no alvo mais rápido (erro acumulado ' + d.toFixed(4) + ' × ' + c.toFixed(4) + ' rad·s)'); }
// 15 Painel solar esperto: +20% de geração
{ const r = sk => { const { w, v } = mk([P('pod', -1, 0), P('battery', -1, -1), P('solar', 1, 0)], sk); orbit(w, v, 300000); v.x = -v.x; v.vy = -v.vy; /* lado iluminado */ v.solarWant = true; v.charge = 0; run(w, 300, 0.05); return v.charge; };
  const a = r(), b = r(15); ck(a > 0 && b / a > 1.15 && b / a < 1.25, 'Painel solar esperto: carregou ' + b.toFixed(2) + ' × ' + a.toFixed(2) + ' Wh'); }
// 14 Transferência rápida: bomba 2×
{ const r = sk => { const w = S.makeWorld(cfg); const A = S.launch(w, { name: 'A', parts: [P('tank_pump', -1, 0), P('pod', -1, 3), P('solar_l', 1, 3)] }); w.active = A; orbit(w, A, 300000); if (sk) A.sk = { 14: true };
    const B2 = S.launch(w, { name: 'B', parts: [P('tank_s', -1, 0), P('pod', -1, 2)] }, {}); B2.landed = false; B2.body = A.body; B2.x = A.x + 20; B2.y = A.y; B2.vx = A.vx; B2.vy = A.vy; B2.ang = 0; B2.angVel = 0; B2.parts.forEach(p => { if (p.def.type === 'tank') p.fuel = 0; });
    A.charge = A.batCap; A.pump = true; run(w, 20, 0.1); return fuel(B2); };
  const a = r(), b = r(14); ck(a > 0 && Math.abs(b / a - 2) < 0.05, 'Transferência rápida: passou ' + b.toFixed(1) + ' × ' + a.toFixed(1) + ' kg'); }
// 8 Acoplador: porta a 6 m (fora do alcance normal de 5 m) vira candidata
{ const r = sk => { const w = S.makeWorld(cfg); const A = S.launch(w, { name: 'A', parts: [P('pod', -1, 0), P('port', -1, 2)] }); w.active = A; orbit(w, A, 300000); if (sk) A.sk = { 8: true };
    const B2 = S.launch(w, { name: 'B', parts: [P('port', -1, 0), P('pod', -1, 1)] }, {}); const pa = A.parts.find(p => p.def.port), pb = B2.parts.find(p => p.def.port);
    Object.assign(B2, { landed: false, body: A.body, ang: 0, angVel: 0, vx: A.vx, vy: A.vy, x: A.x, y: A.y + pa.ly - pb.ly + 6 }); return S.dockCandidate(w, A); };
  ck(!r() && !!r(8), 'Acoplador: alcance 40% maior (porta a 6 m)'); }
// 9 Piloto de rover: −20% de energia andando
{ const R = [P('wheel_s', -2, 0), P('wheel_s', 1, 0, 99, true), P('rover_cab', -1, 0), P('battery_l', -1, 1)];
  const r = sk => { const { w, v } = mk(R, sk); v.charge = v.batCap; run(w, 40, 0.05, { rot: 0 }); const c0 = v.charge; run(w, 200, 0.05, { rot: 0, drive: 1 }); return { used: c0 - v.charge, moved: v.drvV }; };
  const a = r(), b = r(9); ck(a.used > 0 && b.used < a.used * 0.95 && Math.abs(b.moved - a.moved) < 1e-6, 'Piloto de rover: gastou ' + b.used.toFixed(3) + ' × ' + a.used.toFixed(3) + ' Wh, mesma velocidade'); }
// 16 Soldador: aguenta 25% mais carga lateral no ar (acha o limite sem a habilidade e testa um pouco abaixo dele)
{ const side = (sk, lim) => { const { w, v } = mk(ROCK, sk); w.S.maxLatG = lim; const B = w.bodies.terra, r = B.radius + 8000; v.landed = false; v.age = 100; v.sas = 'off'; v.x = r; v.y = 0; v.vx = 0; v.vy = 500; v.ang = 0.5; v.angVel = 0; run(w, 30, 0.02); return !v.dead && w.vessels.filter(q => !q.dead).length === 1; };
  let lo = 0.05, hi = 60; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (side(0, m)) hi = m; else lo = m; }
  const L = hi / 1.12; ck(!side(0, L) && side(16, L), 'Soldador: abaixo do limite (' + hi.toFixed(2) + ' g → ' + L.toFixed(2) + ' g) sem ele quebra, com ele aguenta'); }
// 7 Mestre da órbita: Δv por estágio a partir do estado atual = análise do projeto
{ const des = D.designs[0]; /* Foguete Alfa, 2 estágios */
  const w = S.makeWorld(cfg); let v; try { v = S.launch(w, des); } catch (e) { v = null; }
  if (!v || S.validateDesign(w, des).length) ck(false, 'Mestre da órbita: projeto de teste inválido ' + JSON.stringify(v ? S.validateDesign(w, des) : 'launch'));
  else { w.active = v; S.stage(w, v); const rows = S.stageDvLeft(w, v), ref = S.stageAnalysis(w, des), tot = rows.reduce((a, x) => a + x.dv, 0), tref = ref.reduce((a, x) => a + x.dv, 0);
    ck(rows.length === ref.filter(x => x.dv > 1).length && Math.abs(tot / tref - 1) < 0.02, 'Mestre da órbita: ' + rows.map(x => x.dv.toFixed(0)).join(' + ') + ' m/s ≈ análise ' + tref.toFixed(0) + ' m/s');
    ck(w.vessels.length === 1 && v.parts.length === des.parts.length, 'Mestre da órbita: a conta não mexe na nave de verdade'); } }
// 25 Astrônomo: janelas para os outros planetas; no instante da janela o ângulo de fase é o de Hohmann
{ const { w, v } = mk(ROCK); const ws = S.planetWindows(w, v); ck(ws.length >= 3 && ws.every(x => x.t >= 0 && isFinite(x.t)), 'Astrônomo: ' + ws.map(x => x.name + ' ' + (x.t / 86400).toFixed(1) + ' d').join(', '));
  const x = ws[0], B = w.bodies.terra, T = w.bodies[x.id], ang = (X, t) => (X.orbit.phase || 0) + X.n * t, t1 = w.t + x.t, need = Math.PI - T.n * x.tH, ph = ang(T, t1) - ang(B, t1), err = Math.abs(Math.atan2(Math.sin(ph - need), Math.cos(ph - need)));
  ck(err < 1e-6, 'Astrônomo: na janela para ' + x.name + ' a fase bate com Hohmann (erro ' + err.toExponential(1) + ' rad)'); }
// sem tripulação (v.sk ausente) nada muda: é o que mantém as referências de física (golden)
console.log(ok ? 'skills: OK' : 'skills: FALHOU'); process.exit(ok ? 0 : 1);
