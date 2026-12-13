/* OFStep — passo fixo de física com acumulador + interpolação visual (Etapa 1).
 * Não altera nenhuma fórmula de sim.js: apenas decide QUANTAS vezes e com QUE dt o Sim.stepWorld é chamado,
 * e fornece uma "vista interpolada" temporária do estado para o desenho. */
(function (root) {
  'use strict';
  const H = 1 / 60, EPS = 1e-9; // EPS: tolerância de 1 ns — evita perder um passo quando o dt do quadro difere de 1/60 só por ruído de ponto flutuante
  function create(o) {
    o = o || {};
    return { h: o.h || H, maxSteps: o.maxSteps || 5, cap: o.cap || 0.1, acc: 0, dropped: 0, steps: 0, frames: 0, prev: null, prevT: 0, haveNext: false };
  }
  // zera o acumulador e a vista (pausa, retomada, troca de tela, novo voo)
  function reset(st) { st.acc = 0; st.prev = null; st.haveNext = false; }
  function snap(w) {
    const m = new Map();
    for (const v of w.vessels) if (!v.dead) m.set(v.id, { body: v.body, x: v.x, y: v.y, vx: v.vx, vy: v.vy, ang: v.ang });
    return m;
  }
  // Acumula o tempo real do quadro e executa até maxSteps passos fixos. stepFn(h) executa UM passo físico.
  // Retorna {n, alpha}. Excesso além de maxSteps é descartado (sem espiral de atraso).
  function advance(st, w, frameDt, stepFn) {
    st.frames++;
    st.acc += Math.min(Math.max(frameDt, 0), st.cap);
    let n = 0;
    while (st.acc >= st.h - EPS && n < st.maxSteps) {
      st.prev = snap(w); st.prevT = w.t;
      stepFn(st.h); st.acc -= st.h; n++; st.haveNext = true;
    }
    if (st.acc >= st.h - EPS) { st.dropped += Math.floor((st.acc + EPS) / st.h); st.acc = Math.max(0, st.acc % st.h); }
    st.steps += n;
    return { n, alpha: Math.max(0, st.acc / st.h) };
  }
  const arc = (a, b, k) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
  // Aplica temporariamente o estado interpolado (alpha entre o passo anterior e o atual). Devolve função que restaura o real.
  function view(st, w, alpha, stepDt) {
    if (!st.prev || !st.haveNext || !(alpha > 0) || alpha >= 1) return noop;
    const saved = [];
    for (const v of w.vessels) {
      if (v.dead) continue; const p = st.prev.get(v.id); if (!p || p.body !== v.body) continue;
      const dx = v.x - p.x, dy = v.y - p.y, lim = 3 * (Math.hypot(v.vx, v.vy) * stepDt + 1);
      if (Math.hypot(dx, dy) > lim) continue; // salto (colisão, troca de referencial, teleporte): não interpola
      saved.push([v, v.x, v.y, v.ang]); v._rv = { x: v.x, y: v.y }; // estado REAL (sem interpolar): o desenho das órbitas usa este, senão a linha treme
      v.x = p.x + dx * alpha; v.y = p.y + dy * alpha; v.ang = arc(p.ang, v.ang, alpha);
    }
    const t0 = w.t; if (st.prevT < t0 && t0 - st.prevT <= stepDt * 1.001 + 1e-9) w.t = st.prevT + (t0 - st.prevT) * alpha;
    return function restore() { for (const s of saved) { s[0].x = s[1]; s[0].y = s[2]; s[0].ang = s[3]; delete s[0]._rv; } w.t = t0; };
  }
  function noop() { }
  const api = { H, create, reset, advance, view, snap };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OFStep = api;
})(typeof window !== 'undefined' ? window : globalThis);
