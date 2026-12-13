// Etapa 1 — passo fixo + acumulador + interpolação (OFStep). Não testa fórmulas físicas (cobertas por golden/outros testes):
// testa que o número/tamanho dos passos não depende do FPS, que a trajetória é a mesma, e as proteções (stall, pausa, interpolação).
const path = require('path'), W = path.resolve(__dirname, '../app/src/main/assets/www/');
const D = require(W + '/data.js'), S = require(W + '/sim.js'), O = require(W + '/timestep.js');
let bad = 0; const ck = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
const mk = () => { const w = S.makeWorld(S.buildConfig(D, [])), v = S.launch(w, D.designs[0]); v.sas = 'hold'; v.throttle = 1; S.stage(w, v); return { w, v }; };
const st = (v) => [v.x, v.y, v.vx, v.vy, v.ang];
// padrões de quadros (segundos por quadro) somando ~T de tempo real
const pat = {
  hz30: () => 1 / 30, hz60: () => 1 / 60, hz144: () => 1 / 144, hz120: () => 1 / 120,
  jitter: (() => { let s = 12345; return () => { s = (s * 1664525 + 1013904223) >>> 0; return 1 / 90 + (s / 4294967296) * 0.03; }; })(),
};
function runNew(name, T, warp) {
  const { w, v } = mk(), stp = O.create(), f = pat[name]; let real = 0, maxStepsFrame = 0;
  while (real < T) { const dt = f(); real += dt; const a = O.advance(stp, w, dt, h => S.stepWorld(w, h * (warp || 1), { rot: 0 })); maxStepsFrame = Math.max(maxStepsFrame, a.n); }
  return { w, v, stp, real, maxStepsFrame };
}
function runOld(name, T) { const { w, v } = mk(), f = pat[name]; let real = 0; while (real < T) { const dt = Math.min(0.05, f()); real += dt; S.stepWorld(w, dt, { rot: 0 }); } return { w, v, real }; }
const T = 60;
// 1) mesma trajetória para qualquer FPS: o estado depois de N passos fixos é idêntico ao da referência com N passos fixos
for (const name of Object.keys(pat)) {
  const r = runNew(name, T), n = Math.round(r.w.t / O.H);
  ck(Math.abs(r.w.t - n * O.H) < 1e-9, name + ': tempo simulado não é múltiplo do passo (' + r.w.t + ')');
  ck(r.real - r.w.t >= -1e-9 && r.real - r.w.t < O.H + 1e-9, name + ': defasagem de tempo > 1 passo: real ' + r.real + ' sim ' + r.w.t);
  const ref = mk(); for (let i = 0; i < n; i++) S.stepWorld(ref.w, O.H, { rot: 0 });
  const a = st(r.v), b = st(ref.v); let d = 0; for (let i = 0; i < 5; i++) d = Math.max(d, Math.abs(a[i] - b[i]));
  ck(d < 1e-6, name + ': trajetória difere da referência de passo fixo (' + d + ')');
  ck(r.maxStepsFrame <= 5, name + ': mais de 5 passos num quadro');
  console.log(name.padEnd(7), 'passos', r.stp.steps, 'descartados', r.stp.dropped, 'max/quadro', r.maxStepsFrame, 'alt', (Math.hypot(r.v.x, r.v.y) - 6371000).toFixed(1), 'v', Math.hypot(r.v.vx, r.v.vy).toFixed(3));
}
// 2) precisão: erro de posição contra uma referência fina (passo 0,005 s) NO MESMO tempo simulado; novo não pode ser pior que o antigo
{ const fine = (t) => { const { w, v } = mk(); const n = Math.round(t / 0.005); for (let i = 0; i < n; i++) S.stepWorld(w, 0.005, { rot: 0 }); return v; };
  const err = (r) => { const f = fine(r.w.t), v = r.v; return Math.hypot(v.x - f.x, v.y - f.y); }; const out = [];
  for (const name of ['hz30', 'hz60', 'hz144', 'jitter']) { const n = runNew(name, T), o = runOld(name, T), en = err(n), eo = err(o); out.push(name + ' novo ' + en.toFixed(3) + ' m | antigo ' + eo.toFixed(3) + ' m');
    ck(en < 3.0, name + ': erro contra a referência fina > 3 m (' + en + ') — o mesmo erro de integração do passo de 1/60 s existe no código antigo a 60 Hz (1,4 m em ~10 km de trajetória)'); ck(en <= eo + 0.05, name + ': novo pior que antigo (' + en + ' vs ' + eo + ')'); }
  console.log('erro de posição vs ref. fina após ' + T + ' s de subida:\n  ' + out.join('\n  ')); }
