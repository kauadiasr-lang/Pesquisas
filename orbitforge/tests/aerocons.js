// Regressões achadas testando todas as peças (0.32.27):
// (1) o editor e o voo concordam sobre a estabilidade aerodinâmica (antes, motores largos/laterais na base multiplicavam a força do nariz:
//     o editor dizia "estável" e o foguete capotava mesmo com aletas);
// (2) choque proporcional à massa: um pedaço leve atingido por uma nave pesada quebra só o pedaço;
// (3) contato entre naves a cada subpasso: o resultado não depende da taxa de quadros.
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []); let ok = true; const check = (c, m) => { if (!c) ok = false; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const P = (pid, x, y, stage = 99, fx) => ({ pid, x, y, stage, fx });
const H = [P('eng_hawk', -1, 0, 1), P('tank_l', -1, 1), P('pod', -1, 5)], big = [P('dec_r', 1, 3, 99), P('eng_big', 2, 3, 1), P('dec_r', -2, 3, 99), P('eng_big', -6, 3, 1, true)]; /* motor só prende pelo topo: de lado vai em desacoplador radial (0.35.1) */
const cases = { 'foguete simples': H, 'com aletas': H.concat([P('fin', 1, 1), P('fin', -2, 1, 99, true)]), 'motores laterais': H.concat(big), 'motores laterais + aletas': H.concat(big, [P('fin', 1, 0), P('fin', -2, 0, 99, true)]), 'aletas na base': H.concat([P('fin', 1, 0), P('fin', -2, 0, 99, true)]) };
for (const [n, parts] of Object.entries(cases)) {
  const w = S.makeWorld(cfg), v = S.launch(w, { name: n, parts }), B = w.bodies.terra, an = S.analyze(w, { name: n, parts }); v.landed = false; const r = B.radius + 2000; v.x = 0; v.y = r;
  const tq = a => { v.ang = a * Math.PI / 180; v.vx = -B.omega * r; v.vy = 300; v.angVel = 0; return S.aeroLoads(w, v, B, S.densityAt(B, 2000)).tau; };
  const stableFlight = tq(3) < 0 && tq(-3) > 0, stableEditor = an.aeroMargin > 0;
  check(stableFlight === stableEditor, n + ': editor diz ' + (stableEditor ? 'estável' : 'instável') + ' (margem ' + an.aeroMargin.toFixed(2) + ') e o voo ' + (stableFlight ? 'estabiliza' : 'desestabiliza'));
}
{ const w = S.makeWorld(cfg), parts = H.concat(big, [P('fin', 1, 0), P('fin', -2, 0, 99, true)]), v = S.launch(w, { name: 'f', parts }); w.active = v; v.sas = 'radial'; v.throttle = 1; S.stage(w, v); let mx = 0;
  for (let i = 0; i < 300 && !v.dead; i++) { S.stepWorld(w, 0.02, { rot: 0 }); mx = Math.max(mx, Math.abs(Math.atan2(Math.sin(v.ang - Math.atan2(v.y, v.x) + Math.PI / 2), Math.cos(v.ang - Math.atan2(v.y, v.x) + Math.PI / 2)))); }
  check(!v.dead && mx < 5 * Math.PI / 180, 'motores laterais + aletas, empuxo 20× o peso: sobe reto (inclinação máx ' + (mx * 57.3).toFixed(1) + '°)' + (v.dead ? ' — ' + v.reason : '')); }
const crash = (mA, mBparts, rel) => { const w = S.makeWorld(cfg), T = w.bodies.terra, a = S.launch(w, { name: 'A', parts: mA }), b = mBparts.some(q => q.pid === 'pod') ? S.launch(w, { name: 'B', parts: mBparts }) : (() => { const k = S.newVessel(w, S.instParts(w, { parts: mBparts }), 'Anel'); w.vessels.push(k); return k; })(); w.active = a;
  for (const v of [a, b]) { const r = T.radius + 300000; v.landed = false; v.age = 100; v.sas = 'off'; v.x = r; v.y = 0; v.vx = 0; v.vy = Math.sqrt(T.mu / r); v.ang = 0; v.angVel = 0; }
  b.x = a.x + 6; b.vx = a.vx - rel; a.ign = {}; b.ign = {}; for (let i = 0; i < 200 && !(a.dead || b.dead); i++) S.stepWorld(w, 0.01, { rot: 0 }); for (let i = 0; i < 20; i++) S.stepWorld(w, 0.01, { rot: 0 }); return [a.dead, b.dead]; };
{ const [ad, bd] = crash(H.concat([P('tank_l', -1, 7)]), [P('dec', -1, 0)], 14); check(!ad && bd, 'anel de 60 kg a 14 m/s contra foguete de 7 t: quebra só o anel (foguete ' + (ad ? 'destruído' : 'inteiro') + ', anel ' + (bd ? 'quebrado' : 'inteiro') + ')'); }
{ const [ad, bd] = crash(H, H, 20); check(ad && bd, 'duas naves iguais a 20 m/s: as duas quebram (como antes)'); }
{ const run = fps => { const w = S.makeWorld(cfg), T = w.bodies.terra, a = S.launch(w, { name: 'A', parts: H }), b = S.launch(w, { name: 'B', parts: H }); w.active = a;
    for (const v of [a, b]) { const r = T.radius + 300000; v.landed = false; v.age = 100; v.sas = 'off'; v.x = r; v.y = 0; v.vx = 0; v.vy = Math.sqrt(T.mu / r); v.ang = 0; v.angVel = 0; v.ign = {}; }
    b.x = a.x + 4; b.y = a.y - 3; b.vx = a.vx - 2; b.vy = a.vy + 3; // encosta devagar (2 m/s) deslizando (3 m/s)
    const dt = 1 / fps; for (let i = 0; i * dt < 4; i++) S.stepWorld(w, dt, { rot: 0 });
    return { dv: Math.hypot(b.vx - a.vx, b.vy - a.vy), w: b.angVel, dead: a.dead || b.dead }; };
  const r60 = run(60), r30 = run(30), r144 = run(144), d1 = Math.abs(r30.dv - r60.dv), d2 = Math.abs(r144.dv - r60.dv);
  check(!r60.dead && d1 < 0.15 && d2 < 0.15, 'contato lento entre naves: velocidade relativa final 30/60/144 fps = ' + [r30, r60, r144].map(r => r.dv.toFixed(2)).join(' / ') + ' m/s (não depende da taxa de quadros)'); }
{ // tempo acelerado ×5 (quadros de 0,1 s, subpassos de 0,02 s): duas sondas a 60 m/s não podem atravessar uma à outra entre dois quadros (antes: 11 de 17 atravessavam)
  let miss = 0, n = 0;
  for (let off = 30; off < 36; off += 0.37) { n++; const w = S.makeWorld(cfg), T = w.bodies.terra, a = S.launch(w, { name: 'A', parts: [P('probe', 0, 0)] }), b = S.launch(w, { name: 'B', parts: [P('probe', 0, 0)] }); w.active = a;
    for (const v of [a, b]) { const r = T.radius + 300000; v.landed = false; v.age = 100; v.sas = 'off'; v.x = r; v.y = 0; v.vx = 0; v.vy = Math.sqrt(T.mu / r); v.ang = 0; v.angVel = 0; v.ign = {}; }
    b.y = a.y + off; b.vy = a.vy - 60; let met = false; for (let i = 0; i < 20; i++) { S.stepWorld(w, 0.1, { rot: 0 }); if (a.dead || b.dead) met = true; } if (!met) miss++; }
  check(miss === 0, 'tempo acelerado: sondas a 60 m/s colidem em vez de se atravessar (' + miss + ' de ' + n + ' atravessaram)'); }
process.exit(ok ? 0 : 1);
