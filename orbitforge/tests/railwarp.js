// 0.33.9: tempo acelerado até ×2 000 000. Em ×100 000 o jogo travava: cada passo de 1/60 s virava até 500 subpassos de RK4 em cada nave.
// Agora, com a nave ativa no espaço e passo grande, cada nave no vácuo anda "em trilhos" (órbita kepleriana exata, com subpassos só o bastante
// para não pular a entrada na atmosfera nem a influência de uma lua). Este teste mede custo, precisão, encontro com a Luna e a descida.
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []); let ok = true; const check = (c, m) => { if (!c) ok = false; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const W2M = 2000000 / 60, W100K = 100000 / 60;
function circ(alt, extra) {
  const w = S.makeWorld(cfg); S.launch(w, D.designs[0]); const v = w.active, B = w.bodies[v.body], r = B.radius + alt;
  v.landed = false; v.age = 10; v.x = r; v.y = 0; v.vx = 0; v.vy = Math.sqrt(B.mu / r); v.throttle = 0; v.sas = 'off';
  for (let i = 0; i < (extra || 0); i++) { S.launch(w, D.designs[0]); const d = w.active, rr = B.radius + 400000 + i * 20000; d.landed = false; d.age = 10; d.x = 0; d.y = rr; d.vx = -Math.sqrt(B.mu / rr); d.vy = 0; d.throttle = 0; }
  w.active = v; return { w, v, B, r };
}
{ // 1) custo: ×2 000 000 com 30 naves em órbita, por passo de 1/60 s
  const { w } = circ(300000, 29); const t0 = process.hrtime.bigint(); for (let i = 0; i < 60; i++) S.stepWorld(w, W2M, { rot: 0 }); const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 60;
  check(ms < 8, 'custo de um passo a ×2 000 000 com 30 naves em órbita: ' + ms.toFixed(2) + ' ms (limite 8 ms; antes ×100 000 já passava de centenas)');
  check(w.vessels.filter(v => !v.dead).length === 30, 'nenhuma nave em órbita estável se perdeu (' + w.vessels.filter(v => !v.dead).length + '/30)');
}
{ // 2) precisão: 300 km por 1 000 000 s a ×2 000 000 contra a órbita analítica
  const { w, v, B, r } = circ(300000); const n = Math.sqrt(B.mu / r ** 3); for (let i = 0; i < 30; i++) S.stepWorld(w, W2M, { rot: 0 });
  const e = Math.hypot(v.x - r * Math.cos(n * w.t), v.y - r * Math.sin(n * w.t)); check(e < 5, 'órbita de 300 km após ' + Math.round(w.t) + ' s: erro ' + e.toFixed(3) + ' m da analítica (limite 5 m)');
  check(!v.dead && !v.landed && v.body === 'terra', 'nave continua em órbita da Terra');
}
function lunaShot(dtStep, maxSteps) { // transferência de Hohmann que chega ao apoastro junto com a Luna (apoastro 1500 km aquém do centro dela)
  const { w, v, B } = circ(300000), L = w.bodies.luna, r1 = B.radius + 300000, r2 = L.orbit.a - 1500000, a = (r1 + r2) / 2, tt = Math.PI * Math.sqrt(a ** 3 / B.mu);
  const s = S.bodyRel(w, L, w.t + tt), th = Math.atan2(s.y, s.x) - Math.PI, vp = Math.sqrt(B.mu * (2 / r1 - 1 / a));
  v.x = r1 * Math.cos(th); v.y = r1 * Math.sin(th); v.vx = -vp * Math.sin(th); v.vy = vp * Math.cos(th);
  let tIn = null, pe = null; for (let i = 0; i < maxSteps && !v.dead; i++) { S.stepWorld(w, dtStep, { rot: 0 }); if (v.body === 'luna' && tIn == null) { tIn = w.t; pe = S.elements(w, v).peAlt; break; } }
  return { tIn, pe };
}
{ // 3) encontro com a Luna: o salto de ×2 000 000 entra na influência dela como o passo pequeno (300 s, caminho antigo de RK4)
  const ref = lunaShot(300, 4000), fast = lunaShot(W2M, 400), fast2 = lunaShot(W100K, 4000);
  check(ref.tIn != null, 'referência (passo de 300 s) entra na Luna em ' + Math.round(ref.tIn) + ' s, periastro ' + Math.round(ref.pe / 1000) + ' km');
  for (const [nm, f] of [['×2 000 000', fast], ['×100 000', fast2]]) {
    check(f.tIn != null && Math.abs(f.tIn - ref.tIn) < Math.max(W2M, 1500) + 600, nm + ': entra na Luna em ' + (f.tIn == null ? '—' : Math.round(f.tIn)) + ' s');
    check(f.pe != null && Math.abs(f.pe - ref.pe) < 0.05 * Math.abs(ref.pe) + 20000, nm + ': periastro na Luna ' + (f.pe == null ? '—' : Math.round(f.pe / 1000)) + ' km (referência ' + Math.round(ref.pe / 1000) + ' km)');
  }
}
{ // 4) descida: órbita com periastro dentro da atmosfera; a ×2 000 000 a nave para na faixa de passo fino (não atravessa o ar num passo só)
  const { w, v, B } = circ(300000), r1 = B.radius + 300000, r2 = B.radius + 20000, a = (r1 + r2) / 2; v.vy = Math.sqrt(B.mu * (2 / r1 - 1 / a));
  let fineAt = null; for (let i = 0; i < 20 && !v.dead; i++) { S.stepWorld(w, W2M, { rot: 0 }); if (S.fine(w, v)) { fineAt = Math.hypot(v.x, v.y) - B.radius; break; } }
  check(fineAt != null && fineAt > 40000 && fineAt < 60000 && !v.dead, 'descida: o salto para na entrada da faixa fina a ' + (fineAt == null ? '—' : Math.round(fineAt / 1000)) + ' km (atmosfera 45 km), nave inteira');
}
{ // 5) tempo normal e warp baixo não mudam (o caminho em trilhos só entra acima de 400 s por passo)
  const a = circ(300000), b = circ(300000); for (let i = 0; i < 200; i++) { S.stepWorld(a.w, 1000 / 60, { rot: 0 }); S.stepWorld(b.w, 1000 / 60, { rot: 0 }); }
  check(a.v.x === b.v.x && a.v.vy === b.v.vy, '×1000: determinístico e pelo caminho de sempre');
}
if (!ok) { console.log('railwarp: FALHOU'); process.exit(1); } console.log('railwarp: OK');
