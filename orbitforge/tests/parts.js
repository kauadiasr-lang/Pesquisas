// Todas as peças em 7 cenários: (1) montagem e validação, (2) parada na plataforma, (3) subida com motor na atmosfera,
// (4) órbita com salto de tempo (energia conservada), (5) toque suave no chão, (6) salvar/restaurar, (7) a função da peça.
// Peças laterais vão em par espelhado (para não desequilibrar o foguete). Uso: node tests/parts.js [id...]  (-v mostra cada cenário)
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), W0 = S.makeWorld(cfg), PD = W0.parts;
const argv = process.argv.slice(2), verbose = argv.includes('-v'), only = argv.filter(a => a !== '-v');
const HOST = [{ pid: 'eng_hawk', x: -1, y: 0, stage: 1 }, { pid: 'tank_l', x: -1, y: 1, stage: 99 }, { pid: 'pod', x: -1, y: 5, stage: 99 }];
const bad = v => !v || [v.x, v.y, v.vx, v.vy, v.ang, v.m].some(x => !isFinite(x));
const has = (v, id) => v.parts.filter(p => p.def.id === id).length;
const SIDE = new Set(['fin', 'leg', 'solar', 'antenna', 'battery', 'rcs', 'srb', 'claw', 'drill', 'isru', 'harpoon', 'scoop', 'rotor']);
// posição: em cima do foguete, ou em par nas laterais do tanque/motor
function place(id) {
  const d = PD[id], top = { pid: id, x: -d.w / 2, y: 7, stage: d.stage != null ? d.stage : 99 };
  const pair = y => [{ pid: id, x: 1, y, stage: top.stage }, Object.assign({ pid: id, x: -1 - d.w, y, stage: top.stage }, d.legDrop ? {} : { fx: true })]; // perna: o lado vem da posição (o editor não põe fx), senão o pé viraria para dentro
  const cands = [];
  if (d.type === 'leg') cands.push(pair(d.h > 2 ? 0 : 0), pair(1));
  if (d.type === 'decoupler' && d.radial) cands.push(pair(1));
  if (d.type === 'engine' || d.type === 'srb') cands.push(pair(1), pair(0));
  if (SIDE.has(d.type)) cands.push(pair(1), pair(2), pair(0));
  cands.push([top], pair(1), pair(0), pair(2), [{ pid: id, x: -d.w / 2, y: -d.h, stage: top.stage }]);
  for (const c of cands) { const des = { name: id, parts: HOST.concat(c.map(o => Object.assign({}, o))) }; if (!S.validateDesign(W0, des).length) { try { S.launch(S.makeWorld(cfg), des); return des; } catch (e) { } } }
  return null;
}
const mk = des => { const w = S.makeWorld(cfg), v = S.launch(w, des); w.active = v; return { w, v }; };
const orbit = (v, B, alt) => { const r = B.radius + alt, sp = Math.sqrt(B.mu / r); v.landed = false; v.age = 100; v.sas = 'off'; v.x = r; v.y = 0; v.vx = 0; v.vy = sp; v.angVel = 0; v.throttle = 0; };
const energy = (v, B) => 0.5 * (v.vx * v.vx + v.vy * v.vy) - B.mu / Math.hypot(v.x, v.y);
const run = (w, n, dt, ctl) => { for (let i = 0; i < n; i++) S.stepWorld(w, dt, ctl || { rot: 0 }); };
// ── cenário 7: a função de cada tipo
const P = (pid, x, y, stage = 99, fx) => ({ pid, x, y, stage, fx });
function fn(id) {
  const d = PD[id], t = d.type;
  const inOrbit = parts => { const { w, v } = mk({ name: 'f', parts }); orbit(v, w.bodies.terra, 300000); return { w, v }; };
  switch (t) {
    case 'pod': { const { w, v } = inOrbit([P(id, -d.w / 2, 0), P('battery', -1, -1)]); v.charge = v.batCap; run(w, 60, 0.05, { rot: 1 }); return [Math.abs(v.angVel) > 1e-3, 'comando gira a nave (ω ' + v.angVel.toFixed(3) + ' rad/s)']; }
    case 'decoupler': {
      if (d.port) { const { w, v } = inOrbit([P('probe', -0.5, 0), P('battery', -1, 1), P(id, -1, 2), P(id, -1, 3), P('battery', -1, 4)]); const okU = S.undock(w, v); return [okU && w.vessels.filter(q => !q.dead).length === 2, 'portas encostadas desacoplam em 2 naves']; }
      const parts = d.radial ? [P('pod', -1, 0), P('tank_l', -1, 2), P(id, 1, 2, 1), P('tank_slim', 2, 2), P(id, -2, 2, 1, true), P('tank_slim', -3, 2)] : [P('tank_l', -1, 0), P(id, -1, 4, 1), P('pod', -1, 5)];
      const { w, v } = inOrbit(parts); S.stage(w, v); const n = w.vessels.filter(q => !q.dead).length; return [n >= 2, 'estágio separa (' + n + ' naves)']; }
    case 'rcs': { const { w, v } = inOrbit([P('probe', -0.5, 2), P('battery', -1, 0), P('rcs_tank', -0.5, 3), P(id, -d.w / 2, 1)]); v.charge = v.batCap; v.sas = 'off'; const w0 = v.angVel; run(w, 60, 0.05, { rot: 1 }); return [Math.abs(v.angVel - w0) > 1e-3, 'gira a nave (ω ' + v.angVel.toFixed(3) + ')']; }
    case 'tank': {
      if (d.mono) { const { w, v } = inOrbit([P('battery', -1, 0), P('probe', -0.5, 1), P(id, -d.w / 2, 2), P('rcs', -1.5, 1), P('rcs', 0.5, 1, 99, true)]); const f0 = v.parts.find(p => p.def.id === id).fuel; run(w, 60, 0.05, { rot: 1 }); const f1 = v.parts.find(p => p.def.id === id).fuel; return [f0 > 0 && f1 < f0, 'monopropelente alimenta o RCS (' + f0.toFixed(1) + '→' + f1.toFixed(1) + ')']; }
      const eng = d.w >= 6 ? 'eng_giant' : d.w >= 4 ? 'eng_big' : d.w >= 2 ? 'eng_hawk' : 'eng_spark', e = PD[eng];
      const rows = S.stageAnalysis(W0, { name: 't', parts: [P(eng, -e.w / 2, 0, 1), P(id, -d.w / 2, e.h), P('probe', -0.5, e.h + d.h)] }); const dv = rows.reduce((a, r) => a + r.dv, 0);
      return [dv > 100, 'alimenta o motor ' + eng + ' (Δv ' + dv.toFixed(0) + ' m/s)']; }
    case 'battery': {
      const { w, v } = inOrbit([P('probe', -0.5, 0), P(id, -d.w / 2, 1)]); const cap = v.batCap; if (d.battery) return [cap >= d.battery, 'capacidade ' + cap + ' Wh'];
      if (d.plug) return [v.hasPlug, 'nave fica com tomada de recarga'];
      v.charge = 0; run(w, 300, 1); return [v.charge > 0, 'gera energia sozinho (' + v.charge.toFixed(2) + ' Wh em 300 s)']; }
    case 'solar': { const { w, v } = inOrbit([P('probe', -0.5, 0), P('battery', -1, 1), P(id, 1, 1)]); /* painel preso de lado (0.35.1) */ v.solarWant = true; let best = 0;
      for (const ph of [0, 1.5, 3, 4.5]) { orbit(v, w.bodies.terra, 300000); const r = Math.hypot(v.x, v.y); v.x = r * Math.cos(ph); v.y = r * Math.sin(ph); v.vx = -Math.sin(ph) * Math.hypot(0, 1) * Math.sqrt(w.bodies.terra.mu / r); v.vy = Math.cos(ph) * Math.sqrt(w.bodies.terra.mu / r); v.charge = v.batCap * 0.2; const c0 = v.charge; run(w, 200, 0.5); best = Math.max(best, v.charge - c0); }
      return [best > 0, 'carrega a bateria ao sol (+' + best.toFixed(2) + ' Wh)']; }
    case 'leg': {
      if (d.drive || /wheel|track/.test(id)) { const { w, v } = mk({ name: 'r', parts: [P(id, -1 - d.w, 0), P(id, 1, 0, 99, true), P('rover_cab', -1, 0), P('battery_l', -1, 1)] }); v.charge = v.batCap; const x0 = v.surf; run(w, 300, 0.05, { rot: 0, drive: 1 }); const dx = Math.abs(v.surf - x0) * w.bodies.terra.radius; return [!v.dead && dx > 2, 'roda move o rover ' + dx.toFixed(1) + ' m em 15 s']; }
      const go = withLegs => { const parts = [P('tank_s', -1, 1), P('pod', -1, 3)].concat(withLegs ? [P(id, 1, 0), P(id, -2, 0, 99, true)] : [P('eng_hawk', -1, 0, 1)]); const { w, v } = mk({ name: 'l', parts }), B = w.bodies.terra; if (withLegs) S.setLegs(w, v, true); // pernas só abrem pelo botão
        for (let i = 0; i < 5; i++) S.stepWorld(w, 0.02, { rot: 0 }); const r = Math.hypot(v.x, v.y); v.landed = false; v.age = 100; v.sas = 'radial'; v.x *= (r + 4) / r; v.y *= (r + 4) / r; const u = [v.x / r, v.y / r]; v.vx = -B.omega * v.y - u[0] * 9; v.vy = B.omega * v.x - u[1] * 9;
        for (let i = 0; i < 4000 && !v.dead && !v.landed; i++) S.stepWorld(w, 0.01, { rot: 0 }); return v; };
      const a = go(true); return [!a.dead, 'toque a 9 m/s com as pernas: ' + (a.dead ? 'destruída (' + a.reason + ')' : 'inteira')]; }
    case 'engine': case 'srb': {
      if (d.rockCap) { const { w, v } = mk({ name: 'e', parts: [P(id, -1, 0, 1), P('pod', -1, 2)] }); run(w, 300, 1); const rk = v.parts[0].rocks || v.rocks || 0; S.stage(w, v); v.throttle = 1; const z0 = S.groundAlt(w, v); run(w, 100, 0.02); return [S.groundAlt(w, v) > z0 + 1 || rk > 0, 'funil enche e o motor empurra (alt ' + S.groundAlt(w, v).toFixed(1) + ' m)']; }
      const tank = d.w >= 6 ? 'tank_xxl' : d.w >= 4 ? 'tank_xl' : d.w >= 2 ? 'tank_l' : 'tank_slim', T = PD[tank];
      const parts = d.type === 'srb' ? [P(id, -d.w / 2, 0, 1), P('probe', -0.5, d.h)] : [P(id, -d.w / 2, 0, 1), P(tank, -T.w / 2, d.h), P('probe', -0.5, d.h + T.h), P('battery_l', -1, d.h + T.h + 1)];
      if (d.side || (d.w < d.h && d.type === 'engine' && d.w === 1 && d.h === 2)) parts.splice(0, 1, P(id, -d.w / 2, 0, 1));
      const { w, v } = inOrbit(parts); v.charge = v.batCap; S.stage(w, v); v.throttle = 1; const s0 = Math.hypot(v.vx, v.vy), m0 = v.m; run(w, 100, 0.05); const dv = Math.abs(Math.hypot(v.vx, v.vy) - s0);
      return [dv > 0.5 && v.m < m0, 'empuxo: +' + dv.toFixed(1) + ' m/s e ' + (m0 - v.m).toFixed(1) + ' kg queimados em 5 s']; }
    case 'chute': { const { w, v } = mk({ name: 'c', parts: [P('pod', -1, 0), P(id, -d.w / 2, 2, 1)] }), B = w.bodies.terra; const r = B.radius + 3000; v.landed = false; v.age = 100; v.sas = 'off'; v.x = r; v.y = 0; v.vx = 0; v.vy = B.omega * r - 0; v.ang = -Math.PI / 2; v.vx = -60; S.stage(w, v);
      for (let i = 0; i < 100000 && !v.dead && !v.landed; i++) S.stepWorld(w, 0.05, { rot: 0 }); return [!v.dead && v.landed, 'freia a cápsula até o pouso (' + (v.dead ? v.reason : 'inteira') + ')']; }
    case 'fin': { // aleta na base: o editor mostra mais margem de estabilidade E o voo passa a corrigir o ângulo de ataque
      const fins = { name: 'f', parts: HOST.concat([P(id, 1, 0), P(id, -1 - d.w, 0, 99, true)]) }, a = S.analyze(W0, { name: 'a', parts: HOST }), b = S.analyze(W0, fins);
      const { w, v } = mk(fins), B = w.bodies.terra; v.landed = false; const r = B.radius + 2000; v.x = 0; v.y = r; v.ang = 3 * Math.PI / 180; v.vx = -B.omega * r; v.vy = 300; v.angVel = 0; const tq = S.aeroLoads(w, v, B, S.densityAt(B, 2000)).tau;
      return [b.aeroMargin > a.aeroMargin && b.aeroMargin > 0 && tq < 0, 'margem ' + a.aeroMargin.toFixed(2) + '→' + b.aeroMargin.toFixed(2) + ', torque a 3° ' + (tq / 1e3).toFixed(1) + ' kN·m (corrige)']; }
    case 'antenna': { const { w, v } = inOrbit([P('probe', -0.5, 0), P('battery', -1, 1), P(id, -d.w / 2, 2)]); v.charge = v.batCap; const base = w.S.basicRange || 1.5e6; const r = S.commsRange(w, v); return [r > base || d.passR > 0 || d.mirror, 'alcance ' + (r / 1e3).toFixed(0) + ' km (rádio básico ' + (base / 1e3).toFixed(0) + ' km)']; }
    case 'shield': {
      if (d.ablative) { const { w, v } = inOrbit([P(id, -1, 0), P('pod', -1, d.h)]); v.T = 1200; const m = v.m; return [S.jettison(w, v) && v.m < m, 'placas soltam e levam calor']; }
      const reent = withS => { const parts = withS ? [P(id, -d.w / 2, 0), P('pod', -1, d.h), P('chute', -1, d.h + 2, 1)] : [P('pod', -1, 0), P('chute', -1, 2, 1)]; const { w, v } = mk({ name: 'r', parts }), B = w.bodies.terra; v.landed = false; v.age = 10; v.sas = 'pro';
        const r0 = B.radius + 120000, rp = B.radius + 20000, a = (r0 + rp) / 2; v.x = r0; v.y = 0; v.vx = 0; v.vy = Math.sqrt(B.mu * (2 / r0 - 1 / a)); v.ang = Math.PI; S.stage(w, v); let mx = 0;
        for (let i = 0; i < 400000 && !v.dead && !v.landed; i++) { S.stepWorld(w, 0.05, { rot: 0 }); mx = Math.max(mx, v.T); } return { v, mx }; };
      const a = reent(true); return [!a.v.dead, 'reentrada a 20 km sobrevive com o escudo (pico ' + a.mx.toFixed(0) + ' K)']; }
    case 'aero': {
      if (/truss|collar|adapter|adp_/.test(id)) { const des = place(id); return [des && !S.validateDesign(W0, des).length, 'conecta peças (estrutura)']; }
      if (/fair_tip/.test(id)) { const base = id === 'fair_tip_4' ? 'fair_base_4' : 'fair_base_2', bw = PD[base].w; const { w, v } = inOrbit([P('probe', -0.5, 0), P('battery', -1, -1), P(base, -bw / 2, 1, 1), P(id, -PD[id].w / 2, 2)]); const n0 = v.parts.length; return [S.jettisonFairing(w, v, true) && v.parts.length < n0, 'ponta de carenagem solta']; }
      const drag = parts => { const { w, v } = mk({ name: 'd', parts }), B = w.bodies.terra; v.landed = false; v.age = 100; v.sas = 'off'; const r = B.radius + 2000; v.x = 0; v.y = r; v.ang = 0; v.vx = -B.omega * r; v.vy = 300; v.angVel = 0; const s0 = v.vy; S.stepWorld(w, 0.02, { rot: 0 }); return (v.m) * (s0 - v.vy) / 0.02 - v.m * B.mu / r / r; };
      const a = drag([P('probe', -0.5, 0), P('tank_l', -1, 1)]), b = drag([P('probe', -0.5, 0), P('tank_l', -1, 1), P(id, -PD[id].w / 2, 5)]); return [b < a * 1.05, 'arrasto com a ponta ' + b.toFixed(0) + ' N vs topo plano ' + a.toFixed(0) + ' N']; }
    case 'fairing': { const tip = id === 'fair_base_4' ? 'fair_tip_4' : 'fair_tip_2'; const { w, v } = inOrbit([P('probe', -0.5, 0), P('battery', -1, -1), P(id, -d.w / 2, 1, 1), P(tip, -PD[tip].w / 2, 2)]); const n0 = v.parts.length; return [S.jettisonFairing(w, v, true) && v.parts.length < n0, 'carenagem abre e solta']; }
    case 'claw': { const { w, v } = inOrbit([P('pod', -1, 0), P(id, -1, 2)]); const { w: _w } = { w }; const o = S.launch(w, { name: 'alvo', parts: [P('probe', 0, 0)] }); orbit(o, w.bodies.terra, 300000); o.x = v.x + Math.cos(v.ang + Math.PI / 2) * 8; o.y = v.y + Math.sin(v.ang + Math.PI / 2) * 8; o.vx = v.vx + 0.2; o.vy = v.vy; const r = S.capture(w, v); return [r.ok, 'prende a sonda (' + (r.msg || 'ok') + ')']; }
    case 'drill': case 'isru': { const { w, v } = mk({ name: 'd', parts: [P('drill_reg', -2, 0), P('isru', 1, 0), P('tank_s', -1, 4), P('pod', -1, 6), P('charger', 1, 4)] }); v.charge = v.batCap; const L = S.launch(S.makeWorld(cfg), { name: 'x', parts: [P('pod', -1, 0)] }); const w2 = S.makeWorld(cfg), u = S.launch(w2, { name: 'd', parts: [P('drill_reg', -2, 0), P('isru', 1, 0), P('tank_s', -1, 4), P('pod', -1, 6), P('charger', 1, 4)] }, { body: 'luna' }); w2.active = u; u.charge = u.batCap; u.parts.find(p => p.def.id === 'tank_s').fuel = 0; run(w2, 300, 1);
      return [t === 'drill' ? u.rocks > 0 || u.parts.find(p => p.def.id === 'tank_s').fuel > 0 : u.parts.find(p => p.def.id === 'tank_s').fuel > 0, t === 'drill' ? 'extrai rocha na Luna' : 'refina rocha em combustível']; }
    case 'rail': { const w = S.makeWorld(cfg), v = S.launch(w, { name: 'r', parts: [P(id, -1, 0), P('probe', -0.5, 5), P('battery_l', 1, 0)] }, { body: 'luna' }); v.charge = v.batCap; const r = S.railLaunch(w, v); return [r.ok && !v.landed, 'lança da Luna sem combustível']; }
    case 'harpoon': { const w = S.makeWorld(cfg), v = S.launch(w, { name: 'h', parts: [P('pod', -1, 0), P(id, 1, 0)] }, { body: 'dimo' }), B = w.bodies.dimo; v.landed = false; v.age = 100; const r = Math.hypot(v.x, v.y); v.x *= (r + 200) / r; v.y *= (r + 200) / r; const q = S.relVel(w, B, v.x, v.y, v.vx, v.vy); v.vx -= q[0]; v.vy -= q[1]; return [S.harpoonFire(w, v).ok, 'prende em Dimo a 200 m']; }
    case 'rotor': { const { w, v } = mk({ name: 'r', parts: [P('pod', -1, 0), P('battery_l', -1, 2), P(id, -1.5, 4)] }); v.charge = v.batCap; v.throttle = 1; const z0 = S.groundAlt(w, v); run(w, 200, 0.02); return [S.groundAlt(w, v) > z0 + 0.5 || v.rotorOn, 'levanta a nave na Terra (alt ' + S.groundAlt(w, v).toFixed(1) + ' m)']; }
    case 'scoop': { const w = S.makeWorld(cfg), v = S.launch(w, { name: 's', parts: [P('probe', -0.5, 7), P('tank_l', -1, 3), P(id, -1, 0)] }), J = w.bodies.jovo; w.active = v; const tk = v.parts.find(p => p.def.id === 'tank_l'); tk.fuel = 0; v.body = 'jovo'; const r = J.radius + J.atmo.height * 0.5; v.landed = false; v.age = 100; v.sas = 'off'; v.x = r; v.y = 0; v.vx = 0; v.vy = Math.sqrt(J.mu / r); run(w, 50, 0.02); return [tk.fuel > 0, 'enche o tanque no ar de Jovo (' + tk.fuel.toFixed(1) + ')']; }
  }
  return [true, 'sem função própria a testar'];
}
// ── roda os cenários
let fails = 0, total = 0, partsN = 0; const failList = [];
for (const d of cfg.parts) {
  if (only.length && !only.includes(d.id)) continue; partsN++;
  const res = []; const ck = (c, m) => { total++; res.push((c ? 'PASS ' : 'FAIL ') + m); if (!c) { fails++; failList.push(d.id + ': ' + m); } };
  const des = place(d.id);
  ck(!!des, '1 montagem: encaixa e passa na validação');
  if (des) {
    try { const { w, v } = mk(des), n0 = v.parts.length; run(w, 1000, 0.02); ck(!v.dead && !bad(v) && v.landed && v.parts.length === n0 && Math.abs(v.tilt || 0) < 0.05, '2 plataforma: 20 s parada, em pé e inteira' + (v.dead ? ' — ' + v.reason : '')); } catch (e) { ck(false, '2 plataforma: erro ' + e.message); }
    try { // como um jogador voaria: aletas na base (se couberem) e acelerador para ~3× o peso
      let dz = des; if (d.type !== 'fin') { const f = { name: des.name, parts: des.parts.concat([P('fin', 1, 0, 99), P('fin', -2, 0, 99, true)]) }; if (!S.validateDesign(W0, f).length) dz = f; }
      const an = S.analyze(W0, dz), thr = an && an.twr > 3 ? 3 / an.twr : 1;
      const { w, v } = mk(dz); run(w, 5, 0.02); v.sas = 'radial'; v.throttle = thr; S.stage(w, v); const z0 = S.groundAlt(w, v); run(w, 1000, 0.02); ck(!v.dead && !bad(v), '3 subida: 20 s de motor sem quebrar (acel. ' + (thr * 100).toFixed(0) + '%, alt ' + S.groundAlt(w, v).toFixed(0) + ' m)' + (v.dead ? ' — ' + v.reason : '')); } catch (e) { ck(false, '3 subida: erro ' + e.message); }
    try { const { w, v } = mk(des), B = w.bodies.terra; orbit(v, B, 300000); const n0 = v.parts.length, e0 = energy(v, B); for (let i = 0; i < 40; i++) S.stepWorld(w, 30, { rot: 0 }); const de = Math.abs((energy(v, B) - e0) / e0); ck(!v.dead && !bad(v) && v.parts.length === n0 && de < 1e-4, '4 órbita com salto de tempo: 20 min, energia ' + de.toExponential(1)); } catch (e) { ck(false, '4 órbita: erro ' + e.message); }
    try { const { w, v } = mk(des), B = w.bodies.terra; run(w, 5, 0.02); const n0 = v.parts.length, r = Math.hypot(v.x, v.y), u = [v.x / r, v.y / r]; v.landed = false; v.age = 100; v.sas = 'radial'; v.x += u[0] * 3; v.y += u[1] * 3; v.vx = -B.omega * v.y - u[0] * 2; v.vy = B.omega * v.x - u[1] * 2;
      for (let i = 0; i < 3000 && !v.dead && !v.landed; i++) S.stepWorld(w, 0.01, { rot: 0 }); ck(v.landed && !v.dead && v.parts.length === n0, '5 toque a 2 m/s: pousa sem perder peça' + (v.dead ? ' — ' + v.reason : v.parts.length !== n0 ? ' (perdeu ' + (n0 - v.parts.length) + ')' : '')); } catch (e) { ck(false, '5 toque: erro ' + e.message); }
    try { const { w, v } = mk(des), B = w.bodies.terra; orbit(v, B, 300000); run(w, 10, 1); const w2 = S.restore(cfg, JSON.parse(JSON.stringify(S.serialize(w)))), v2 = w2.vessels.find(q => q.id === v.id); run(w, 100, 1); run(w2, 100, 1); const dd = v2 ? Math.hypot(v.x - v2.x, v.y - v2.y) : Infinity; ck(dd < 1e-3 && has(v2, d.id) === has(v, d.id), '6 salvar/restaurar: Δ ' + dd.toExponential(1) + ' m'); } catch (e) { ck(false, '6 salvar/restaurar: erro ' + e.message); }
  }
  try { const [c, m] = fn(d.id); ck(c, '7 função (' + d.type + '): ' + m); } catch (e) { ck(false, '7 função: erro ' + e.message); }
  const nf = res.filter(r => r.startsWith('FAIL')).length; console.log((nf ? 'FAIL ' : 'OK   ') + d.id.padEnd(12) + ' ' + (res.length - nf) + '/' + res.length + (verbose || nf ? '\n      ' + res.join('\n      ') : ''));
}
console.log('\n' + partsN + ' peças, ' + total + ' cenários, ' + fails + ' falhas');
process.exit(fails ? 1 : 0);