// 3) travamento longo: o atraso é descartado, nunca acumulado (máx. 5 passos), e o quadro seguinte é normal
{ const { w } = mk(), stp = O.create(); let a = O.advance(stp, w, 5, h => S.stepWorld(w, h, { rot: 0 }));
  ck(a.n === 5 && w.t < 5 * O.H + 1e-9, 'stall de 5 s: deve rodar no máximo 5 passos (rodou ' + a.n + ')'); ck(stp.acc < O.H, 'acumulador deve ficar < 1 passo após o stall'); ck(stp.dropped > 0, 'stall deve registrar descarte');
  a = O.advance(stp, w, 1 / 60, h => S.stepWorld(w, h, { rot: 0 })); ck(a.n <= 1, 'quadro normal após stall roda ≤1 passo'); }
// 4) quadro rápido não roda passo; alpha cresce; pausa/reset zera
{ const { w } = mk(), stp = O.create(); let n = 0, al = []; for (let i = 0; i < 12; i++) { const a = O.advance(stp, w, 1 / 144, h => { S.stepWorld(w, h, { rot: 0 }); }); n += a.n; al.push(a.alpha); }
  ck(n === 5 || n === 4, 'a 144 Hz, 12 quadros ≈ 5 passos (foi ' + n + ')'); ck(al.every(a => a >= 0 && a < 1), 'alpha fora de [0,1)'); O.reset(stp); ck(stp.acc === 0 && !stp.haveNext, 'reset deve zerar'); }
// 4b) quadros de exatamente 1/60 s (com ruído de ponto flutuante nos carimbos) geram exatamente 1 passo por quadro, desde o primeiro
{ const { w } = mk(), stp = O.create(); let n = 0; const P0 = 1000; let prev = P0; for (let k = 1; k <= 600; k++) { const now = P0 + k * 1000 / 60, dt = (now - prev) / 1000; prev = now; n += O.advance(stp, w, dt, h => S.stepWorld(w, h, { rot: 0 })).n; }
  ck(n === 600, '60 Hz exatos: esperado 600 passos em 600 quadros, houve ' + n); ck(Math.abs(w.t - 10) < 1e-6, '60 Hz exatos: tempo simulado ' + w.t); }
// 5) vista interpolada: entre prev e atual, restaura exatamente, não interpola nave nova/troca de corpo/salto
{ const { w, v } = mk(), stp = O.create(); for (let i = 0; i < 30; i++) O.advance(stp, w, 1 / 60, h => S.stepWorld(w, h, { rot: 0 }));
  const x1 = v.x, y1 = v.y, ang1 = v.ang, t1 = w.t, p = stp.prev.get(v.id), rs = O.view(stp, w, 0.5, O.H);
  ck(Math.abs(v.x - (p.x + x1) / 2) < 1e-6 && Math.abs(v.y - (p.y + y1) / 2) < 1e-6, 'vista: posição deve ser o ponto médio'); ck(Math.abs(w.t - (stp.prevT + t1) / 2) < 1e-9, 'vista: tempo interpolado');
  rs(); ck(v.x === x1 && v.y === y1 && v.ang === ang1 && w.t === t1, 'restauração deve ser exata (bit a bit)');
  const real = v.x; stp.prev.get(v.id).x -= 1e6; const r2 = O.view(stp, w, 0.5, O.H); ck(v.x === real, 'salto grande: não interpola'); r2(); stp.prev.get(v.id).x += 1e6;
  stp.prev.get(v.id).body = 'outro'; const r3 = O.view(stp, w, 0.5, O.H); ck(v.x === real, 'troca de corpo: não interpola'); r3(); stp.prev.delete(v.id); const r4 = O.view(stp, w, 0.5, O.H); ck(v.x === real, 'nave nova: não interpola'); r4();
  const a1 = { ang: 3.1 }, arcOK = (() => { const s = { vessels: [{ id: 9, dead: false, body: 'terra', x: 0, y: 0, vx: 0, vy: 0, ang: -3.1 }], t: 1 }, q = O.create(); q.prev = new Map([[9, { body: 'terra', x: 0, y: 0, ang: 3.1 }]]); q.haveNext = true; q.prevT = 1 - O.H; const r = O.view(q, s, 0.5, O.H); const ok = Math.abs(Math.abs(s.vessels[0].ang) - Math.PI) < 0.05; r(); return ok; })(); ck(arcOK, 'ângulo deve interpolar pelo arco curto'); }
// 6) warp: passo fixo escala dt por warp; tempo simulado = real × warp (±1 passo)
{ const r = runNew('hz60', 10, 5); ck(Math.abs(r.w.t - r.real * 5) < O.H * 5 + 1e-6, 'warp 5: tempo simulado ≈ 5× real (' + r.w.t + ')'); }
console.log(bad ? 'TIMESTEP: REPROVADO' : 'TIMESTEP: OK'); process.exit(bad ? 1 : 0);
