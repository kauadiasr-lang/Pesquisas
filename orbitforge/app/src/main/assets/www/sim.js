/* Orbitforge — núcleo de simulação (sem DOM). Roda no navegador, no WebView e no Node (testes). */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const wrap = a => { a %= TAU; if (a > Math.PI) a -= TAU; if (a < -Math.PI) a += TAU; return a; };
  const rot = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
  const clone = o => JSON.parse(JSON.stringify(o));
  const isObj = o => o && typeof o === 'object' && !Array.isArray(o);

  // ───────────── configuração (padrão + mods) ─────────────
  function deepMerge(a, b) {
    for (const k of Object.keys(b)) {
      if (isObj(b[k]) && isObj(a[k])) deepMerge(a[k], b[k]); else a[k] = clone(b[k]);
    }
    return a;
  }
  function mergeList(list, extra) {
    for (const it of extra || []) {
      const i = list.findIndex(x => x.id === it.id);
      if (it.remove) { if (i >= 0) list.splice(i, 1); continue; }
      if (i >= 0) list[i] = deepMerge(list[i], it); else list.push(clone(it));
    }
  }
  /** Junta o padrão com todos os mods ativos (na ordem). Retorna a configuração final do mundo. */
  function buildConfig(defaults, mods, opts) {
    const cfg = clone({ settings: defaults.settings, bodies: defaults.bodies, parts: defaults.parts });
    cfg.scripts = [];
    for (const m of mods || []) {
      if (m.enabled === false) continue;
      if (m.settings) deepMerge(cfg.settings, m.settings);
      mergeList(cfg.bodies, m.bodies);
      mergeList(cfg.parts, m.parts);
      if (m.script && !m.scriptOff && String(m.script).trim()) cfg.scripts.push({ mod: m.name || m.id || 'mod', code: String(m.script) });
    }
    /* modo difícil: planetas e distâncias multiplicados (a gravidade de superfície fica; μ = g·R² cresce com k²) */
    const K = opts && +opts.scale; if (K > 1 && K <= 4) { cfg.settings.worldScale = K; for (const b of cfg.bodies) { b.radius *= K; if (b.orbit && b.orbit.a) b.orbit.a *= K; if (b.soi) b.soi *= K; } }
    if (!isFinite(cfg.settings.cd)) cfg.settings.cd = 0.4;
    if (!isFinite(cfg.settings.heatK)) cfg.settings.heatK = 8e-7;
    if (!isFinite(cfg.settings.cool)) cfg.settings.cool = 0.02;
    return cfg;
  }

  // ───────────── mundo ─────────────
  function makeWorld(cfg) {
    const w = { cfg, S: cfg.settings, bodies: {}, list: [], parts: {}, t: 0, vessels: [], active: null, events: [], nextId: 1, scripts: [], rootId: null };
    for (const b of cfg.bodies) {
      const B = clone(b);
      B.mu = B.surfaceG * B.radius * B.radius * w.S.gravityMul;
      B.omega = B.rotPeriod ? TAU / B.rotPeriod : 0;
      w.bodies[B.id] = B; w.list.push(B);
    }
    // luas sem período de rotação definido ficam travadas por maré (a rotação acompanha a órbita): dia e noite alternam em vez de um hemisfério ficar escuro para sempre
    for (const B of w.list) { const P = B.parent && w.bodies[B.parent]; if (P && !P.star && !B.rotPeriod && B.orbit && B.orbit.a > 0) B.omega = Math.sqrt(P.mu / Math.pow(B.orbit.a, 3)); }
    for (const B of w.list) {
      if (!B.parent) { B.soi = Infinity; w.starId = w.starId || B.id; continue; }
      const P = w.bodies[B.parent];
      if (!P) throw new Error('Corpo "' + B.id + '" tem pai inexistente: ' + B.parent);
      B.n = Math.sqrt(P.mu / Math.pow(B.orbit.a, 3));
      B.soi = B.soi || Math.min(B.orbit.a * Math.pow(B.mu / P.mu, 0.4), B.orbit.a * Math.pow(B.mu / (3 * P.mu), 1 / 3)); // Laplace, limitada pelo raio de Hill (acima dele a órbita da lua não é estável)
    }
    w.rootId = (w.S.home && w.bodies[w.S.home]) ? w.S.home : w.starId; // "raiz" para o jogo = corpo natal (onde se lança)
    { const hb = w.bodies[w.rootId]; if (hb) hb.flat = (hb.flat || []).concat([[Math.PI / 2, 1200, 4000]]); for (const B of w.list) if (B.colony && B.colony.surf != null) B.flat = (B.flat || []).concat([[B.colony.surf, 900, 3000]]); }
    for (const p of cfg.parts) w.parts[p.id] = p;
    for (const s of cfg.scripts || []) {
      try { w.scripts.push({ mod: s.mod, fn: new Function('v', 'dt', 'api', '"use strict";' + s.code), err: false }); }
      catch (e) { w.events.push({ t: 0, kind: 'warn', msg: 'Script do mod "' + s.mod + '": ' + e.message }); }
    }
    return w;
  }
  /** posição/velocidade de um corpo relativas ao pai (órbita circular em trilhos) */
  function bodyRel(w, B, t) {
    if (!B.parent) return { x: 0, y: 0, vx: 0, vy: 0 };
    const a = B.orbit.a, th = (B.orbit.phase || 0) + B.n * t;
    return { x: a * Math.cos(th), y: a * Math.sin(th), vx: -a * B.n * Math.sin(th), vy: a * B.n * Math.cos(th) };
  }
  /** tempo (s) até a janela de transferência de Hohmann da nave (órbita ~circular, prógrada) para uma lua do corpo em que ela orbita; null se não se aplica */
  function planetWindows(w, v) {
    const B = w.bodies[v.body]; if (!B || !B.parent || !B.orbit) return []; const P = w.bodies[B.parent]; if (!P || !(P.mu > 0)) return [];
    const ang = (X, t) => (X.orbit.phase || 0) + X.n * t, out = [];
    for (const T of w.list) { if (T === B || T.parent !== B.parent || !T.orbit || !(T.n > 0)) continue;
      const a1 = B.orbit.a, a2 = T.orbit.a, tH = Math.PI * Math.sqrt(Math.pow((a1 + a2) / 2, 3) / P.mu), need = Math.PI - T.n * tH, rel = T.n - B.n; if (Math.abs(rel) < 1e-15) continue;
      let d = (need - (ang(T, w.t) - ang(B, w.t))) / rel, per = 2 * Math.PI / Math.abs(rel); d = ((d % per) + per) % per; out.push({ id: T.id, name: T.name, t: d, tH }); }
    return out.sort((a, b) => a.t - b.t); }
  function transferWindow(w, v, moon) {
    const B = w.bodies[v.body]; if (!B || !moon || moon.parent !== B.id || !moon.orbit) return null;
    const r1 = Math.hypot(v.x, v.y), r2 = moon.orbit.a, mu = B.mu; if (!(r1 > 0) || !(mu > 0) || r1 >= r2) return null;
    if (v.x * v.vy - v.y * v.vx <= 0) return null; // só órbita prógrada (as luas giram no sentido anti-horário)
    const nS = Math.sqrt(mu / (r1 * r1 * r1)), nT = moon.n, tH = Math.PI * Math.sqrt(Math.pow((r1 + r2) / 2, 3) / mu);
    if (!(nS > nT)) return null;
    const m = bodyRel(w, moon, w.t), need = Math.PI - nT * tH, tw = Math.PI * 2;
    let cur = Math.atan2(m.y, m.x) - Math.atan2(v.y, v.x); cur = ((cur - need) % tw + tw) % tw;
    return cur / (nS - nT);
  }
  function bodyAbs(w, B, t) {
    let s = bodyRel(w, B, t);
    if (B.parent) { const p = bodyAbs(w, w.bodies[B.parent], t); s = { x: s.x + p.x, y: s.y + p.y, vx: s.vx + p.vx, vy: s.vy + p.vy }; }
    return s;
  }

  // ───────────── naves ─────────────
  /** contorno real da peça (coordenadas normalizadas 0..1, y para cima) — usado em colisão, aerodinâmica e desenho */
  const RECT = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const HULLS = {
    engine: [[0.03, 0], [0.97, 0], [0.85, 0.64], [1, 0.64], [1, 1], [0, 1], [0, 0.64], [0.15, 0.64]],
    srb: [[0, 0], [1, 0], [1, 0.84], [0.9, 0.95], [0.5, 1], [0.1, 0.95], [0, 0.84]],
    pod: [[0, 0], [1, 0], [1, 0.4], [0.9, 0.7], [0.72, 0.9], [0.5, 0.96], [0.28, 0.9], [0.1, 0.7], [0, 0.4]],
    fin: [[0, 0], [1, 0], [1, 1], [0, 1]], // aleta enflechada (0.32.40): a raiz fica no casco dos dois lados (esq./dir.), então o contorno é a caixa toda
    leg: [[0.05, 0], [0.95, 0], [0.95, 0.13], [0.7, 0.14], [0.7, 1], [0.3, 1], [0.3, 0.14], [0.05, 0.13]],
    cone: [[0, 0], [1, 0], [0.9, 0.4], [0.58, 1], [0.42, 1], [0.1, 0.4]],
    ogive: [[0, 0], [1, 0], [0.97, 0.3], [0.82, 0.6], [0.64, 0.86], [0.5, 1], [0.36, 0.86], [0.18, 0.6], [0.03, 0.3]],
    trap: [[0, 1], [1, 1], [0.8, 0], [0.2, 0]],
    rect: RECT,
    track: [[0.08, 0], [0.92, 0], [1, 0.3], [1, 0.75], [0.94, 1], [0.06, 1], [0, 0.75], [0, 0.3]], // esteira: caixa de cantos arredondados (antes caía no contorno em T da perna)
    taper: [[0, 0], [1, 0], [0.75, 1], [0.25, 1]]
  };
  // contornos traçados da própria arte (silhueta por faixas, não convexa; u,v de 0 a 1, v para cima) — gerados por tools/hulls.js; colisão com o chão, base de apoio e junções usam estes vértices
  const ART_HULLS = {
    rcs: [[0.38,1],[0.4,0.83],[0.29,0.83],[0.29,0.75],[0,0.75],[0,0.25],[0.29,0.25],[0.29,0.17],[0.4,0.17],[0.38,0],[0.63,0],[0.6,0.17],[0.71,0.17],[0.71,0.25],[1,0.25],[1,0.75],[0.71,0.75],[0.71,0.83],[0.6,0.83],[0.63,1]],
    rcs_mini: [[0.44,0.92],[0.42,0.75],[0,0.75],[0,0.25],[0.42,0.25],[0.44,0.08],[0.56,0.08],[0.58,0.25],[1,0.25],[1,0.75],[0.58,0.75],[0.56,0.92]],
    wheel: [[0.08,0.92],[0.08,0.08],[0.92,0.08],[0.92,0.92]],
    charger: [[0.47,1],[0.49,0.92],[0,0.92],[0,0],[1,0],[1,0.92],[0.51,0.92],[0.53,1]],
    plug: [[0.19,0.92],[0.19,0.83],[0.13,0.83],[0.13,0.17],[0.19,0.17],[0.19,0.08],[0.81,0.08],[0.81,0.17],[0.88,0.17],[0.88,0.42],[1,0.42],[1,0.58],[0.88,0.58],[0.88,0.83],[0.81,0.83],[0.81,0.92]],
    rtg: [[0.13,0.92],[0.13,0.83],[0,0.83],[0,0.08],[1,0.08],[1,0.83],[0.88,0.83],[0.88,0.92]],
    nose: [[0.38,1],[0.08,0.46],[0,0],[1,0],[0.92,0.46],[0.71,0.88],[0.67,0.88],[0.63,1]],
    ant_s: [[0.06,1],[0.06,0.67],[0.15,0.67],[0.15,0.58],[0.46,0.58],[0.46,0.42],[0.27,0.42],[0.27,0.25],[0.33,0.25],[0.33,0.17],[0.44,0.17],[0.44,0],[0.56,0],[0.56,0.17],[0.67,0.17],[0.67,0.25],[0.73,0.25],[0.73,0.42],[0.54,0.42],[0.54,0.58],[0.85,0.58],[0.85,0.67],[0.94,0.67],[0.94,1]],
    ant_rv: [[0.06,1],[0.06,0.67],[0.15,0.67],[0.15,0.5],[0,0.5],[0,0.33],[0.48,0.33],[0.48,0.25],[0.42,0.25],[0.42,0.08],[0.58,0.08],[0.58,0.25],[0.52,0.25],[0.52,0.33],[1,0.33],[1,0.5],[0.85,0.5],[0.85,0.67],[0.94,0.67],[0.94,1]],
    ant_l: [[0.06,1],[0.06,0.67],[0.17,0.67],[0.17,0.58],[0.31,0.58],[0.31,0.5],[0.24,0.5],[0.24,0.42],[0.19,0.42],[0.18,0.25],[0.49,0.25],[0.49,0.08],[0.46,0.08],[0.46,0],[0.54,0],[0.54,0.08],[0.51,0.08],[0.51,0.25],[0.82,0.25],[0.81,0.42],[0.76,0.42],[0.76,0.5],[0.69,0.5],[0.69,0.58],[0.83,0.58],[0.83,0.67],[0.94,0.67],[0.94,1]],
    eng_spark: [[0,1],[0,0.58],[0.08,0.42],[0,0.17],[0,0],[1,0],[1,0.17],[0.92,0.42],[1,0.58],[1,1]],
    leg: [[0,1],[0,0.58],[0.13,0.58],[0.13,0.54],[0.31,0.5],[0.13,0.21],[0,0.17],[0,0.04],[1,0.04],[1,0.17],[0.92,0.17],[0.69,0.46],[0.77,0.54],[0.88,0.54],[0.88,0.58],[1,0.58],[1,1]],
    ant_w: [[0.06,1],[0.06,0.71],[0.15,0.71],[0.15,0.63],[0.46,0.63],[0.46,0.38],[0.27,0.38],[0.27,0.29],[0.46,0.29],[0.46,0.25],[0.35,0.25],[0.33,0.21],[0.33,0.17],[0.38,0.17],[0.31,0.08],[0.33,0],[0.71,0],[0.65,0.25],[0.54,0.25],[0.54,0.29],[0.73,0.29],[0.73,0.38],[0.54,0.38],[0.54,0.63],[0.85,0.63],[0.85,0.71],[0.94,0.71],[0.94,1]],
    shield_rock: [[0,1],[0.017,0.741],[0.067,0.5],[0.146,0.293],[0.25,0.134],[0.371,0.034],[0.5,0.0],[0.629,0.034],[0.75,0.134],[0.854,0.293],[0.933,0.5],[0.983,0.741],[1,1]],
    leg_anchor: [[0,1],[0,0.79],[0.27,0.79],[0.27,0.17],[0.17,0.17],[0.17,0.13],[0.13,0.13],[0.08,0.04],[0,0.04],[0,0],[1,0],[1,0.04],[0.92,0.04],[0.83,0.17],[0.73,0.17],[0.73,0.79],[1,0.79],[1,1]],
    claw: [[0.36,1],[0.36,0.96],[0.31,0.96],[0.25,0.83],[0.19,0.79],[0.1,0.54],[0.14,0],[0.86,0],[0.86,0.29],[0.9,0.29],[0.91,0.46],[0.85,0.71],[0.69,0.96],[0.64,0.96],[0.64,1]],
    leg_t1: [[0.06,1],[0.06,0.92],[0.17,0.92],[0.15,0.61],[0.25,0.61],[0.23,0.31],[0.31,0.31],[0.31,0.08],[0,0.08],[0,0],[1,0],[1,0.08],[0.67,0.08],[0.67,0.31],[0.77,0.31],[0.75,0.61],[0.85,0.61],[0.83,0.92],[0.94,0.92],[0.94,1]],
    leg_t2: [[0.06,1],[0.06,0.92],[0.17,0.92],[0.15,0.6],[0.25,0.6],[0.23,0.31],[0.31,0.31],[0.31,0.08],[0,0.08],[0,0],[1,0],[1,0.08],[0.67,0.08],[0.67,0.31],[0.77,0.31],[0.75,0.6],[0.85,0.6],[0.83,0.92],[0.94,0.92],[0.94,1]],
    leg_t3: [[0.06,1],[0.06,0.92],[0.17,0.92],[0.15,0.61],[0.25,0.61],[0.23,0.32],[0.31,0.32],[0.31,0.08],[0.04,0.08],[0,0],[1,0],[0.96,0.08],[0.67,0.08],[0.67,0.32],[0.77,0.32],[0.75,0.61],[0.85,0.61],[0.83,0.92],[0.94,0.92],[0.94,1]],
    grid_fin: [[0,1],[0,0.61],[0.15,0.61],[0.16,0],[1,0],[1,0.94],[0.18,0.94],[0.18,1]],
    shield_infl: [[0.1,0.83],[0.1,0.75],[0.08,0.75],[0.07,0.58],[0.07,0],[0.93,0],[0.93,0.58],[0.92,0.75],[0.9,0.75],[0.9,0.83]],
    drill_reg: [[0.07,1],[0.07,0.88],[0.17,0.88],[0.17,0.08],[0.11,0.08],[0.11,0],[0.89,0],[0.89,0.08],[0.83,0.08],[0.83,0.88],[0.93,0.88],[0.93,1]],
    isru: [[0.05,1],[0.05,0.9],[0.65,0.9],[0.65,0.85],[0.17,0.85],[0.12,0.81],[0.11,0.19],[0.16,0.15],[0.16,0.08],[0.05,0.08],[0.05,0],[0.95,0],[0.95,0.08],[0.6,0.08],[0.6,0.13],[0.94,0.13],[0.94,0.21],[0.63,0.21],[0.8,0.25],[0.78,0.33],[0.63,0.33],[0.63,0.42],[0.85,0.48],[0.85,0.65],[1,0.85],[0.95,1]],
    winch: [[0.84,1],[0.85,0.83],[0.75,0.79],[0.75,0.75],[0.29,0.75],[0.29,0.71],[0.19,0.71],[0.19,0.67],[0.15,0.67],[0.09,0.54],[0,0.54],[0,0],[1,0],[1,0.54],[0.71,0.54],[0.71,0.58],[0.76,0.58],[0.76,0.63],[0.81,0.63],[0.81,0.67],[0.86,0.67],[0.86,0.71],[0.96,0.75],[0.94,1]],
    harpoon: [[0.17,1],[0.17,0.5],[0.19,0.46],[0.4,0.46],[0.4,0.25],[0.13,0.25],[0.13,0.21],[0.42,0],[0.58,0],[0.88,0.21],[0.88,0.25],[0.6,0.25],[0.6,0.46],[0.81,0.46],[0.83,0.5],[0.83,1]],
    rotor: [[0,1],[0,0.75],[0,0.67],[0.37,0.67],[0.37,0],[0.63,0],[0.63,0.67],[1,0.67],[1,0.75],[1,1]],
    scoop: [[0,1],[0.28,0.36],[0.39,0.36],[0.39,0],[0.61,0],[0.61,0.17],[0.95,0.17],[0.93,0.25],[0.61,0.25],[0.61,0.36],[0.72,0.36],[1,1]],
    ant_mirror: [[0.44,1],[0.45,0.83],[0.12,0.79],[0.04,0.75],[0,0.63],[0.25,0.38],[0.44,0.33],[0.39,0.29],[0.39,0],[0.61,0],[0.61,0.29],[0.56,0.33],[0.81,0.42],[1,0.58],[1,0.71],[0.88,0.79],[0.55,0.83],[0.56,1]],
    cone: [[0.39,1],[0.13,0.54],[0,0.25],[0,0],[1,0],[0.91,0.46],[0.73,0.83],[0.67,0.88],[0.61,1]],
    ogive: [[0.46,1],[0.33,0.89],[0.29,0.81],[0.26,0.81],[0.09,0.53],[0,0.25],[0,0],[1,0],[1,0.25],[0.86,0.61],[0.67,0.89],[0.64,0.89],[0.54,1]],
    fair_tip_2: [[0.46,1],[0.33,0.89],[0.29,0.81],[0.26,0.81],[0.09,0.53],[0,0.25],[0,0],[1,0],[1,0.25],[0.86,0.61],[0.67,0.89],[0.64,0.89],[0.54,1]],
    fair_tip_4: [[0.47,1],[0.28,0.81],[0.09,0.5],[0,0.27],[0,0],[1,0],[0.95,0.4],[0.83,0.67],[0.6,0.94],[0.53,1]],
    adp_21: [[0.23,1],[0.19,0.75],[0,0.75],[0,0.67],[0.15,0.67],[0.1,0.42],[0.08,0.42],[0.08,0.33],[0.06,0.33],[0.06,0.25],[0.04,0.25],[0,0.08],[0,0],[1,0],[1,0.17],[0.96,0.17],[0.92,0.42],[0.9,0.42],[0.88,0.58],[0.85,0.58],[0.85,0.67],[1,0.67],[1,0.75],[0.81,0.75],[0.77,1]],
    eng_side: [[0,1],[0,0.42],[0.27,0.42],[0.08,0.08],[0.08,0],[0.92,0],[0.92,0.08],[0.73,0.42],[1,0.42],[1,1]],
    eng_hawk: [[0.04,1],[0.04,0.58],[0.05,0.5],[0.1,0.5],[0.1,0.42],[0.08,0.42],[0.08,0.33],[0.06,0.33],[0.04,0.17],[0,0.17],[0,0],[1,0],[1,0.17],[0.96,0.17],[0.96,0.25],[0.92,0.33],[0.92,0.42],[0.9,0.42],[0.9,0.5],[0.95,0.5],[0.96,0.58],[0.96,1]],
    eng_vac: [[0.04,1],[0.04,0.58],[0.05,0.5],[0.1,0.5],[0.1,0.42],[0.08,0.42],[0.08,0.33],[0.06,0.33],[0.04,0.17],[0,0.17],[0,0],[1,0],[1,0.17],[0.96,0.17],[0.96,0.25],[0.92,0.33],[0.92,0.42],[0.9,0.42],[0.9,0.5],[0.95,0.5],[0.96,0.58],[0.96,1]],
    eng_ion: [[0.04,1],[0.04,0.58],[0.05,0.5],[0.1,0.5],[0.1,0.42],[0.08,0.42],[0.08,0.33],[0.06,0.33],[0.04,0.17],[0,0.17],[0,0],[1,0],[1,0.17],[0.96,0.17],[0.96,0.25],[0.92,0.33],[0.92,0.42],[0.9,0.42],[0.9,0.5],[0.95,0.5],[0.96,0.58],[0.96,1]],
    eng_big: [[0.05,1],[0.05,0.58],[0.14,0.58],[0.14,0.54],[0,0],[1,0],[0.86,0.54],[0.86,0.58],[0.95,0.58],[0.95,1]],
    eng_giant: [[0.06,1],[0.06,0.58],[0.15,0.58],[0.15,0.56],[0,0],[1,0],[0.85,0.56],[0.85,0.58],[0.94,0.58],[0.94,1]],
    eng_cluster: [[0.05,1],[0.05,0.5],[0.11,0.5],[0.11,0.42],[0.09,0.42],[0.09,0.33],[0.07,0.33],[0.07,0.25],[0.05,0.25],[0.05,0.17],[0,0.17],[0,0.08],[0,0],[1,0],[1,0.08],[1,0.17],[0.95,0.17],[0.95,0.25],[0.93,0.25],[0.93,0.33],[0.91,0.33],[0.91,0.42],[0.89,0.42],[0.89,0.5],[0.95,0.5],[0.95,1]],
    eng_rock: [[0.04,1],[0.04,0.58],[0.14,0.58],[0.14,0.54],[0,0],[1,0],[0.86,0.54],[0.86,0.58],[0.96,0.58],[0.96,1]],
    probe: [[0.29,1],[0.29,0.92],[0.21,0.92],[0.21,0.83],[0.13,0.83],[0.08,0.67],[0.04,0.67],[0,0.5],[0,0],[1,0],[1,0.5],[0.88,0.83],[0.81,0.83],[0.81,0.92],[0.71,0.92],[0.71,1]],
    probe_cyc: [[0.29,1],[0.29,0.92],[0.21,0.92],[0.21,0.83],[0.13,0.83],[0.08,0.67],[0.04,0.67],[0,0.5],[0,0],[1,0],[1,0.5],[0.88,0.83],[0.81,0.83],[0.81,0.92],[0.71,0.92],[0.71,1]],
    adp_up: [[0,1],[0.15,0.42],[0.15,0.38],[0.11,0.38],[0.11,0.17],[0.21,0.17],[0.24,0],[0.76,0],[1,1]],
    solar_s: [[0.05,1],[0.05,0.75],[0,0.75],[0,0.25],[0.05,0.25],[0.05,0],[1,0],[1,1]],
    shield: [[0,1],[0.017,0.741],[0.067,0.5],[0.146,0.293],[0.25,0.134],[0.371,0.034],[0.5,0.0],[0.629,0.034],[0.75,0.134],[0.854,0.293],[0.933,0.5],[0.983,0.741],[1,1]], /* meio círculo, igual à arte */
    chute: [[0.33,1],[0.33,0.92],[0.16,0.92],[0.16,0.83],[0.04,0.83],[0.04,0.75],[0,0.75],[0,0],[1,0],[1,0.75],[0.96,0.75],[0.96,0.83],[0.84,0.83],[0.84,0.92],[0.67,0.92],[0.67,1]],
    chute_s: [[0.33,1],[0.33,0.92],[0.15,0.92],[0.15,0.83],[0.04,0.83],[0.04,0.75],[0,0.75],[0,0],[1,0],[1,0.75],[0.96,0.75],[0.96,0.83],[0.85,0.83],[0.85,0.92],[0.67,0.92],[0.67,1]],
    chute_l: [[0.33,1],[0.33,0.92],[0.16,0.92],[0.16,0.83],[0,0.83],[0,0.75],[0,0],[1,0],[1,0.75],[0.96,0.75],[0.96,0.83],[0.84,0.83],[0.84,0.92],[0.67,0.92],[0.67,1]],
  };
  const WHEEL_HULLS = {};
  /** roda: contorno redondo do tamanho do pneu desenhado (r = 0,49 do menor lado, até a ponta dos cravos) + eixo; assim a base de apoio e o tombamento usam o contato real, não a caixa da célula */
  function wheelHull(def) {
    const k = def.w + 'x' + def.h; if (WHEEL_HULLS[k]) return WHEEL_HULLS[k];
    const w = def.w, h = def.h, r = Math.min(w, h) * 0.49, cx = w / 2, cy = h - r - 0.01, pts = [[(cx - w * 0.14) / w, 1], [(cx + w * 0.14) / w, 1]];
    for (let i = 0; i < 12; i++) { const a = -Math.PI / 6 + i * Math.PI * 2 / 12 * -1; pts.push([(cx + Math.cos(a) * r) / w, (cy + Math.sin(a) * r) / h]); }
    // ordena em torno do centro para manter o contorno convexo e fechado
    const mx = 0.5, my = (cy / h + 1) / 2; pts.sort((p, q) => Math.atan2(p[1] - my, p[0] - mx) - Math.atan2(q[1] - my, q[0] - mx));
    return WHEEL_HULLS[k] = pts.map(p => [Math.min(1, Math.max(0, p[0])), Math.min(1, Math.max(0, p[1]))]);
  }
  /** perna de pistão (referência: articulação presa embaixo do casco; dobrada para cima, ao abrir gira para baixo/fora e o pistão estica na diagonal).
   *  Quadro "L": casco à esquerda, perna para a direita; y para baixo a partir do topo da peça. Usado pela arte (gfx.js) e pela colisão. */
  const LGEO = new WeakMap();
  function legGeom(def) {
    let g = LGEO.get(def); if (g) return g; const w0 = def.w, h0 = def.h, th = (def.legAng || 30) * Math.PI / 180, hx = w0 * 0.2, hy = h0 * 0.9, dr = def.legDrop, H2 = h0 + dr;
    const Lo = (H2 - 0.04 - hy) / Math.cos(th), k = Math.min(1.7, 0.75 + Lo * 0.25), fw = w0 * 0.3 * k, ox = Math.max(0, hx + Lo * Math.sin(th) + fw - w0 + 0.05), Lc = Math.min(Lo * 0.6, hy - 0.2);
    g = { w0, h0, th, hx, hy, dr, H2, Lo, Lc, fw, ox, k, W2: w0 + ox, t: 0.145 * k, my0: hy - 0.42 * k, mx1: hx + 0.18 * k, my1: hy + 0.16 * k }; LGEO.set(def, g); return g;
  }
  function legHull(def) {
    let h = LGEO.get(def); if (h && h.hull) return h.hull; const g = legGeom(def), { w0, h0, th, hx, hy, Lo, fw, t, H2 } = g, fxp = hx + Lo * Math.sin(th), fyp = hy + Lo * Math.cos(th), c = Math.cos(th), sn = Math.sin(th);
    const m = 0.03, xi = hx - c * t + (g.my1 - (hy + sn * t)) * Math.tan(th), // onde a borda de baixo da haste cruza a base da placa de fixação
      P = [[0, g.my0 - m], [g.mx1 + m, g.my0 - m], [g.mx1 + m, hy - 0.1], [hx + c * t, hy - sn * t], [fxp + c * t, fyp - sn * t], [fxp + fw + m, fyp - 0.03], [fxp + fw + m, H2 + m], [fxp - fw - m, H2 + m], [fxp - fw - m, fyp - 0.03], [fxp - c * t, fyp + sn * t], [xi, g.my1], [0, g.my1]];
    g.hull = P.map(([x, y]) => [x / w0, (h0 - Math.min(y, H2 + 0.03)) / h0]); return g.hull;
  }
  /** perna recolhida (dobrada para cima junto ao casco, como a arte com ext = 0): só a placa de fixação, a haste em pé e a sapata deitada no alto.
   *  Recolhida ela não apoia nada: a nave pousa no que estiver embaixo (motor, tanque). */
  function legFoldHull(def) {
    const g = legGeom(def); if (g.fold) return g.fold; const { w0, h0, hx, hy, Lc, fw, k } = g, m = 0.03;
    const x1 = Math.max(g.mx1, hx + fw, hx + 0.12 * k) + m, y0 = Math.min(g.my0, hy - Lc - 0.07 * k) - m, y1 = g.my1 + m;
    g.fold = [[0, y0], [x1, y0], [x1, y1], [0, y1]].map(([x, y]) => [x / w0, (h0 - y) / h0]); return g.fold;
  }
  function hullOf(def) {
    if (def.wheel) return def.look === 'track' ? HULLS.track : wheelHull(def);
    if (ART_HULLS[def.id] && !def.mod) return ART_HULLS[def.id];
    if (def.hull && HULLS[def.hull]) return HULLS[def.hull]; // contorno escolhido para casar com a arte
    if (def.type === 'pod' && def.flat) return RECT; // cabines de topo reto (rover, cápsula modular): a arte é uma caixa, não a cúpula da cápsula
    if (def.shape === 'poly' && Array.isArray(def.poly) && def.poly.length > 2) return def.poly;
    if (HULLS[def.type] && def.type !== 'decoupler') return HULLS[def.type];
    return HULLS[def.shape] || RECT;
  }
  /** pontos do contorno no referencial da nave (relativo ao CoM), já girados pelo giro da peça */
  function partPts(p) {
    let hu = hullOf(p.def); const k = p.rotK || 0, dw = p.def.w, dh = p.def.h, fx = !!p.fx, fy = !!p.fy;
    if (p.def.legDrop) { // perna de pistão: contorno = fixação + haste diagonal + sapata, no lado de fora do casco (como a arte)
      const c = p.gx != null ? p.gx + (p.w || dw) / 2 : 1, left = (k === 0 ? c >= 0 : k === 2 ? c < 0 : true);
      hu = p.legIn ? legFoldHull(p.def) : legHull(p.def); if (!left) hu = hu.map(([u, v]) => [1 - u, v]).reverse(); }
    // a inversão (fx/fy) espelha a arte no sistema da peça antes do giro: o contorno espelha junto (antes um cone invertido seguia com a ponta para cima na colisão)
    const out = hu.map(([u, v]) => { const [x, y] = rot(((fx ? 1 - u : u) - 0.5) * dw, ((fy ? 1 - v : v) - 0.5) * dh, k * Math.PI / 2); return [p.lx + x, p.ly + y]; });
    return fx !== fy ? out.reverse() : out; // mantém o sentido de giro do polígono
  }
  /** junções entre peças empilhadas no mesmo eixo: largura da base da peça de cima (A) e do topo da de baixo (B); serve ao arrasto e à carenagem visual.
   *  Usa p.pts (contorno em coordenadas da nave) ou, no editor, calcula a partir de gx/gy. */
  function joints(parts) {
    const E = parts.map(p => {
      if (p.def.legDrop) return null; // pernas de pistão nunca formam junção de casco (o pé passa muito abaixo da peça)
      const q = { def: p.def, rotK: p.rotK || 0, fx: p.fx, fy: p.fy, lx: p.gx + p.w / 2, ly: p.gy + p.h / 2 }, pts = p.pts || partPts(q); if (!pts || pts.length < 3) return null;
      let y0 = Infinity, y1 = -Infinity; for (const a of pts) { y0 = Math.min(y0, a[1]); y1 = Math.max(y1, a[1]); }
      const wd = (y, up) => { let a = Infinity, b = -Infinity; for (const r of pts) if (up ? r[1] >= y - 0.06 : r[1] <= y + 0.06) { a = Math.min(a, r[0]); b = Math.max(b, r[0]); } return [a, b]; };
      return { p, y0, y1, bot: wd(y0, false), top: wd(y1, true) };
    }).filter(Boolean), out = [];
    for (const A of E) for (const B of E) if (A !== B && Math.abs(A.y0 - B.y1) < 0.15) {
      const ov = Math.min(A.bot[1], B.top[1]) - Math.max(A.bot[0], B.top[0]); if (ov < 0.5 * Math.min(A.bot[1] - A.bot[0], B.top[1] - B.top[0])) continue; // só peças no mesmo eixo (não boosters laterais)
      out.push({ y: (A.y0 + B.y1) / 2, up: A.p, down: B.p, a: A.bot, b: B.top, wA: A.bot[1] - A.bot[0], wB: B.top[1] - B.top[0] });
    }
    return out;
  }
  function rects(a, b) { // adjacência por aresta compartilhada
    const ox = Math.min(a.gx + a.w, b.gx + b.w) - Math.max(a.gx, b.gx);
    const oy = Math.min(a.gy + a.h, b.gy + b.h) - Math.max(a.gy, b.gy);
    return (ox > 0 && (a.gy + a.h === b.gy || b.gy + b.h === a.gy)) || (oy > 0 && (a.gx + a.w === b.gx || b.gx + b.w === a.gx));
  }
  /** lados de fixação (0.35.1): cada peça só prende pelos lados feitos para prender, como encaixes de verdade.
   *  2 = prende em qualquer peça; 1 = só em desacoplador/porta (ex.: a curva do escudo térmico); 0 = não prende (ponta de cone, bocal do motor, lateral de antena).
   *  No referencial da peça (antes de girar e inverter): T topo, B base, L esquerda, R direita. Mods podem trazer def.mounts. null = prende por todos os lados. */
  const ANCH = d => d.type === 'solar' || d.id === 'fin' || d.id === 'leg' || !!d.tele; // lado de fixação automático: o lado virado para o eixo (igual à arte)
  function mountsOf(d) {
    if (d.mounts) return d.mounts;
    const t = d.type, s = d.shape;
    if (t === 'shield') return { T: 2, B: 1, L: 0, R: 0 };
    if (t === 'antenna' || t === 'chute') return { T: 0, B: 2, L: 0, R: 0 };
    if (t === 'engine' && d.id !== 'eng_side') return { T: 2, B: 1, L: 1, R: 1 }; /* bocal e lateral: só em desacoplador (estágio ou radial) */
    if ((s === 'cone' || s === 'ogive') && t !== 'pod') return { T: 0, B: 2, L: 0, R: 0 };
    if (t === 'aero' && (s === 'taper' || s === 'poly')) return { T: 2, B: 2, L: 0, R: 0 };
    return null;
  }
  const DIR = { T: [0, 1], B: [0, -1], L: [-1, 0], R: [1, 0] }, OPP = { T: 'B', B: 'T', L: 'R', R: 'L' };
  function anchSide(p) { const k = ((p.rotK || 0) % 4 + 4) % 4, c = p.gx + p.w / 2; let a = (k === 0 ? c >= 0 : k === 2 ? c < 0 : true) ? 'L' : 'R'; if (p.fa) a = a === 'L' ? 'R' : 'L'; return a; }
  function localSide(p, ws) { let [x, y] = DIR[ws]; const k = ((p.rotK || 0) % 4 + 4) % 4; for (let i = 0; i < k; i++) [x, y] = [y, -x]; if (!ANCH(p.def)) { if (p.fx) x = -x; if (p.fy) y = -y; } return y > 0 ? 'T' : y < 0 ? 'B' : x < 0 ? 'L' : 'R'; }
  function mountMode(p, ws) { const ls = localSide(p, ws); if (ANCH(p.def)) return ls === anchSide(p) ? 2 : 0; const m = mountsOf(p.def); return !m || m[ls] == null ? 2 : m[ls]; }
  /** a e b encostados E presos: cada um precisa aceitar o outro no lado em que se tocam */
  function joinable(a, b) {
    if (!rects(a, b)) return false;
    const ws = a.gy + a.h === b.gy ? 'T' : b.gy + b.h === a.gy ? 'B' : a.gx + a.w === b.gx ? 'R' : 'L', ok = (p, s, o) => { const m = mountMode(p, s); return m === 2 || (m === 1 && o.def.type === 'decoupler'); };
    return ok(a, ws, b) && ok(b, OPP[ws], a);
  }
  function instParts(w, design) {
    const ps = instParts0(w, design); let mi = -1, best = -1;
    ps.forEach((p, i) => { const sc = p.def.type === 'tank' ? p.def.w * p.def.h : p.def.type === 'pod' ? 0.5 : 0; if (sc > best) { best = sc; mi = i; } });
    const paint = design.paint || { seed: design.name }; ps.forEach((p, i) => { const col = design.parts[i] && design.parts[i].col; p.paint = col ? Object.assign({}, paint, col) : paint; p.mark = i === mi; }); return ps;
  }
  function instParts0(w, design) {
    return design.parts.map(d => {
      const def = w.parts[d.pid]; if (!def) throw new Error('Peça desconhecida no projeto: ' + d.pid);
      const rk = ((d.rot || 0) % 4 + 4) % 4, sw = rk % 2 === 1;
      return { def, rotK: rk, fx: d.fx ? 1 : 0, fy: d.fy ? 1 : 0, fa: d.fa ? 1 : 0 /* peça de lado automático (aleta) invertida à mão */, gx: d.x, gy: d.y, w: sw ? def.h : def.w, h: sw ? def.w : def.h, stage: d.stage != null ? d.stage : (def.stage != null ? def.stage : 99),
        fuel: (def.fuel || 0) * w.S.fuelMul, active: false, fired: false, deployed: false, ext: def.type === 'solar' ? 0 : undefined, sep: d.sep != null ? d.sep : undefined };
    });
  }
  /** escudo térmico ficou fino (0.35.1: 1 → ¼ de célula). Projetos antigos: o que estava apoiado em cima de cada escudo desce ¾ para continuar encostado
   *  (escudo deitado: o que estava à direita vem ¾ para a esquerda). Muda o projeto no lugar; devolve quantos escudos ajustou. */
  const THIN = { shield: 1, shield_rock: 1 };
  function shieldFix(design) {
    if (!design || !Array.isArray(design.parts)) return 0; const sh = design.parts.filter(p => p && THIN[p.pid] && isFinite(p.x) && isFinite(p.y)), e = 1e-6; let n = 0;
    sh.sort((a, b) => ((b.rot || 0) % 2 ? b.x - a.x : b.y - a.y));
    for (const s of sh) { const side = ((s.rot || 0) % 4 + 4) % 4 % 2 === 1, lim = (side ? s.x : s.y) + 1 - e;
      for (const q of design.parts) { if (!q || q === s) continue; if (side ? q.x >= lim : q.y >= lim) { if (side) q.x -= 0.75; else q.y -= 0.75; } } n++; }
    return n;
  }
  /** checagem estrutural (dados colados/importados): devolve mensagem clara em vez de TypeError lá dentro */
  function designError(design) {
    if (!design || typeof design !== 'object' || !Array.isArray(design.parts)) return 'Projeto inválido: sem lista de peças';
    for (let i = 0; i < design.parts.length; i++) {
      const p = design.parts[i];
      if (!p || typeof p !== 'object' || typeof p.pid !== 'string') return 'Projeto inválido: peça ' + (i + 1) + ' sem identificador';
      if (!isFinite(p.x) || !isFinite(p.y) || p.x === null || p.y === null || p.x === '' || p.y === '') return 'Projeto inválido: peça ' + (i + 1) + ' (' + p.pid + ') sem posição';
    }
    return null;
  }
  /** valida o projeto: sobreposição, conectividade, existência de cápsula */
  function validateDesign(w, design) {
    const errs = [];
    { const de = designError(design); if (de) return [de]; }
    if (!design.parts.length) return ['Projeto vazio'];
    let ps; try { ps = instParts(w, design); } catch (e) { return [e.message]; }
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
      const a = ps[i], b = ps[j];
      if (Math.min(a.gx + a.w, b.gx + b.w) - Math.max(a.gx, b.gx) > 0 && Math.min(a.gy + a.h, b.gy + b.h) - Math.max(a.gy, b.gy) > 0) errs.push('Peças sobrepostas: ' + a.def.name + ' e ' + b.def.name);
    }
    // grupos soltos não impedem mais o lançamento: no voo eles viram pedaços próprios e caem (ver launch)
    if (!ps.some(p => (p.def.torque || 0) > 0 || p.def.type === 'pod')) errs.push('Falta uma cápsula (ou peça com controle).');
    return errs;
  }
  /** avisos de projeto que NÃO impedem o lançamento (o jogador decide): motor que nunca acende ou que não tem tanque ligado */
  function designWarnings(w, design) {
    const out = []; if (designError(design)) return out; let ps; try { ps = instParts(w, design); } catch (e) { return out; }
    const eng = ps.filter(p => p.def.type === 'engine' && !p.def.rockCap);
    if (eng.length && !ps.some(p => (p.def.type === 'engine' || p.def.type === 'srb') && p.stage < 99)) out.push('Nenhum motor está em um estágio: o botão ESTÁGIO não vai acendê-los.');
    const v = { parts: ps };
    { const cs = components(ps), pod = c => c.some(p => p.def.type === 'pod'), nP = Math.max(0, cs.filter(pod).length - 1), n = cs.filter(c => !pod(c)).length - (cs.some(pod) ? 0 : 1);
      if (nP > 0) out.push(nP === 1 ? 'Há 1 grupo solto com cápsula ou núcleo: ele sai como outra nave na plataforma.' : 'Há ' + nP + ' grupos soltos com cápsula ou núcleo: eles saem como outras naves na plataforma.');
      if (n > 0) out.push(n === 1 ? 'Há 1 peça ou grupo solto, sem ligação com o foguete: vai cair na plataforma.' : 'Há ' + n + ' peças ou grupos soltos, sem ligação com o foguete: vão cair na plataforma.'); }
    const dry = eng.filter(e => !feedTanks(v, e).length);
    if (dry.length) out.push('Motor sem tanque ligado (' + dry.map(e => e.def.name).filter((n, i, a) => a.indexOf(n) === i).join(', ') + '): sem combustível não há empuxo.');
    return out;
  }
  function components(ps) {
    const n = ps.length, seen = new Array(n).fill(false), out = [];
    const cut = (a, b) => { // decoplador disparado corta ligação com o que está acima dele
      const f = (d, o) => d.fired && (d.def.type === 'decoupler' || d.def.type === 'claw') && (d.def.radial
        ? (((d.gx + d.w / 2) < 0 ? -1 : 1) * ((o.gx + o.w / 2) - (d.gx + d.w / 2)) > 0.01)
        : (() => { const k = ((d.rotK || 0) % 4 + 4) % 4, ux = k === 1 ? -1 : k === 3 ? 1 : 0, uy = k === 0 ? 1 : k === 2 ? -1 : 0; return ((o.gx + o.w / 2) - (d.gx + d.w / 2)) * ux + ((o.gy + o.h / 2) - (d.gy + d.h / 2)) * uy > 0.01; })());
      const ring = d => d.fired && d.def.type === 'decoupler' && !d.def.radial && !d.def.port; // o anel do conector se solta como peça própria
      return ring(a) || ring(b) || f(a, b) || f(b, a);
    };
    for (let i = 0; i < n; i++) {
      if (seen[i]) continue;
      const comp = [], q = [i]; seen[i] = true;
      while (q.length) {
        const k = q.pop(); comp.push(ps[k]);
        for (let j = 0; j < n; j++) if (!seen[j] && joinable(ps[k], ps[j]) && !cut(ps[k], ps[j])) { seen[j] = true; q.push(j); }
      }
      out.push(comp);
    }
    return out;
  }
  function computeProps(v) {
    let m = 0, cx = 0, cy = 0;
    for (const p of v.parts) {
      p.mass = (p.def.dryMass || 0) + p.fuel;
      p.cx = p.gx + p.w / 2; p.cy = p.gy + p.h / 2;
      m += p.mass; cx += p.mass * p.cx; cy += p.mass * p.cy;
    }
    cx /= m; cy /= m; v.m = m;
    let antR = 0, I = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, tankCap = 0, bat = 0, solar = 0, gen = 0, torque = 0, draw = 0, torqueW = 0, shield = 0, htol = Infinity, legs = 0, rcsT = 0, rcsF = 0, rcsL = 0, passR = 0, beamW = 0, assist = 0;
    for (const p of v.parts) {
      p.legIn = !!p.def.legDrop && !v.legsWant; // pernas só abrem pelo botão (v.legsWant); recolhidas não descem nem amortecem
      p.lx = p.cx - cx; p.ly = p.cy - cy; p.pts = partPts(p);
      I += p.mass * (p.lx * p.lx + p.ly * p.ly + (p.w * p.w + p.h * p.h) / 12);
      x0 = Math.min(x0, p.lx - p.w / 2); x1 = Math.max(x1, p.lx + p.w / 2); y0 = Math.min(y0, p.ly - p.h / 2); y1 = Math.max(y1, p.ly + p.h / 2);
      const d = p.def;
      if (d.type === 'tank' && !d.mono) tankCap += (d.fuel || 0) * v.w.S.fuelMul;
      bat += d.battery || 0; torque += d.torque || 0; draw += d.drawW || 0; torqueW += d.torqueW || 0;
      if (d.type === 'solar') solar += d.watts || 0;
      if (d.antenna) antR = Math.max(antR, d.antenna);
      rcsT += d.rcsTorque || 0; rcsF += d.rcsFlow || 0; rcsL += d.rcsThrust || 0;
      if (d.type === 'fairing' && !p.fired && v.parts.some(q => q.def.fairTip)) shield += 0.55;
      gen += d.genW || 0; shield += (d.heatResist || 0) * (d.inflate && !p.fired ? 0.2 : 1) * (d.ablative ? 0.63 + 0.37 * (p.abl == null ? 1 : p.abl) : 1);
      if (d.passive) passR = Math.max(passR, d.antenna || 0); beamW += d.beamW || 0; if (d.assist) assist = 1; if (!p.legIn) legs += d.crashBonus || 0;
      if (d.heatTol) htol = Math.min(htol, d.heatTol);
    }
    v.passR = passR; v.beamMax = beamW; v.chargeRate = 0; v.depotRate = 0; v.hasPlug = false; for (const p of v.parts) { if (p.def.depotRate) v.depotRate += p.def.depotRate; if (p.def.chargeRate) v.chargeRate += p.def.chargeRate; if (p.def.plug) v.hasPlug = true; } v.drillRate = 0; v.isruRate = 0; v.rotorN = 0; v.rotorW = 0; v.scoopRate = 0; v.railDv = 0; v.railMax = 0; for (const p of v.parts) { const d = p.def; if (d.rotorN) { v.rotorN += d.rotorN; v.rotorW += d.rotorW || 0; } if (d.scoopRate) v.scoopRate += d.scoopRate; if (d.railDv) { v.railDv = Math.max(v.railDv, d.railDv); v.railMax = Math.max(v.railMax, d.railMax || 0); } if (p.def.drillRate) v.drillRate += p.def.drillRate; if (p.def.isruRate) v.isruRate += p.def.isruRate; } v.hasAssist = !!assist;
    v.mirrorA = 1; for (const p of v.parts) if (p.def.landedBoost) v.mirrorA = Math.max(v.mirrorA, p.def.landedBoost); v.antR = antR; v.I = Math.max(I, 1); v.b = { x0, x1, y0, y1 }; v.tankCap = tankCap; v.batCap = bat; v.solarW = solar; v.genW = gen;
    v.rcsLin = rcsL; v.rcsTorque = rcsT; v.rcsFlow = rcsF; v.torqueMax = torque * v.w.S.torqueMul; v.drawW = draw; v.torqueW = torqueW; v.shield = Math.min(0.95, shield); v.heatTol = isFinite(htol) ? htol : 1500; v.legBonus = Math.min(legs, 30);
    { let dF = 0, dV = 0, dW = 0, n = 0; for (const p of v.parts) if (p.def.driveF) { dF += p.def.driveF; dV += p.def.speed || 8; dW += p.def.driveW || 50; n++; } v.hasCab = v.parts.some(p => p.def.roverCab); if (!v.hasCab) { dF = 0; dV = 0; dW = 0; } /* só a cabine de rover comanda rodas */ v.driveF = dF; v.driveV = n ? dV / n : 0; v.driveW = dW; v.wheels = n; } // rodas: tração, velocidade média e consumo
    { let lo = Infinity; for (const p of v.parts) for (const q of p.pts) lo = Math.min(lo, q[1]); let b0 = Infinity, b1 = -Infinity; // base de apoio = pontos reais do contorno rente ao solo
      for (const p of v.parts) for (const q of p.pts) if (q[1] <= lo + 0.2) { b0 = Math.min(b0, q[0]); b1 = Math.max(b1, q[0]); }
      v.baseX0 = b0; v.baseX1 = b1; const lp = []; for (const p of v.parts) for (const q of p.pts) if (q[1] <= lo + 0.8 && !lp.some(r => Math.abs(r[0] - q[0]) < 0.12 && Math.abs(r[1] - q[1]) < 0.12)) lp.push(q); lp.sort((a, b) => a[1] - b[1]); v.lowPts = lp.slice(0, 28); }
    v.hasPod = v.parts.some(p => (p.def.torque || 0) > 0);
    { const js = joints(v.parts); Object.defineProperty(v, 'jts', { value: js, writable: true, enumerable: false, configurable: true }); const cn = p => p.def.type === 'decoupler' && !p.def.radial && !p.def.port; v.stepW = js.reduce((a, j) => a + (cn(j.up) || cn(j.down) ? 0 : Math.max(0, j.wB - j.wA)), 0); } // degraus de largura (ombro exposto ao escoamento); jts = junções p/ a carenagem visual
    const top = v.parts.reduce((a, p) => (!a || p.gy + p.h > a.gy + a.h) ? p : a, null);
    v.cdMul = top && top.def.cdMul ? top.def.cdMul : 1;
    v.stages = [...new Set(v.parts.filter(p => p.stage < 99 && !p.fired && !(p.def.type === 'engine' && p.active) && !(p.def.type === 'srb' && p.active) && !(isChute(p.def) && p.deployed)).map(p => p.stage))].sort((a, b) => a - b);
    if (v.stageIdx == null || (v.stageIdx < 99 && !v.stages.includes(v.stageIdx))) v.stageIdx = v.stages.length ? v.stages[0] : 99;
    return v;
  }
  /** move a origem local para o centro de massa, ajustando pos/vel para não "pular" */
  function recenter(v) {
    let m = 0, cx = 0, cy = 0;
    for (const p of v.parts) { m += p.mass; cx += p.mass * p.lx; cy += p.mass * p.ly; }
    cx /= m; cy /= m;
    if (Math.abs(cx) < 1e-9 && Math.abs(cy) < 1e-9) return;
    const [ox, oy] = rot(cx, cy, v.ang);
    v.x += ox; v.y += oy; v.vx += -v.angVel * oy; v.vy += v.angVel * ox;
    for (const p of v.parts) { p.cx = p.gx + p.w / 2; p.cy = p.gy + p.h / 2; }
    computeProps(v);
  }
  function newVessel(w, parts, name) {
    const v = { w, id: w.nextId++, name: name || 'Nave', parts, body: w.rootId, x: 0, y: 0, vx: 0, vy: 0, ang: 0, angVel: 0, throttle: 0,
      landed: false, tilt: 0, surf: 0, charge: 0, T: 300, dead: false, reason: '', sas: 'hold', holdAng: 0, stageIdx: null, age: 0, chute: 0, lastAlt: 0 };
    computeProps(v); v.charge = v.batCap; v.born = w.t; return v;
  }
  /** põe a nave na plataforma de lançamento do corpo raiz */
  function launch(w, design, opts) {
    opts = opts || {};
    const errs = validateDesign(w, design); if (errs.length) throw new Error(errs.join(' | '));
    const B = w.bodies[opts.body || w.rootId];
    const v = newVessel(w, instParts(w, design), design.name); v.body = B.id;
    { const pr = v.parts.filter(p => p.def.port); for (const a of pr) for (const b of pr) if (a !== b && Math.abs((a.gy + a.h) - b.gy) < 0.01 && Math.min(a.gx + a.w, b.gx + b.w) - Math.max(a.gx, b.gx) > 0.5) a.docked = b.docked = true; } // portas encostadas no projeto já saem acopladas
    const ph = opts.angle != null ? opts.angle : Math.PI / 2 + B.omega * w.t; // a plataforma gira com o planeta: nasce sobre ela mesmo com o mundo em andamento
    v.landed = true; v.surf = ph - B.omega * w.t; v.tilt = 0;
    { const q = v.parts[0]; if (q) { const cxd = (q.gx + q.w / 2) - q.lx; if (isFinite(cxd)) v.surf -= cxd / B.radius; } } // o EIXO do projeto fica sobre a plataforma, não o centro de massa (senão nave assimétrica "escorrega" para o lado ao lançar)
    placeLanded(w, v, B);
    { // plataforma ocupada: a nova nave nasce ao lado, nunca dentro de outra
      for (let tries = 0; tries < 12; tries++) { const A = hitCircles(v); let bump = null;
        for (const o of w.vessels) if (!o.dead && o.body === v.body && o.parts.length) { for (const q of hitCircles(o)) { for (const p of A) if (Math.hypot(p[0] - q[0], p[1] - q[1]) < p[2] + q[2] + 1) { bump = o; break; } if (bump) break; } if (bump) break; }
        if (!bump) break; v.surf += ((v.b ? v.b.x1 - v.b.x0 : 4) + 8) / B.radius * (tries % 2 ? -1 : 1) * Math.ceil((tries + 1) / 2 + 0.5); placeLanded(w, v, B); }
    }
    w.vessels.push(v); w.active = v; v.holdAng = v.ang;
    if (components(v.parts).length > 1) { // peças soltas no projeto: viram pedaços próprios, sem empurrão, e caem
      const before = new Set(w.vessels); separate(w, v, { loose: true });
      let nC = 1; for (const k of w.vessels) if (!before.has(k)) {
        k.landed = false; k.vx = v.vx; k.vy = v.vy; k.angVel = 0;
        if (k.parts.some(p => p.def.type === 'pod')) { k.name = (design.name || 'Nave') + ' (' + (++nC) + ')'; k.sas = 'hold'; k.holdAng = k.ang; k.stageIdx = null; k.debris = false; computeProps(k); } // tem cápsula/núcleo: é outra nave utilizável, com estágios e SAS
        else k.name = 'Peça solta';
      }
      v.landed = true; v.surf = Math.atan2(v.y, v.x) - B.omega * w.t; placeLanded(w, v, B); // fica onde está no projeto (antes voltava ao ponto do centro de massa do conjunto e se aproximava dos outros)
      w.active = v; v.holdAng = v.ang;
    }
    return v;
  }

  // ───────────── relevo do terreno (função só do corpo e do ângulo no corpo; a física e o desenho usam a mesma) ─────────────
  // mt: amplitude das montanhas (m), lam: comprimento de onda base (m), cr: crateras [raio m, chance, profundidade/raio]
  const TERRAIN = {
    terra: { mt: 3200, lam: 90000 }, rusta: { mt: 2600, lam: 70000, cr: [[3000, 0.5, 0.1], [700, 0.6, 0.1]] }, vulc: { mt: 2000, lam: 50000, cr: [[2500, 0.3, 0.1]] },
    luna: { mt: 700, lam: 45000, cr: [[5000, 0.75, 0.1], [1500, 0.8, 0.09], [350, 0.7, 0.07], [80, 0.6, 0.05]] },
    mira: { mt: 260, lam: 20000, cr: [[2500, 0.7, 0.12], [600, 0.8, 0.12], [120, 0.7, 0.12]] }, nix: { mt: 1100, lam: 50000, cr: [[3000, 0.4, 0.1], [600, 0.5, 0.1]] },
    eos: { mt: 140, lam: 9000, cr: [[1200, 0.7, 0.12], [250, 0.7, 0.12]] }, foba: { mt: 160, lam: 6000, cr: [[700, 0.7, 0.14], [160, 0.7, 0.14], [30, 0.7, 0.14]] },
    dimo: { mt: 120, lam: 4000, cr: [[450, 0.7, 0.14], [100, 0.7, 0.14], [20, 0.7, 0.14]] }, cinza: { mt: 900, lam: 24000, cr: [[1800, 0.5, 0.2], [400, 0.6, 0.2]] },
    gelo: { mt: 350, lam: 30000, cr: [[2500, 0.35, 0.08], [500, 0.5, 0.08]] }, titan: { mt: 900, lam: 50000, cr: [[3000, 0.25, 0.08]] }, nevo: { mt: 260, lam: 14000, cr: [[1500, 0.6, 0.1], [300, 0.7, 0.1]] }
  };
  const fr1 = x => x - Math.floor(x), h1 = (i, sd) => fr1(Math.sin(i * 127.1 + sd * 311.7) * 43758.5453);
  const vn1 = (x, sd) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return h1(i, sd) * (1 - u) + h1(i + 1, sd) * u; };
  const fb1 = (x, lam, oct, sd, lod) => { let sum = 0, amp = 0.5, nrm = 0, l = lam; for (let o = 0; o < oct; o++) { if (l >= lod * 2.5) { sum += amp * vn1(x / l, sd + o * 7); nrm += amp; } amp *= 0.4; l /= 2.4; } return nrm ? sum / nrm : 0.5; };
  /** altura do terreno (m, relativa ao raio médio) no ângulo s (rad, preso ao corpo); lod = metros por amostra do desenho (0 = detalhe total, usado pela física) */
  /** relevo periódico: normaliza o ângulo e funde a emenda em ±π para não haver degrau */
  function terrainH(B, s, lod) {
    const sp = TERRAIN[B.id]; if (!sp || B.star) return 0; s = s - TAU * Math.floor((s + Math.PI) / TAU); const fw = 0.04;
    if (s > Math.PI - fw) { const u0 = (s - (Math.PI - fw)) / fw, u = u0 * u0 * (3 - 2 * u0); return terrainH0(B, s, lod) * (1 - u) + terrainH0(B, s - TAU, lod) * u; }
    return terrainH0(B, s, lod);
  }
  function terrainH0(B, s, lod) {
    const sp = TERRAIN[B.id]; lod = lod || 0; const R = B.radius, x = s * R, sd = (B.id.charCodeAt(0) + B.id.length * 13) % 97;
    let h = 0;
    const cont = (() => { const t = Math.max(0, Math.min(1, (vn1(x / (sp.lam * 3), sd + 1) - 0.3) / 0.4)); return t * t * (3 - 2 * t); })();
    const rg = 1 - Math.abs(2 * fb1(x, sp.lam, 5, sd, lod) - 1);
    h += sp.mt * (0.28 * (fb1(x, sp.lam * 0.45, 3, sd + 3, lod) - 0.5) + cont * rg * rg * 0.95);
    if (sp.cr) for (const [rc, pr, dp] of sp.cr) {
      if (rc < lod * 1.5) continue; const cell = rc * 4.2, i0 = Math.floor(x / cell);
      for (let i = i0 - 1; i <= i0 + 1; i++) {
        if (h1(i, sd + rc) > pr) continue; const cx = (i + 0.2 + 0.6 * h1(i, sd + rc + 1)) * cell, rad = rc * (0.6 + 0.8 * h1(i, sd + rc + 2)), d = Math.abs(x - cx) / rad;
        if (d < 1) { const q = 1 - d * d; h -= dp * rad * q * q * 1.6; } if (d < 1.7) h += 0.6 * dp * rad * Math.exp(-((d - 1) * (d - 1)) / 0.05);
      }
    }
    // zonas planas: plataforma de lançamento do corpo raiz e colônia
    const flat = B.flat; if (flat) for (const [a0, r0, r1] of flat) { const dd = Math.abs(Math.atan2(Math.sin(s - a0), Math.cos(s - a0))) * R; if (dd < r1) { const t = dd <= r0 ? 0 : (dd - r0) / (r1 - r0); h *= t * t * (3 - 2 * t); } }
    return h;
  }
  const maxTerrain = B => { const sp = TERRAIN[B.id]; return sp ? sp.mt * 1.3 + 400 : 0; };
  const groundR = (w, B, ph) => B.radius + (TERRAIN[B.id] ? terrainH(B, ph - B.omega * w.t) : 0);
  /** altitude acima do chão (m) */
  const groundAlt = (w, v) => { const B = w.bodies[v.body], r = Math.hypot(v.x, v.y); return TERRAIN[B.id] && r - B.radius < maxTerrain(B) ? r - groundR(w, B, Math.atan2(v.y, v.x)) : r - B.radius; };
  const slopeAt = (w, B, ph) => { if (!TERRAIN[B.id]) return 0; const e = 20 / B.radius, s0 = ph - B.omega * w.t; return clamp(Math.atan2(terrainH(B, s0 + e) - terrainH(B, s0 - e), 40), -0.2, 0.2); };
  /** apoio no relevo: o contorno inferior da nave (não só o ponto central) tem que encostar no chão local. rrNeed = raio do CoM para que nenhum ponto fique dentro do chão; sl = inclinação que apoia as duas pontas da base */
  function footRR(w, B, v, ph, ang) {
    const lp = v.lowPts; if (!lp || !lp.length) return null; const R = B.radius, c = Math.cos(ph), sn = Math.sin(ph); let need = -Infinity;
    for (const q of lp) { const [ox, oy] = rot(q[0], q[1], ang), tp = -ox * sn + oy * c, rad = ox * c + oy * sn, g = groundR(w, B, ph + tp / R) - rad; if (g > need) need = g; }
    return need;
  }
  function footSlope(w, B, v, ph) {
    if (!TERRAIN[B.id] || v.baseX0 == null || !(v.baseX1 - v.baseX0 > 0.3) || !isFinite(v.baseX0)) return null; const R = B.radius;
    const g0 = groundR(w, B, ph - v.baseX0 / R), g1 = groundR(w, B, ph - v.baseX1 / R); return -clamp(Math.atan2(g1 - g0, v.baseX1 - v.baseX0), -0.35, 0.35);
  }
  function placeLanded(w, v, B) {
    if (v.rideOn != null) { // apoiada em cima de outra nave pousada (rover sobre o estágio): acompanha a base; ao passar da borda, cai
      const a = w.vessels.find(q => q.id === v.rideOn), ph0 = v.surf + B.omega * w.t;
      if (a && !a.dead && a.landed && a.body === v.body) {
        const ra = Math.hypot(a.x, a.y), lat = Math.atan2(Math.sin(ph0 - Math.atan2(a.y, a.x)), Math.cos(ph0 - Math.atan2(a.y, a.x))) * ra, half = (a.b ? (a.b.x1 - a.b.x0) / 2 : 2) + 0.3;
        if (Math.abs(lat) < half) { const rr = ra + v.rideH; v.x = rr * Math.cos(ph0); v.y = rr * Math.sin(ph0); v.vx = -B.omega * v.y; v.vy = B.omega * v.x; v.ang = a.ang + (v.rideDA || 0); v.tilt = Math.atan2(Math.sin(v.ang - (ph0 - Math.PI / 2)), Math.cos(v.ang - (ph0 - Math.PI / 2))); v.angVel = 0; return; }
      }
      v.rideOn = null; v.landed = false; return; // saiu da borda: cai livre, sem teleporte
    }
    const ph = v.surf + B.omega * w.t, upright = Math.abs(v.tilt) < 0.06, fs = upright ? footSlope(w, B, v, ph) : null, sl = fs != null ? fs : slopeAt(w, B, ph); // sl: inclinação do chão sob a base (a nave se apoia nas duas pontas)
    let rr = groundR(w, B, ph) - lowestPoint(v, ph - Math.PI / 2 + v.tilt - sl, ph - Math.PI / 2 - sl);
    if (fs != null) { const fr = footRR(w, B, v, ph, ph - Math.PI / 2 + v.tilt - sl); if (fr != null) rr = fr; }
    v.x = rr * Math.cos(ph); v.y = rr * Math.sin(ph);
    v.vx = -B.omega * v.y; v.vy = B.omega * v.x;
    v.ang = ph - Math.PI / 2 + v.tilt - sl; v.angVel = 0;
  }
  /** apoio no chão com a nave inclinada t (rad, em relação ao chão): pontos do contorno até 1 cm acima do mais baixo.
   *  Antes o apoio usava 20 cm de folga, e uma roda redonda virava uma base falsa de ~1 m: um rover numa roda só ficava em pé. */
  function contactSpan(v, t) {
    const c = Math.cos(t), s = Math.sin(t), P = [];
    for (const p of v.parts) {
      if (p.def.wheel) { // roda: círculo de verdade (um só ponto de contato, embaixo do eixo), não o polígono de 12 lados, que dava "degraus" estáveis
        const d = p.def, r = Math.min(d.w, d.h) * 0.49, [ox, oy] = rot(0, (d.h - r - 0.01) - d.h / 2, (p.rotK || 0) * Math.PI / 2), cx = p.lx + ox, cy = p.ly + oy;
        P.push([cx * c - cy * s, cx * s + cy * c - r]); continue; }
      for (const q of (p.pts || [])) P.push([q[0] * c - q[1] * s, q[0] * s + q[1] * c]);
    }
    let low = Infinity; for (const q of P) if (q[1] < low) low = q[1];
    let x0 = Infinity, x1 = -Infinity; for (const q of P) if (q[1] <= low + 0.01) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; }
    return { x0, x1, low };
  }
  /** menor componente radial (em metros relativos ao CoM) entre os cantos da nave, dado o ângulo */
  function lowestPoint(v, ang, radialAng) {
    const ra = radialAng == null ? ang : radialAng; // o ângulo cujo "cima" é o raio local
    let low = Infinity; const ux = -Math.sin(ra), uy = Math.cos(ra);
    for (const p of v.parts) for (const q of (p.pts || [])) { const [wx, wy] = rot(q[0], q[1], ang); low = Math.min(low, wx * ux + wy * uy); }
    return low;
  }

  // ───────────── física ─────────────
  function densityAt(B, alt) {
    const A = B.atmo; if (!A || !A.height || alt >= A.height || alt < -100) return 0;
    let f = 1; const t0 = A.height - Math.min(1500, A.height * 0.05); if (alt > t0) { const u = (alt - t0) / (A.height - t0); f = 1 - u * u * (3 - 2 * u); } // transição suave nos últimos 5% (sem degrau de densidade no topo)
    return A.density0 * Math.exp(-Math.max(alt, 0) / A.scaleHeight) * f;
  }
  /** tanques que alimentam cada motor: conectados por contato, sem atravessar desacopladores (alimentação por estágio) */
  function feedTanks(v, eng) {
    const ps = v.parts, seen = new Set([eng]), q = [eng], out = [];
    while (q.length) {
      const a = q.pop();
      for (const b of ps) {
        if (seen.has(b) || !joinable(a, b)) continue;
        if (b.def.type === 'decoupler' && !(b.docked && !b.fired)) continue; // porta acoplada conduz combustível
        seen.add(b); q.push(b); if (b.def.type === 'tank' && !b.def.mono) out.push(b); // tanque de monopropelente alimenta só o RCS
      }
    }
    return out;
  }
  /** tanques que o RCS queima: monopropelente dedicado primeiro, depois os tanques comuns */
  function rcsTanks(v) { const t = v.parts.filter(p => p.def.type === 'tank' && p.fuel > 0); const m = t.filter(p => p.def.mono); return m.length ? m : t; }
  /** velocidade do som (m/s) por altitude: atmosfera padrão simplificada */
  function speedOfSound(alt) { const T = clamp(288.15 - 6.5 * Math.max(alt, 0) / 1000, 216.65, 288.15); return 340.3 * Math.sqrt(T / 288.15); }
  /** fator do coeficiente de arrasto por Mach: subida transônica, queda supersônica */
  function machFactor(M) { const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }; return 0.85 + 0.4 * Math.exp(-Math.pow((M - 1.1) / 0.3, 2)) + 0.2 * sst(1.1, 2, M) * (1 - sst(2.5, 6, M)); }
  /** vento (m/s, inercial): sopra para leste, mais forte na faixa de ventos de altitude (~11 km), variável no tempo */
  function windVec(w, B, x, y) {
    const S = w.S, mx = S.windMax; if (!mx || !B.atmo || !B.atmo.height) return [0, 0];
    const r = Math.hypot(x, y), alt = r - B.radius; if (alt > B.atmo.height) return [0, 0];
    const prof = (0.2 + 0.8 * Math.exp(-Math.pow((alt - 11000) / 6500, 2))) * (1 - clamp((alt - 25000) / 20000, 0, 1));
    const sp = mx * prof * (0.25 + 0.75 * Math.abs(Math.sin(w.t / 1900 + 1)));
    return [-y / r * sp, x / r * sp];
  }
  /** velocidade relativa ao ar (inclui rotação do planeta e vento) */
  function relVel(w, B, x, y, vx, vy) { const wv = windVec(w, B, x, y); return [vx + B.omega * y - wv[0], vy - B.omega * x - wv[1]]; }
  function engineState(w, v, thr, pressure) {
    // retorna empuxo total (N), torque (N·m) e consumo (kg/s) de líquido; srb retorna lista
    const S = w.S; let F = 0, tau = 0, mdotLiq = 0, Fx = 0, Fy = 0, gim = 0, Fliq = 0; const srb = [], liq = [];
    for (const p of v.parts) {
      const d = p.def; if (!p.active) continue;
      if (d.type !== 'engine' && d.type !== 'srb') continue;
      const th = d.throttleable === false || d.type === 'srb' ? 1 : thr;
      if (th <= 0) continue;
      if (d.type === 'srb' && p.fuel <= 0) { p.active = false; continue; }
      if (d.type === 'engine' && d.rockCap) { p.feed = []; if (!(p.fuel > 0)) { p.starved = true; continue; } p.starved = false; }
      else if (d.type === 'engine') { p.feed = feedTanks(v, p); if (!p.feed.some(t => t.fuel > 0)) { p.starved = true; continue; } p.starved = false; }
      const isp = d.ispVac + (d.ispSL - d.ispVac) * clamp(pressure, 0, 1);
      const f = d.thrust * S.thrustMul * th, md = f / (isp * S.g0) * (v.sk && v.sk[12] ? 0.9 : 1); /* Poupador a bordo: −10% de combustível (0.36.2) */
      const k = p.rotK || 0, dx = k === 1 ? -1 : k === 3 ? 1 : 0, dy = k === 0 ? 1 : k === 2 ? -1 : 0; // direção do empuxo no referencial da nave
      F += f; Fx += f * dx; Fy += f * dy; tau += p.lx * f * dy - p.ly * f * dx;
      if (d.gimbal) gim += f * Math.max(1.5, (k % 2 ? Math.abs(p.lx) : Math.abs(p.ly))) * Math.sin(d.gimbal * Math.PI / 180 * (S.gimbalMul == null ? 1 : S.gimbalMul));
      if (d.type === 'srb') srb.push({ p, md, f }); else { mdotLiq += md; liq.push({ p, md, f }); Fliq += f; }
    }
    return { F, Fx, Fy, tau, mdotLiq, srb, gim, liq, Fliq };
  }
  function burn(v, es, dt) {
    let ok = es.F - es.Fliq; // empuxo dos sólidos (sempre disponível)
    const order = v.w.S.fuelOrder === 'top' ? (p, q) => q.gy - p.gy : (p, q) => p.gy - q.gy;
    for (const e of es.liq) {
      if (e.p.def.rockCap) { const need = e.md * dt, take = Math.min(need, e.p.fuel); e.p.fuel -= take; ok += e.f * (need > 0 ? take / need : 1); continue; }
      const tanks = (e.p.feed || []).filter(t => t.fuel > 0).sort(order), need = e.md * dt;
      let avail = 0; for (const t of tanks) avail += t.fuel;
      const take = Math.min(need, avail); let left = take;
      for (const t of tanks) { const d = Math.min(t.fuel, left); t.fuel -= d; left -= d; if (left <= 1e-9) break; }
      ok += e.f * (need > 0 ? take / need : 1);
    }
    for (const s of es.srb) { s.p.fuel -= s.md * dt; if (s.p.fuel <= 0) { s.p.fuel = 0; s.p.active = false; } }
    return es.F > 0 ? clamp(ok / es.F, 0, 1) : 0;
  }
  function accel(w, v, B, x, y, vx, vy, thrustVec, cdA, chuteA) {
    const r2 = x * x + y * y, r = Math.sqrt(r2), g = B.mu / (r2 * r);
    let ax = -g * x, ay = -g * y;
    const alt = r - B.radius, rho = densityAt(B, alt);
    if (rho > 0) {
      const [rvx, rvy] = relVel(w, B, x, y, vx, vy), sp = Math.hypot(rvx, rvy);
      if (sp > 0) { const k = -0.5 * rho * sp * w.S.dragMul * (cdA + chuteA) / v.m; ax += k * rvx; ay += k * rvy; }
    }
    return [ax + thrustVec[0] / v.m, ay + thrustVec[1] / v.m];
  }
  function dragAreas(w, v, B) {
    // área frontal projetada na direção do escoamento + paraquedas
    const [rvx, rvy] = relVel(w, B, v.x, v.y, v.vx, v.vy), sp = Math.hypot(rvx, rvy);
    let cdA = 0;
    if (sp > 0.01) {
      const [lx, ly] = rot(rvx / sp, rvy / sp, -v.ang); // direção do escoamento no referencial da nave
      const Wd = v.b.x1 - v.b.x0, L = v.b.y1 - v.b.y0;
      cdA = w.S.cd * v.cdMul * ((Wd + 0.3 * (v.stepW || 0)) * Math.abs(ly) + L * Math.abs(lx));
      if (w.S.machDrag !== false) cdA *= machFactor(sp / speedOfSound(Math.hypot(v.x, v.y) - B.radius));
    }
    let chuteA = 0; for (const p of v.parts) if (p.deployed && isChute(p.def)) { const k = clamp((w.t - (p.depT == null ? -99 : p.depT)) / 4, 0, 1); p.infl = k * k; chuteA += (p.def.chuteArea || 0) * 1.2 * p.infl; } // infla em ~4 s
    v.chuteScale = 1;
    if (chuteA > 0 && sp > 1) { // o paraquedas aguenta no máximo ~25 g de desaceleração (senão a abertura seria infinita)
      const alt = Math.hypot(v.x, v.y) - B.radius, rho = densityAt(B, alt), q = 0.5 * rho * sp * sp * w.S.dragMul;
      if (q > 0) { const cap = 25 * w.S.g0 * v.m / q; if (chuteA > cap) { v.chuteScale = cap / chuteA; chuteA = cap; } }
    }
    return [cdA, chuteA];
  }
  /** a luz do Sol cai com o quadrado da distância (1 na órbita da Terra) */
  function solarDistFactor(w, v) {
    if (!w.starId) return 1; const home = w.bodies[w.rootId]; let x = v.x, y = v.y, id = v.body, n = 0;
    while (id && w.bodies[id] && w.bodies[id].parent && n++ < 6) { const B = w.bodies[id], r = bodyRel(w, B, w.t); x += r.x; y += r.y; id = B.parent; }
    const d = Math.hypot(x, y), a0 = (home && home.orbit) ? home.orbit.a : d; return clamp((a0 * a0) / Math.max(d * d, 1), 0.02, 6);
  }
  /** direção do Sol (ângulo, rad) vista do corpo `id` no tempo t: sai da posição heliocêntrica real (as órbitas em trilhos); sem estrela, usa o ajuste fixo */
  function sunAngleAt(w, id, t) {
    const fb = (w.S && w.S.sunAngle) || 0; let B = w.bodies[id]; if (!w.starId || !B || !B.parent) return fb;
    let x = 0, y = 0, n = 0;
    while (B && B.parent && n++ < 6) { const r = bodyRel(w, B, t); x += r.x; y += r.y; B = w.bodies[B.parent]; }
    return (x || y) ? Math.atan2(-y, -x) : fb;
  }
  function sunFactor(w, v, B) {
    const sa = sunAngleAt(w, B.id, w.t), sx = Math.cos(sa), sy = Math.sin(sa);
    const along = v.x * sx + v.y * sy, perp = Math.abs(v.x * sy - v.y * sx);
    return (along < 0 && perp < B.radius) ? 0 : 1;
  }
  function fine(w, v) { // precisa de passo fino?
    const B = w.bodies[v.body];
    if (v.landed) return true;
    for (const o of w.vessels) if (o !== v && !o.dead && o.body === v.body && o.parts.length && Math.abs(o.x - v.x) < 80 && Math.abs(o.y - v.y) < 80) return true; // perto de outra nave: passo fino para o contato ser resolvido com cuidado
    const alt = Math.hypot(v.x, v.y) - B.radius;
    if (alt < (B.atmo.height || 0) + 3000 || alt < 4000) return true;
    return v.parts.some(p => p.active && (p.def.type === 'engine' || p.def.type === 'srb') && (v.throttle > 0 || p.def.type === 'srb') && p.fuel + 1 > 0);
  }
  function maxStepFor(w, v) { return fine(w, v) ? 0.02 : 2; }

  /** nave pousada e parada (não é a ativa): não passa pelo passo completo, mas a bateria continua carregando com os painéis/RTG e gastando o consumo fixo — em segundo plano e barato */
  function idleCharge(w, v, dt) {
    if (!(v.batCap > 0) || v.dead) return;
    const B = w.bodies[v.body], rho = densityAt(B, Math.hypot(v.x, v.y) - B.radius);
    let eff = 0, any = false;
    for (const p of v.parts) { if (p.def.type !== 'solar') continue; if (p.ext == null) p.ext = 1;
      const want = v.solarWant != null ? v.solarWant : (p.stage != null && p.stage < 99 ? !!p.fired : !(rho > 1e-6)); if (want) any = true;
      const tg = want ? 1 : 0, st = dt / 3.5; p.ext = p.ext < tg ? Math.min(tg, p.ext + st) : Math.max(tg, p.ext - st); eff += (p.def.watts || 0) * p.ext * p.ext; }
    v.solarNow = eff; v.solarTarget = any;
    const prod = eff * sunFactor(w, v, B) * solarDistFactor(w, v) + (v.genW || 0), cons = v.drawW || 0;
    v.charge = clamp(v.charge + (prod - cons) * dt / 3600, 0, v.batCap); v.powerW = prod - cons;
  }
  /** "caixa-preta": estado da nave no instante da perda, para o relatório de falha (diagnose) */
  function blackbox(w, v) {
    if (v.bb || v.debris) return;
    try {
      const B = w.bodies[v.body], r = Math.hypot(v.x, v.y), alt = groundAlt(w, v), rvx = v.vx + B.omega * v.y, rvy = v.vy - B.omega * v.x, vr = (rvx * v.x + rvy * v.y) / (r || 1);
      const ps = v.parts, has = t => ps.filter(p => p.def.type === t);
      const fuel = ps.reduce((a, p) => a + (p.def.type === 'tank' && !p.def.mono ? (p.fuel || 0) : 0), 0), ch = ps.filter(p => isChute(p.def));
      v.bb = { body: B.id, atmo: !!(B.atmo && B.atmo.height > 0), alt, sp: Math.hypot(rvx, rvy), vr, T: v.T, heatTol: v.heatTol, fuel, m: v.m,
        chutes: ch.length, chuteOpen: ch.filter(p => p.deployed).length, chuteStaged: ch.filter(p => p.stage < 99 || p.fired).length,
        shield: ps.some(p => p.def.type === 'shield' || p.def.ablative || p.def.inflate), legs: ps.some(p => p.def.type === 'leg'), engines: ps.filter(p => p.def.type === 'engine' || p.def.type === 'srb').length,
        crash: (w.S.crashSpeed || 6) + (v.legBonus || 0), sas: v.sas, autoChutes: w.S.autoChutes !== false };
    } catch (e) { v.bb = null; }
  }
  /** relatório de falha: causa em palavras simples + o que mudar (lista curta, mais provável primeiro) */
  function diagnose(reason, bb) {
    const R = String(reason || ''), b = bb || {}, tips = [];
    if (/incinerada/.test(R)) return { cause: 'Chegou perto demais da estrela.', tips: ['Mantenha o periélio bem acima da superfície da estrela.'] };
    if (/superaqueceu/.test(R)) {
      if (!b.shield) tips.push('Sem escudo térmico: coloque um escudo embaixo da cápsula antes de voltar da órbita.');
      tips.push('Entrada íngreme demais: deixe o periastro entre 20 e 35 km (não mais fundo) para frear aos poucos.');
      if (b.shield) tips.push('Caia com o escudo para a frente: SAS em RETRÓGRADO durante a reentrada.');
      return { cause: 'A nave aqueceu além do limite na entrada atmosférica.', tips };
    }
    if (/carga aerodinâmica/.test(R)) return { cause: 'A nave virou de lado em alta velocidade dentro da atmosfera e se partiu.', tips: ['Incline devagar durante a subida e siga a direção do movimento (SAS PRÓGRADO).', 'Aletas na base deixam o foguete estável; peso no topo e aletas embaixo.'] };
    if (/tombou/.test(R)) return { cause: 'A nave tombou depois de pousar.', tips: ['Pernas mais afastadas alargam a base.', 'Pouse em terreno plano e em pé (inclinação perto de 0°).'] };
    if (/colidiu com/.test(R)) return { cause: 'Bateu em outra nave rápido demais.', tips: ['Na aproximação, zere a velocidade relativa antes de encostar (abaixo de 1 m/s).'] };
    const m = /colidiu a ([\d.]+)/.exec(R);
    if (m) {
      const sp = +m[1], tl = /inclinação (\d+)/.exec(R), tilt = tl ? +tl[1] : 0;
      if (b.atmo && !b.chutes) tips.push('Sem paraquedas: adicione um no topo da cápsula para pousar com ar.');
      else if (b.atmo && b.chutes && !b.chuteOpen && !b.chuteStaged && !b.autoChutes) tips.push('O paraquedas estava fora dos estágios: ponha-o num estágio ou abra pelo botão.');
      else if (b.atmo && b.chutes && !b.chuteOpen) tips.push('O paraquedas não chegou a abrir: ele só abre caindo e abaixo da altitude de abertura; acione o estágio dele mais cedo.');
      else if (b.atmo && b.chuteOpen) tips.push('Paraquedas pequeno para essa massa: use um maior ou mais de um.');
      if (!b.atmo && b.engines && b.fuel > 1) tips.push('Ainda havia combustível: comece a queima de pouso mais cedo e chegue ao chão abaixo de ' + Math.round(b.crash || 6) + ' m/s.');
      else if (!b.atmo && b.engines) tips.push('O combustível acabou antes do pouso: leve mais Δv para descer.');
      else if (!b.atmo && !b.engines) tips.push('Sem motor não há como frear onde não há ar.');
      if (tilt > 20) tips.push('Tocou o chão inclinado (' + tilt + '°): use SAS RETRÓGRADO e pouse em pé.');
      if (!b.legs && sp < (b.crash || 6) * 3) tips.push('Pernas de pouso aguentam toques mais fortes.');
      return { cause: 'Bateu no chão a ' + sp.toFixed(1) + ' m/s (o limite era ' + Math.round(b.crash || 6) + ' m/s).', tips };
    }
    return { cause: R, tips };
  }
  function destroy(w, v, why) {
    if (v.dead) return; blackbox(w, v); v.dead = true; v.reason = why;
    if (v.debris) return; // pedaço de destroços que se desfaz: sem aviso
    w.events.push({ t: w.t, kind: v === w.active ? 'crash' : 'info', msg: v.name + ': ' + why, vid: v.id });
  }
  /** desintegração progressiva: em vez de sumir de uma vez, a nave se parte em destroços que continuam na simulação.
   *  Tanques com combustível e motores explodem (clarões escalonados, empurram os vizinhos); o resto vira pedaços soltos com velocidade espalhada e giro,
   *  que caem, quicam e só se desfazem se baterem forte de novo. Determinístico (semente = tempo e id da nave). opt.sp = velocidade do impacto (m/s). */
  function breakup(w, v, why, opt) {
    opt = opt || {};
    const S = w.S; if (v.dead) return; blackbox(w, v);
    if (S.breakup === false || v.parts.length < 2) { destroy(w, v, why); return; }
    const B = w.bodies[v.body], sp = Math.max(opt.sp || 0, 4);
    let seed = (Math.floor(w.t * 1000) * 2654435761 + v.id * 40503) >>> 0;
    const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const rr = Math.hypot(v.x, v.y) || 1, gx = v.x / rr, gy = v.y / rr; // "para cima" local
    const rvx = v.vx + B.omega * v.y, rvy = v.vy - B.omega * v.x; // velocidade relativa ao chão
    const vr = rvx * gx + rvy * gy, vtx = rvx - vr * gx, vty = rvy - vr * gy;
    const fire = [], keep = [], wk = [];
    const crash = S.crashSpeed || 6;
    for (const p of v.parts) {
      const fuel = p.fuel || 0, fr = p.def.fuel ? fuel / Math.max(1, p.def.fuel * (S.fuelMul || 1)) : 0;
      const boomy = (p.def.type === 'tank' && fuel > 1 && !p.def.mono) || ((p.def.type === 'engine' || p.def.type === 'srb') && fuel > 1) || (p.def.type === 'tank' && fuel > 1);
      if (boomy && rnd() < Math.min(1, 0.25 + sp / (crash * 5)) * (0.4 + 0.6 * Math.min(1, fr * 2 + 0.2))) { const [ox, oy] = rot(p.lx, p.ly, v.ang); fire.push({ x: v.x + ox, y: v.y + oy, m: (p.def.dryMass || 0) + fuel, s: Math.max(p.w, p.h), d: 0.05 + rnd() * 0.9 + fire.length * 0.06 }); }
      else if ((p.def.impactTol != null ? p.def.impactTol : crash) < sp * 0.9 || rnd() < 0.3) wk.push(p); else keep.push(p);
    }
    const dead = new Set(fire.length ? [] : []);
    const groups = []; for (const p of wk) groups.push([p]);
    if (keep.length) for (const c of components(keep)) groups.push(c);
    if (!groups.length && !fire.length) { destroy(w, v, why); return; }
    groups.sort((a, b) => b.reduce((m, p) => m + (p.def.dryMass || 0), 0) - a.reduce((m, p) => m + (p.def.dryMass || 0), 0));
    const lost = groups.splice(12); for (const g of lost) for (const p of g) { const [ox, oy] = rot(p.lx, p.ly, v.ang); fire.push({ x: v.x + ox, y: v.y + oy, m: (p.def.dryMass || 0), s: Math.max(p.w, p.h), d: 0.1 + rnd() * 0.7 }); }
    const kick = new Map(), pods = v.parts.some(p => p.def.type === 'pod');
    for (const g of groups) {
      let m = 0, cx = 0, cy = 0; for (const p of g) { const pm = (p.def.dryMass || 0) + (p.fuel || 0) + 1; m += pm; cx += pm * p.lx; cy += pm * p.ly; } cx /= m; cy /= m;
      const [ox, oy] = rot(cx, cy, v.ang), k = newVessel(w, g, g.length === 1 ? g[0].def.name : 'Destroços');
      k.body = v.body; k.x = v.x + ox; k.y = v.y + oy; k.ang = v.ang; k.debris = true; k.sas = 'off'; k.stageIdx = 99; k.T = v.T; k.charge = 0; k.age = 0; k.landed = false;
      let dx = ox, dy = oy; const dn = Math.hypot(dx, dy); if (dn < 0.3) { const a = rnd() * 6.283; dx = Math.cos(a); dy = Math.sin(a); } else { dx /= dn; dy /= dn; }
      let bx = 0, by = 0; for (const f of fire) { const ex = k.x - f.x, ey = k.y - f.y, d = Math.hypot(ex, ey) + 2; const imp = Math.min(30, f.m * 0.02 / d / Math.max(1, m / 400)) ; bx += ex / d * imp; by += ey / d * imp; }
      const scat = (0.12 + 0.35 * rnd()) * Math.min(sp, 80) / Math.sqrt(Math.max(1, m / 120)) + 2 * rnd();
      const up = Math.abs(vr) * (0.12 + 0.22 * rnd()) + 1.5 * rnd();
      const lvx = vtx * (0.55 + 0.3 * rnd()) + (dx * scat + gx * up + bx), lvy = vty * (0.55 + 0.3 * rnd()) + (dy * scat + gy * up + by);
      k.vx = -B.omega * k.y + lvx; k.vy = B.omega * k.x + lvy;
      k.angVel = (rnd() - 0.5) * 2 * Math.min(6, 0.5 + sp / 25) / Math.sqrt(Math.max(1, m / 600));
      for (const p of g) { p.lx -= cx; p.ly -= cy; }
      computeProps(k); k.burnUntil = w.t + (g.some(p => p.fuel > 1) ? 6 : 0);
      k.ign = {}; kick.set(k, 1);
      w.vessels.push(k);
    }
    for (const a of w.vessels) if (a.debris) { a.ign = a.ign || {}; for (const b of w.vessels) if (b.debris && b !== a) a.ign[b.id] = Math.max(a.ign[b.id] || 0, w.t + 2.5); }
    v.blasts = fire; v.shattered = groups.length;
    destroy(w, v, why + (groups.length ? ' — a nave se partiu em ' + groups.length + ' pedaços' : ''));
  }

  /** cargas aerodinâmicas distribuídas pelas peças: torque (centro de pressão × centro de massa), sustentação das aletas, amortecimento e carga lateral */
  function aeroLoads(w, v, B, rho) {
    const S = w.S, out = { tau: 0, fx: 0, fy: 0, lat: 0, damp: 0 };
    if (rho <= 0) return out;
    const [rvx, rvy] = relVel(w, B, v.x, v.y, v.vx, v.vy), sp = Math.hypot(rvx, rvy), q = 0.5 * rho * sp * sp, mul = S.aeroTorque == null ? 1 : S.aeroTorque;
    v.airVx = rvx; v.airVy = rvy; // velocidade em relação ao ar (com vento): o desenho do paraquedas usa a mesma direção da física
    if (sp > 1) {
      const [ux, uy] = rot(rvx / sp, rvy / sp, -v.ang); // direção do movimento no referencial da nave
      let sumW = 0; const ws = v.parts.map(p => { const k = (p.w * Math.abs(uy) + p.h * Math.abs(ux) * (p.def.latMul || 1)) * (p.def.dragMul || 1); sumW += k; return k; });
      const [cdA] = dragAreas(w, v, B), D = q * S.dragMul * cdA; let latF = 0;
      if (sumW > 0) v.parts.forEach((p, i) => { const f = D * ws[i] / sumW, Fx = -ux * f, Fy = -uy * f; out.tau += p.lx * Fy - p.ly * Fx; latF += Fx; });
      for (const p of v.parts) {
        if (p.deployed && isChute(p.def)) { const f = q * S.dragMul * (p.def.chuteArea || 0) * 1.2 * (p.infl == null ? 1 : p.infl) * (v.chuteScale || 1), Fx = -ux * f, Fy = -uy * f, a = Math.hypot(p.lx, p.ly);
          // as cordas puxam o ponto de fixação para o lado de onde vem o ar. Caindo de cabeça para baixo (fixação a jusante do CM) a força passa quase pelo CM e o torque some
          // (equilíbrio instável, ficava em pé de cabeça para baixo): garante um mínimo para a nave virar e pender do paraquedas
          let tq = p.lx * Fy - p.ly * Fx; if (a > 0.3 && (p.lx * -ux + p.ly * -uy) < 0) { const mn = 0.35 * f * a; if (Math.abs(tq) < mn) tq = (tq < 0 || (tq === 0 && p.lx > 0) ? -1 : 1) * mn; } out.tau += tq; }
        if (p.def.lift) {
          const odd = (p.rotK || 0) % 2 === 1, un = odd ? uy : ux, ut = odd ? ux : uy, A = p.def.w * p.def.h * p.def.lift, Fn = -q * A * un * Math.abs(ut) * 2.2;
          const Fx = odd ? 0 : Fn, Fy = odd ? Fn : 0; out.fx += Fx; out.fy += Fy; out.tau += p.lx * Fy - p.ly * Fx; latF += Fx;
        }
      }
      if (S.bodyLift !== 0) { // força normal do corpo esbelto: age perto do nariz (por isso o CP fica à frente sem aletas).
        // Usa a largura do NARIZ (peça do topo). Antes usava a peça mais larga do foguete inteiro: motores largos ou laterais embaixo multiplicavam a força no nariz e deixavam instável o foguete que o editor mostrava como estável.
        let top = null; for (const p of v.parts) if (!p.def.lift && (!top || p.ly + p.h / 2 > top.ly + top.h / 2)) top = p; top = top || v.parts[0];
        const nw = top.w, Fn = -q * (S.bodyLift == null ? 0.7 : S.bodyLift) * 2 * 0.785 * nw * nw * ux * Math.abs(uy), yN = top.ly + top.h / 2 - 0.47 * top.h;
        out.fx += Fn; out.tau += -yN * Fn; latF += Fn;
      }
      out.lat = Math.abs(latF); out.tau *= mul;
    }
    // amortecimento aerodinâmico da rotação
    let td = 0; for (const p of v.parts) { const vx = -v.angVel * p.ly, vy = v.angVel * p.lx, Fx = -0.5 * rho * 0.9 * p.h * vx * Math.abs(vx), Fy = -0.5 * rho * 0.9 * p.w * vy * Math.abs(vy); td += p.lx * Fy - p.ly * Fx; }
    for (const p of v.parts) if (p.deployed && isChute(p.def)) { const arm = p.ly + 3, vx = -v.angVel * arm, Fx = -0.5 * rho * S.dragMul * (p.def.chuteArea || 0) * (p.infl || 0) * vx * Math.abs(vx); td += -arm * Fx; }
    if (!isFinite(td)) td = 0; out.damp = td * mul; return out;
  }
  /** análise estática para o editor: centro de massa, de pressão e de empuxo */
  function analyze(w, design) {
    if (designError(design)) return null;
    if (design.parts.some(p => !w.parts[p.pid])) design = Object.assign({}, design, { parts: design.parts.filter(p => w.parts[p.pid]) });
    const ps = instParts(w, design); if (!ps.length) return null;
    let m = 0, cx = 0, cy = 0; for (const p of ps) { p.mass = (p.def.dryMass || 0) + p.fuel; p.cx = p.gx + p.w / 2; p.cy = p.gy + p.h / 2; m += p.mass; cx += p.mass * p.cx; cy += p.mass * p.cy; }
    cx /= m; cy /= m; let F = 0, tx = 0, ty = 0, tau = 0, lw = 0, lx = 0, ly = 0, hasFin = false, Fh = 0, Fv = 0, gim = 0;
    for (const p of ps) {
      const d = p.def; if (d.type === 'engine' || d.type === 'srb') { const f = d.thrust * w.S.thrustMul, k = p.rotK, dx = k === 1 ? -1 : k === 3 ? 1 : 0, dy = k === 0 ? 1 : k === 2 ? -1 : 0; F += f; tx += f * p.cx; ty += f * p.cy; Fh += f * dx; Fv += f * dy; tau += (p.cx - cx) * f * dy - (p.cy - cy) * f * dx; if (d.gimbal) gim += f * Math.max(1.5, Math.abs(p.cy - cy)) * Math.sin(d.gimbal * Math.PI / 180); }
      const k = p.h * (d.latMul || 1) * (d.dragMul || 1); lw += k; lx += k * p.cx; ly += k * p.cy; if (d.lift) hasFin = true;
    }
    const grav = w.bodies[w.rootId].surfaceG * w.S.gravityMul;
    let lowY = Infinity; for (const p of ps) lowY = Math.min(lowY, p.gy); let b0 = Infinity, b1 = -Infinity; for (const p of ps) if (p.gy <= lowY + 0.51) { b0 = Math.min(b0, p.gx); b1 = Math.max(b1, p.gx + p.w); }
    return { m, base: [b0, b1], tips: w.S.tipOver !== false && (cx < b0 - 0.02 || cx > b1 + 0.02), com: [cx, cy], thrust: F ? [tx / F, ty / F] : null, F, cop: lw ? [lx / lw, ly / lw] : null, torque: tau, gimbal: gim, twr: F ? Math.hypot(Fh, Fv) / (m * grav) : 0, hasFin,
      offset: F ? Math.abs(tau) / F : 0, aeroMargin: lw ? cy - ly / lw : 0 };
  }

  function stepVessel(w, v, dt, ctl) {
    if (v.dead) return;
    const S = w.S; let B = w.bodies[v.body]; v.age += dt;
    if (v.debris && !v.dead && v.age > (v.landed ? 45 : 400) && v !== w.active) { v.dead = true; return; } // destroços antigos somem em silêncio
    const r = Math.hypot(v.x, v.y), alt = r - B.radius, rho = densityAt(B, alt), pressure = B.atmo && B.atmo.density0 ? rho / B.atmo.density0 : 0;
    const wasActive = v === w.active;
    // comunicação obrigatória (carreira): nave SEM tripulação e sem enlace com o centro de controle não obedece (motor desliga, sem comandos; a atitude só se mantém)
    if (S.commsRequired && v.age > 3) {
      const crewed = v.parts.some(p => p.def.crew);
      if (!crewed && !hasSignal(w, v)) { if (!v.noLink) { v.noLink = true; w.events.push({ t: w.t, kind: 'warn', msg: 'Sem enlace: a nave sem tripulação não obedece até recuperar o sinal', vid: v.id }); } v.throttle = 0; if (ctl) ctl = { rot: 0, drive: 0 }; }
      else if (v.noLink) { v.noLink = false; w.events.push({ t: w.t, kind: 'info', msg: 'Enlace restabelecido', vid: v.id }); }
    } else if (v.noLink) v.noLink = false;
    if (!v.landed && v.age > 0.5) v.flew = true; // já decolou alguma vez: não pode mais ser recolhido com reembolso
    if (v.throttle && !v.hasPod && !v.parts.some(p => p.def.type === 'pod')) v.throttle = 0; // sem cápsula/núcleo não há quem comande: motor a líquido desliga (foguete sólido queima até acabar)
    // energia
    const powered = v.charge > 0 || v.batCap === 0 && false;
    const torquing = wasActive && ctl && (ctl.rot !== 0 || (v.sas !== 'off'));
    const pumpOn = !!v.pump && v.parts.some(p => p.def.pump), beamOn = !!v.beam && v.beamMax > 0;
    if (v.assist && !(v.hasAssist && v.charge > 0.001)) v.assist = false;
    { // painéis solares dobráveis: abrem sozinhos fora da atmosfera (ou por comando) e recolhem quando mandados
      const sp = v.parts.filter(p => p.def.type === 'solar');
      if (sp.length) { let eff = 0, anyOpen = false;
        for (const p of sp) { if (p.ext == null) p.ext = 1;
          // painel com estágio só abre quando o estágio dispara (ou pelo botão); sem estágio abre sozinho no vácuo
          const want = v.solarWant != null ? v.solarWant : (p.stage != null && p.stage < 99 ? !!p.fired : !(rho > 1e-6)); if (want) anyOpen = true;
          const tg = want ? 1 : 0, st = dt / 3.5; p.ext = p.ext < tg ? Math.min(tg, p.ext + st) : Math.max(tg, p.ext - st); eff += (p.def.watts || 0) * p.ext * p.ext; }
        v.solarNow = eff; v.solarTarget = anyOpen; } else { v.solarNow = 0; }
    }
    const prod = (v.solarNow || 0) * sunFactor(w, v, B) * solarDistFactor(w, v) * (v.sk && v.sk[15] ? 1.2 : 1) + v.genW, cons = v.drawW + (torquing ? v.torqueW : 0) + (v.assist ? 35 : 0) + (v.drvOn ? v.driveW * (v.sk && v.sk[9] ? 0.8 : 1) : 0) + (pumpOn ? 40 : 0) + (beamOn ? v.beamMax : 0);
    v.charge = clamp(v.charge + (prod - cons) * dt / 3600, 0, v.batCap);
    v.powerW = prod - cons; const hasPower = v.charge > 0.001;
    // pouso assistido (Núcleo Ciclope): segura a razão de descida e freia a velocidade horizontal
    const galt = groundAlt(w, v);
    if (v.assist && !v.landed && galt < 30000 && v.charge > 0.001) {
      const g = B.mu / (r * r), ux = v.x / r, uy = v.y / r, rv = relVel(w, B, v.x, v.y, v.vx, v.vy);
      const vr = rv[0] * ux + rv[1] * uy, hx = rv[0] - vr * ux, hy = rv[1] - vr * uy, vh = Math.hypot(hx, hy);
      const es1 = engineState(w, v, 1, pressure), aMax = es1.F / v.m;
      if (aMax > g * 1.05) {
        const vd = -(1.2 + Math.sqrt(2 * 0.55 * (aMax - g) * Math.max(galt - 2, 0)));
        const tilt = vh > 2 ? clamp(vh / 25, 0, 0.9) : 0, hh = vh > 0.01 ? [hx / vh, hy / vh] : [0, 0];
        const pointX = ux * Math.cos(tilt) - hh[0] * Math.sin(tilt), pointY = uy * Math.cos(tilt) - hh[1] * Math.sin(tilt);
        v.holdAng = Math.atan2(-pointX, pointY); v.sas = 'hold';
        const aligned = Math.max(0, Math.cos(wrap(v.holdAng - v.ang)));
        const aNeed = vr < -1.2 ? (vr * vr - 1.44) / (2 * Math.max(galt - 1, 0.5)) : 0;
        if (aNeed > 0.45 * Math.max(aMax * Math.cos(tilt) - g, 0.1) || vh > 8) v.assistBrake = true;
        const brake = !!v.assistBrake;
        v.throttle = brake ? clamp((g + aNeed * 1.15 - (vr > -1.2 ? (vr + 1.2) * 3 : 0) + (vh > 8 ? 0.2 * aMax : 0)) / (aMax * Math.max(Math.cos(tilt), 0.3)), 0, 1) * aligned : 0;
        if (brake) v.parts.forEach(p => { if (p.def.type === 'engine' && !p.fired && p.stage === v.stageIdx) { p.active = true; p.fired = true; } });
        v.assistOn = true;
      }
    } else { v.assistOn = false; if (v.assist && v.landed) { v.assist = false; v.throttle = 0; v.assistBrake = false; } }
    // empuxo
    const thr = wasActive && ctl ? v.throttle : (v.throttle || 0);
    const es = engineState(w, v, thr, pressure);
    const scale = burn(v, es, dt); const F = es.F * scale, tau = es.tau * scale;
    // rotor: empuxo para cima proporcional ao gás e à densidade do ar; gasta bateria
    let rotY = 0; if (v.rotorN > 0 && rho > 0.08 && thr > 0 && v.charge > 0.002 && !v.noLink) { rotY = v.rotorN * thr * Math.min(1.6, rho / 0.5); v.charge = Math.max(0, v.charge - v.rotorW * thr * dt / 3600); v.rotorOn = true; } else v.rotorOn = false;
    v.thrustN = F; v.maxAcc = F / v.m;
    if (es.F > 0) { computeProps(v); recenter(v); } // massa e centro de massa mudam ao queimar
    // moedor de pedra: o funil dos motores Mastiga-Pedra enche sozinho com a nave pousada (e mais rápido com a pata ancorada)
    if (v.landed) for (const p of v.parts) { const d = p.def; if (d.rockCap && p.fuel < d.rockCap) { p.fuel = Math.min(d.rockCap, p.fuel + d.rockRate * dt * (v.anchored ? 2 : 1)); v.massDirty = true; } }
    if (v.massDirty && dt <= 0.5) { computeProps(v); recenter(v); v.massDirty = false; }
    // Tanque-Bomba: despeja combustível na nave mais próxima (< 50 m)
    if (pumpOn && v.charge > 0.001 && dt <= 1) {
      const o = nearestVessel(w, v, 50);
      if (o) {
        let room = 0; const dst = o.parts.filter(p => p.def.type === 'tank' && p.fuel < (p.def.fuel || 0) * S.fuelMul);
        const rate = v.parts.filter(p => p.def.pump).reduce((a, p) => a + (p.def.pumpRate || 0), 0) * dt * (v.sk && v.sk[14] ? 2 : 1); let moved = 0;
        for (const t of v.parts.filter(p => p.def.type === 'tank' && p.fuel > 0)) { if (moved >= rate) break; for (const q of dst) { const free = (q.def.fuel || 0) * S.fuelMul - q.fuel, d = Math.min(free, t.fuel, rate - moved); if (d > 0) { q.fuel += d; t.fuel -= d; moved += d; } if (t.fuel <= 0 || moved >= rate) break; } }
        v.pumped = moved / dt; if (moved > 0) { computeProps(v); recenter(v); computeProps(o); recenter(o); } else v.pump = false;
      } else v.pump = false;
    } else if (v.pump && !pumpOn) v.pump = false;
    // Painel Raio-de-Cristal: transmite energia por feixe (20% de perda) para a nave mais próxima (< 20 km)
    if (beamOn && v.charge > 0.002) {
      const o = nearestVessel(w, v, 20000);
      if (o && o.batCap > 0 && o.charge < o.batCap - 1e-6) { const gain = v.beamMax * 0.8 * dt / 3600; o.charge = Math.min(o.batCap, o.charge + gain); v.beamTo = o.id; }
      else { v.beam = false; v.beamTo = null; }
    } else if (v.beam) { v.beam = false; v.beamTo = null; }
    // estação de recarga: carrega, por tomada, as naves pousadas por perto (< 25 m) com cabo/tomada
    if (v.chargeRate > 0 && v.landed && v.charge > 0.002) {
      let tgt = null, bd = 25; for (const o of w.vessels) if (o !== v && !o.dead && o.body === v.body && o.landed && o.hasPlug && o.batCap > 0 && o.charge < o.batCap - 1e-6) { const dd = Math.hypot(o.x - v.x, o.y - v.y); if (dd < bd) { bd = dd; tgt = o; } }
      if (tgt) { const gain = Math.min(v.chargeRate * dt / 3600, tgt.batCap - tgt.charge, v.charge * 0.9); tgt.charge += gain; v.charge -= gain / 0.9; v.chargeTo = tgt.id; } else v.chargeTo = null;
    } else if (v.chargeTo != null) v.chargeTo = null;
    // depósito: bombeia combustível, por tomada, para naves pousadas por perto (< 25 m)
    if (v.depotRate > 0 && v.landed && v.charge > 0.002) {
      let tgt = null, bd = 25; for (const o of w.vessels) if (o !== v && !o.dead && o.body === v.body && o.landed && o.hasPlug && o.tankCap > 0) { const dd = Math.hypot(o.x - v.x, o.y - v.y); if (dd < bd) { bd = dd; tgt = o; } }
      if (tgt) {
        let amt = v.depotRate * dt; const src = v.parts.filter(p => p.def.type === 'tank' && !p.def.mono && p.fuel > 0), dst = tgt.parts.filter(p => p.def.type === 'tank' && !p.def.mono && p.fuel < p.def.fuel * w.S.fuelMul - 1e-6);
        let moved = 0; for (const s of src) { for (const t of dst) { if (amt <= 0 || s.fuel <= 0) break; const n = Math.min(amt, s.fuel, t.def.fuel * w.S.fuelMul - t.fuel); if (n > 0) { s.fuel -= n; t.fuel += n; amt -= n; moved += n; } } }
        if (moved > 0) { v.charge = Math.max(0, v.charge - 40 * dt / 3600); v.chargeTo = tgt.id; tgt.fueledAt = w.t; }
      }
    }
    // pouso
    if (v.landed) {
      const ph = v.surf + B.omega * w.t;
      const radial = [Math.cos(ph), Math.sin(ph)], up = [-Math.sin(v.ang), Math.cos(v.ang)];
      const g = B.mu / (B.radius * B.radius);
      const tw = rot(es.Fx * scale, es.Fy * scale + rotY, v.ang);
      if ((F > 0 || rotY > 0) && (tw[0] * radial[0] + tw[1] * radial[1]) > v.m * g * 1.0005) {
        v.landed = false; v.liftT = w.t; placeLanded(w, v, B); v.vx += radial[0] * 0.5; v.vy += radial[1] * 0.5; // solta do solo
        v.x += radial[0] * 0.05; v.y += radial[1] * 0.05;
      } else {
        if (v.anchored && (F > 0 || !v.parts.some(p => p.def.anchor))) v.anchored = false;
        drillIsru(w, v, dt);
        if (v.anchored) { v.rocks = Math.min(5000, (v.rocks || 0) + v.parts.reduce((a, p) => a + (p.def.mineRate || 0), 0) * dt); v.tipV = 0; v.tilt = v.tilt * 0.98; }
        else if (S.tipOver !== false && F <= 0 && v.baseX0 != null && v.rideOn == null) { // tombar: gira em torno do apoio (gravidade × braço, com a inércia da nave) até outro ponto encostar; só o impacto quebra
          const g = B.mu / (B.radius * B.radius), m = 0.02;
          // lado da queda: CoM (x = 0) além da borda do apoio, ou apoiado num ponto só (uma roda, uma quina) = equilíbrio instável
          const dirOf = c => 0 > c.x1 + m ? -1 : 0 < c.x0 - m ? 1 : (c.x1 - c.x0 < 0.12) ? ((c.x0 + c.x1) / 2 <= 0 ? -1 : 1) : 0;
          // base larga e nave dentro do ângulo limite: assenta nas pernas e volta a ficar em pé (como antes, sem física de queda)
          let fall = v.baseX0 > 0.02 || v.baseX1 < -0.02 || v.tipV > 0 || v.toppled;
          if (!fall) { const c0 = contactSpan(v, 0); if (c0.x1 - c0.x0 < 0.12) fall = true; } // em pé sobre um ponto só (uma roda): instável
          if (!fall && Math.abs(v.tilt) > 0.01) {
            const hw = Math.max(0.3, (v.baseX1 - v.baseX0) / 2), hC = Math.max(0.3, -lowestPoint(v, 0)), thc = Math.atan(hw / hC), sgn = Math.sign(v.tilt);
            if (Math.abs(v.tilt) > thc) fall = true; else { v.tilt -= sgn * Math.min(Math.abs(v.tilt), 0.3 * dt); v.tipV = 0; }
          }
          const c = fall ? contactSpan(v, v.tilt) : null, dir = fall ? dirOf(c) : 0;
          if (dir) {
            const px = dir < 0 ? c.x1 : c.x0, r2 = px * px + c.low * c.low, alpha = v.m * g * Math.max(Math.abs(px), 0.05) / (v.I + v.m * r2);
            v.tipV = (v.tipV || 0) + alpha * dt; const t0 = v.tilt, t1 = t0 + dir * v.tipV * dt;
            if (dirOf(contactSpan(v, t1)) === dir) v.tilt = t1;
            else { // neste passo outro ponto encosta: acha o ângulo do toque (bisseção) e mede o impacto do ponto que desceu
              let lo = t0, hi = t1; for (let k = 0; k < 18; k++) { const mid = (lo + hi) / 2; if (dirOf(contactSpan(v, mid)) === dir) lo = mid; else hi = mid; }
              v.tilt = hi; const ce = contactSpan(v, hi), arm = Math.max(Math.abs(ce.x1 - px), Math.abs(ce.x0 - px), 0.3), vi = v.tipV * arm; v.tipV = 0;
              if (vi > S.crashSpeed + (v.legBonus || 0)) { placeLanded(w, v, B); breakup(w, v, 'tombou e bateu no chão a ' + vi.toFixed(1) + ' m/s (pernas mais afastadas ou peso mais baixo evitam a queda)', { sp: vi }); return; }
              if (Math.abs(v.tilt) > 1.0 && !v.toppled) { v.toppled = true; w.events.push({ t: w.t, kind: 'warn', msg: 'A nave tombou de lado (centro de massa fora da base). Recupere ou encerre o voo.', vid: v.id }); }
            }
            if (Math.abs(v.tilt) > Math.PI) v.tilt -= Math.sign(v.tilt) * 2 * Math.PI;
          } else v.tipV = 0;
        }
        { // rover: rodas movem a nave pelo chão (precisa de bateria, estar em pé e sem âncora)
          const dr = wasActive && ctl ? clamp(ctl.drive || 0, -1, 1) : 0; v.drvV = v.drvV || 0; v.odo = v.odo || {};
          const sig = !(v.driveF > 0) || v.parts.some(p => p.def.crew) || hasSignal(w, v); v.drvNoSig = v.driveF > 0 && !sig; // rover sem tripulação só obedece com enlace (direto ou por relés); com tripulação a bordo dirige sem sinal (como as naves tripuladas)
          const can = v.driveF > 0 && sig && !v.anchored && v.charge > 0 && Math.abs(v.tilt) < (v.sk && v.sk[9] ? 0.44 : 0.35) && F <= 0, tgt = can ? dr * v.driveV : 0;
          const aMax = Math.min(v.driveF / v.m, 0.3 * g), braking = dr !== 0 && Math.sign(dr) !== Math.sign(v.drvV) && v.drvV !== 0, acc = dr === 0 ? Math.max(0.3, 0.1 * g) /* rodando solto: só o atrito de rolamento */ : braking ? aMax * 1.6 /* inverter = frear */ : aMax, dv = tgt - v.drvV; v.drvV += Math.abs(dv) <= acc * dt ? dv : Math.sign(dv) * acc * dt;
          if (!v.driveF || Math.abs(v.drvV) < 1e-4) v.drvV = 0;
          v.drvOn = can && dr !== 0;
          if (v.drvV) { v.surf -= v.drvV * dt / B.radius; v.odo[B.id] = (v.odo[B.id] || 0) + Math.abs(v.drvV) * dt; }
        }
        placeLanded(w, v, B); lowT(v, dt, 0, rho); return;
      }
    }
    // aerodinâmica (torque, aletas, carga lateral)
    const aero = (!v.landed && rho > 0) ? aeroLoads(w, v, B, rho) : { tau: 0, fx: 0, fy: 0, lat: 0, damp: 0 };
    const maxLat = (S.maxLatG == null ? 14 : S.maxLatG) * S.g0 * (v.sk && v.sk[16] ? 1.25 : 1); // Soldador a bordo: juntas 25% mais fortes
    if (aero.lat > 0 && aero.lat / v.m > maxLat && v.age > 1) { breakup(w, v, 'desintegrou: carga aerodinâmica lateral de ' + (aero.lat / v.m / S.g0).toFixed(0) + ' g', { sp: Math.hypot(v.vx, v.vy) * 0.2 }); return; }
    // atitude
    if (dt <= 0.1) {
      let alpha = 0; const rcsOn = !v.rcsOff && v.rcsTorque > 0 && wasActive && ctl && rcsTanks(v).length > 0;
      const wmax = ((hasPower ? v.torqueMax : 0) + (hasPower && v.hasPod ? es.gim * scale : 0)) / v.I, rmax = rcsOn ? v.rcsTorque / v.I : 0, tmax = wmax + rmax;
      if (wasActive && ctl && tmax > 0) {
        const mf = v.sk && v.sk[1]; if (mf) v.rotS = (v.rotS || 0) + (clamp(ctl.rot, -1, 1) - (v.rotS || 0)) * Math.min(1, dt / 0.25); // Mão firme: o giro entra em rampa, sem tranco
        if (ctl.rot !== 0) { alpha = (mf ? v.rotS : clamp(ctl.rot, -1, 1)) * tmax; v.holdAng = v.ang; }
        else if (v.sas !== 'off') {
          let target = v.holdAng;
          const sp = Math.hypot(v.vx, v.vy);
          if (v.sas === 'pro' || v.sas === 'retro') { if (sp > 1) { const a = Math.atan2(-v.vy, v.vx) + 0; target = Math.atan2(-(v.vx), v.vy); if (v.sas === 'retro') target += Math.PI; } }
          else if (v.sas === 'target') { const o = nearestVessel(w, v, 5000); if (o) target = o.ang; }
          else if (v.sas === 'node') { if (v.nodeAng != null) target = v.nodeAng; }
          else if (v.sas === 'radial') target = Math.atan2(-v.x, v.y);
          else if (v.sas === 'antiradial') target = Math.atan2(-v.x, v.y) + Math.PI;
          const err = wrap(target - v.ang), lim = Math.min(1.5, 0.8 * Math.sqrt(2 * tmax * Math.abs(err))), want = clamp(err * 2.2, -lim, lim); // limite pela capacidade de frenagem: sem passar do alvo com pouco torque
          alpha = clamp((want - v.angVel) / (v.sk && v.sk[1] ? 0.27 : 0.35), -tmax, tmax);
        }
      }
      if (rmax > 0 && Math.abs(alpha) > wmax + 1e-9) { // RCS cobre o que as rodas não alcançam e gasta combustível
        const used = Math.min(1, (Math.abs(alpha) - wmax) / rmax); let need = v.rcsFlow * used * dt;
        for (const p of rcsTanks(v)) if (need > 0) { const d = Math.min(p.fuel, need); p.fuel -= d; need -= d; }
        v.rcsBurn = used; v.rcsRot = Math.sign(alpha) * used;
      } else { v.rcsBurn = 0; v.rcsRot = 0; }
      alpha += (tau + aero.tau) / v.I; if (aero.damp) alpha += clamp(aero.damp / v.I, -Math.abs(v.angVel) / dt * 0.9, Math.abs(v.angVel) / dt * 0.9);
      v.angVel += alpha * dt; v.ang += v.angVel * dt;
    } else { // passo grosso: segue o alvo do SAS instantaneamente, sem giro
      if (wasActive && hasPower && v.torqueMax > 0) v.angVel = 0; else v.ang += (v.angVel || 0) * dt; // peça solta/sem controle mantém o giro (inércia)
      if (wasActive && hasPower && v.torqueMax > 0 && v.sas !== 'off' && v.sas !== 'hold') {
        if (v.sas === 'pro') v.ang = Math.atan2(-v.vx, v.vy); else if (v.sas === 'retro') v.ang = Math.atan2(-v.vx, v.vy) + Math.PI;
        else if (v.sas === 'target') { const o = nearestVessel(w, v, 5000); if (o) v.ang = o.ang; }
        else if (v.sas === 'node') { if (v.nodeAng != null) v.ang = v.nodeAng; }
        else if (v.sas === 'radial') v.ang = Math.atan2(-v.x, v.y); else if (v.sas === 'antiradial') v.ang = Math.atan2(-v.x, v.y) + Math.PI;
      }
    }
    // translação (RK4)
    const [cdA, chuteA] = dragAreas(w, v, B);
    let rfx = 0, rfy = 0; v.rcsTx = 0; v.rcsTy = 0;
    if (!v.rcsOff && v.rcsLin > 0 && wasActive && ctl && (ctl.tx || ctl.ty)) { // translação por RCS: força no referencial da nave, gasta combustível (Isp 220 s)
      const tx = clamp(ctl.tx || 0, -1, 1), ty = clamp(ctl.ty || 0, -1, 1), Fm = Math.hypot(tx, ty) * v.rcsLin;
      let need = Fm / (220 * S.g0) * dt; const tk = rcsTanks(v), have = tk.reduce((a, p) => a + p.fuel, 0);
      if (have > 0 && dt <= 0.1) { const k = Math.min(1, have / Math.max(need, 1e-12)); for (const p of tk) { const d = Math.min(p.fuel, need * k * p.fuel / have); p.fuel -= d; } [rfx, rfy] = rot(tx * v.rcsLin * k, ty * v.rcsLin * k, v.ang); v.rcsLinOn = true; v.rcsTx = tx * k; v.rcsTy = ty * k; }
    }
    const tv = rot(es.Fx * scale + aero.fx, es.Fy * scale + aero.fy + rotY, v.ang); tv[0] += rfx; tv[1] += rfy;
    const f = (x, y, vx, vy) => accel(w, v, B, x, y, vx, vy, tv, cdA, chuteA);
    const x0 = v.x, y0 = v.y, u0 = v.vx, w0 = v.vy;
    if (v._rail && dt > 2 && !(rho > 0) && !tv[0] && !tv[1] && !v.landed && railMove(B, v, dt)) { v.aeroG = 0; lowT(v, dt, F, rho); if (v.dead) return; soi(w, v, dt); return; }
    const a1 = f(x0, y0, u0, w0);
    const a2 = f(x0 + u0 * dt / 2, y0 + w0 * dt / 2, u0 + a1[0] * dt / 2, w0 + a1[1] * dt / 2);
    const a3 = f(x0 + (u0 + a1[0] * dt / 2) * dt / 2, y0 + (w0 + a1[1] * dt / 2) * dt / 2, u0 + a2[0] * dt / 2, w0 + a2[1] * dt / 2);
    const a4 = f(x0 + (u0 + a2[0] * dt / 2) * dt, y0 + (w0 + a2[1] * dt / 2) * dt, u0 + a3[0] * dt, w0 + a3[1] * dt);
    v.x = x0 + dt * u0 + dt * dt / 6 * (a1[0] + a2[0] + a3[0]);
    v.y = y0 + dt * w0 + dt * dt / 6 * (a1[1] + a2[1] + a3[1]);
    v.vx = u0 + dt / 6 * (a1[0] + 2 * a2[0] + 2 * a3[0] + a4[0]);
    v.vy = w0 + dt / 6 * (a1[1] + 2 * a2[1] + 2 * a3[1] + a4[1]);
    { const [qx, qy] = relVel(w, B, x0, y0, u0, w0), qs = Math.hypot(qx, qy); v.aeroG = rho > 0 ? 0.5 * rho * qs * qs * S.dragMul * (cdA + chuteA) / v.m / S.g0 : 0; } // desaceleração do ar em g (HUD e tremor)
    lowT(v, dt, F, rho);
    if (v.dead) return;
    // paraquedas automáticos (depois de armados pelo estágio)
    // colisão
    const rn = Math.hypot(v.x, v.y);
    const radAng = Math.atan2(v.y, v.x) - Math.PI / 2;
    const lowest = lowestPoint(v, v.ang, radAng);
    // recém-decolada (empuxo > peso) e subindo: não reaterrissa no mesmo instante — com a nave inclinada no relevo o ponto mais baixo recalculado ainda tocava o solo e a nave ficava presa, queimando todo o combustível
    const liftingOff = v.liftT != null && w.t - v.liftT < 2 && F > 0 && (v.x * v.vx + v.y * v.vy) > 0;
    let touch = false;
    if (!liftingOff) { const near = rn - B.radius < maxTerrain(B); if (near && TERRAIN[B.id] && v.lowPts) { const fr = footRR(w, B, v, radAng + Math.PI / 2, v.ang); touch = fr != null ? rn <= fr : rn + lowest <= groundR(w, B, radAng + Math.PI / 2); } else touch = rn + lowest <= (near ? groundR(w, B, radAng + Math.PI / 2) : B.radius); }
    if (touch) {
      const rvx = v.vx + B.omega * v.y, rvy = v.vy - B.omega * v.x, sp = Math.hypot(rvx, rvy);
      const fsl = footSlope(w, B, v, radAng + Math.PI / 2), slc = fsl != null ? fsl : slopeAt(w, B, radAng + Math.PI / 2), tilt = Math.abs(wrap(v.ang - radAng + slc)) * 180 / Math.PI; // inclinação em relação ao chão, não à vertical
      let hard = sp > S.crashSpeed + (v.legBonus || 0) || tilt > S.crashTilt + (v.legBonus > 0 ? 12 : 0), spNow = sp, lost = [];
      if (v.debris) hard = sp > (S.crashSpeed || 6) * (v.parts.length > 1 ? 3.5 : 5); // destroços aguentam mais: quicam e rolam em vez de sumir
      // impacto parcial: as peças que tocam o solo e não aguentam a velocidade quebram e absorvem energia
      for (let round = 0; hard && round < 4 && S.partBreak !== false && v.parts.length > 1 && spNow < (S.crashSpeed + (v.legBonus || 0)) * 3.2 && tilt <= S.crashTilt + 30; round++) {
        const rad = Math.atan2(v.y, v.x) - Math.PI / 2, lw = lowestPoint(v, v.ang, rad), ux = -Math.sin(rad), uy = Math.cos(rad), br = [];
        for (const p of v.parts) { let pl = Infinity; for (const q of p.pts) { const [wx, wy] = rot(q[0], q[1], v.ang); pl = Math.min(pl, wx * ux + wy * uy); } if (pl <= lw + 0.25 && (p.def.impactTol != null ? p.def.impactTol : S.crashSpeed) < spNow) br.push(p); }
        if (!br.length || br.length >= v.parts.length) break;
        for (const p of br) lost.push(p.def.name);
        v.parts = v.parts.filter(p => !br.includes(p)); computeProps(v); recenter(v); separate(w, v); computeProps(v); recenter(v);
        spNow *= 0.62; const k = spNow / Math.max(sp, 0.01); // energia absorvida pela estrutura que quebrou
        { const rvx0 = v.vx + B.omega * v.y, rvy0 = v.vy - B.omega * v.x; v.vx = -B.omega * v.y + rvx0 * k; v.vy = B.omega * v.x + rvy0 * k; }
        v.angVel = 0; v.legBonus = v.legBonus || 0;
        hard = spNow > S.crashSpeed + (v.legBonus || 0) || tilt > S.crashTilt + (v.legBonus > 0 ? 12 : 0);
        if (!v.hasPod && !v.parts.some(p => p.def.type === 'pod')) { hard = true; break; }
      }
      if (lost.length) w.events.push({ t: w.t, kind: 'warn', msg: 'Impacto: quebraram ' + [...new Set(lost)].join(', '), vid: v.id });
      if (hard) breakup(w, v, 'colidiu a ' + sp.toFixed(1) + ' m/s (inclinação ' + tilt.toFixed(0) + '°)' + (lost.length ? ' — peças perdidas: ' + [...new Set(lost)].join(', ') : ''), { sp: sp });
      else {
        v.landed = true; v.tilt = wrap(v.ang - radAng + slc); v.surf = Math.atan2(v.y, v.x) - B.omega * (w.t + dt); v.throttle = 0; // (w.t + dt): a posição já é a do FIM do subpasso; com w.t a nave ganhava um salto lateral de ω·R·dt (~3 m a 60 Hz) ao tocar o solo
        placeLanded(w, v, B);
        stowChutes(w, v);
        if (wasActive) w.events.push({ t: w.t, kind: 'land', msg: 'Pouso em ' + B.name + ' a ' + sp.toFixed(1) + ' m/s', vid: v.id });
      }
    }
    // esfera de influência
    soi(w, v, dt);
  }
  /** exposição ao escoamento: área frontal projetada da nave COMO ESTÁ AGORA (peças articuladas, como painéis, só contam o que está aberto) dividida pela de projeto.
   *  Vem da mesma geometria do arrasto: o que fica mais exposto ao ar esquenta mais, sem número especial por peça. */
  function flowExposure(v, rvx, rvy) {
    const sp = Math.hypot(rvx, rvy); if (!(sp > 1)) return 1;
    const [ux, uy] = rot(rvx / sp, rvy / sp, -v.ang); let now = 0, full = 0;
    for (const p of v.parts) {
      const f = p.ext != null ? 0.07 + 0.93 * clamp(p.ext, 0, 1) : 1, lm = p.def.latMul || 1, dm = p.def.dragMul || 1;
      full += (p.w * Math.abs(uy) + p.h * Math.abs(ux) * lm) * dm; now += (p.w * f * Math.abs(uy) + p.h * Math.abs(ux) * lm) * dm;
    }
    return full > 0 ? clamp(now / full, 0.25, 1) : 1;
  }
  function lowT(v, dt, F, rho) { // aquecimento
    const w = v.w, B = w.bodies[v.body];
    if (rho > 0 && !v.landed) {
      const [rvx, rvy] = relVel(w, B, v.x, v.y, v.vx, v.vy), sp = Math.hypot(rvx, rvy);
      const q0 = w.S.heatK * w.S.heatMul * rho * sp * sp * sp * dt;
      v.T += q0 * (1 - v.shield) * flowExposure(v, rvx, rvy);
      let ab = false; for (const p of v.parts) if (p.def.ablative && (p.abl == null || p.abl > 0)) { p.abl = Math.max(0, (p.abl == null ? 1 : p.abl) - q0 / 6000); ab = true; }
      if (ab) computeProps(v);
    }
    if (v.T > 420 && v.parts.some(p => p.def.inflate && !p.fired)) { for (const p of v.parts) if (p.def.inflate) p.fired = true; computeProps(v); w.events.push({ t: w.t, kind: 'info', msg: 'Escudo inflável aberto', vid: v.id }); }
    if (v.scoopRate > 0 && B.gas && !v.landed) { const [qx, qy] = relVel(w, B, v.x, v.y, v.vx, v.vy), qs = Math.hypot(qx, qy); v.scooping = rho > 0.05 && qs > 250;
      if (v.scooping) { let add = v.scoopRate * rho * qs * dt; for (const p of v.parts) { if (p.def.type !== 'tank' || p.def.mono || add <= 0) continue; const room = (p.def.fuel || 0) * w.S.fuelMul - p.fuel, put = Math.min(room, add); if (put > 0) { p.fuel += put; add -= put; v.massDirty = true; } } } } else v.scooping = false;
    v.T -= w.S.cool * (v.T - 300) * dt; if (v.T < 300) v.T = 300;
    if (B.star && Math.hypot(v.x, v.y) - B.radius < B.radius * 0.35) { destroy(w, v, 'incinerada pela estrela ' + B.name); return; }
    if (v.T > v.heatTol) destroy(w, v, 'superaqueceu (' + Math.round(v.T) + ' K)');
  }
  function soi(w, v, dt) { // o estado da nave já é o do FIM do subpasso (w.t + dt): o referencial dos corpos tem de ser o do mesmo instante, senão a posição salta ~ v_corpo·dt na troca
    let B = w.bodies[v.body]; const tt = w.t + (dt || 0);
    for (;;) {
      let moved = false;
      for (const C of w.list) {
        if (C.parent !== B.id) continue;
        const s = bodyRel(w, C, tt), dx = v.x - s.x, dy = v.y - s.y;
        if (dx * dx + dy * dy < C.soi * C.soi) { v.x = dx; v.y = dy; v.vx -= s.vx; v.vy -= s.vy; v.body = C.id; B = C; moved = true; w.events.push({ t: w.t, kind: 'soi', msg: v.name + ' entrou na influência de ' + C.name, vid: v.id }); break; }
      }
      if (moved) continue;
      if (B.parent && v.x * v.x + v.y * v.y > B.soi * B.soi) {
        const s = bodyRel(w, B, tt); v.x += s.x; v.y += s.y; v.vx += s.vx; v.vy += s.vy; v.body = B.parent; B = w.bodies[B.parent];
        w.events.push({ t: w.t, kind: 'soi', msg: v.name + ' saiu para a influência de ' + B.name, vid: v.id }); continue;
      }
      break;
    }
  }

  /** maior passo "em trilhos" (órbita kepleriana exata) que não pula nada: a descida até a faixa de passo fino (atmosfera/relevo), a entrada na
   *  influência de uma lua/planeta que a órbita pode alcançar e a saída da influência do corpo atual. Limita pela velocidade máxima da órbita (periastro). */
  function railStep(w, v) {
    const B = w.bodies[v.body], r = Math.hypot(v.x, v.y), el = elementsFrom(B, v.x, v.y, v.vx, v.vy);
    const vmax = Math.max(1, Math.hypot(v.vx, v.vy), Math.sqrt(Math.max(0, B.mu * (2 / Math.max(el.pe, B.radius) - (isFinite(el.a) ? 1 / el.a : 0)))));
    let h = 1e12;
    const thr = B.radius + Math.max((B.atmo.height || 0) + 3000, 4000, maxTerrain(B));
    if (el.pe < thr + 1) h = Math.min(h, Math.max(1, 0.3 * (r - thr) / vmax));
    if (B.parent && B.soi && (!el.bound || el.ap > B.soi * 0.95)) h = Math.min(h, Math.max(10, 0.2 * Math.abs(B.soi - r) / vmax));
    for (const C of w.list) {
      if (C.parent !== B.id || !C.soi || !C.orbit) continue;
      const ca = C.orbit.a; if (el.ap < ca - C.soi || el.pe > ca + C.soi) continue; // a órbita nunca chega perto deste corpo
      const s = bodyRel(w, C, w.t), d = Math.hypot(v.x - s.x, v.y - s.y), vc = Math.sqrt(B.mu / ca);
      h = Math.min(h, Math.max(0.25 * C.soi, 0.5 * (d - C.soi)) / (vmax + vc));
    }
    return Math.max(1, h);
  }
  /** passo em trilhos: a órbita kepleriana exata em vez do RK4 (só no vácuo e sem força nenhuma além da gravidade); falso se a órbita é degenerada */
  function railMove(B, v, dt) {
    const el = elementsFrom(B, v.x, v.y, v.vx, v.vy);
    if (!isFinite(el.a) || Math.abs(el.e - 1) < 1e-6 || Math.abs(el.hz) < 1e-6 * el.r * Math.max(el.speed, 1e-9)) return false;
    let nu0 = (el.ccw ? 1 : -1) * (Math.atan2(v.y, v.x) - el.argPe); nu0 = Math.atan2(Math.sin(nu0), Math.cos(nu0));
    const st = stateAfter(el, nu0, dt); if (!isFinite(st.x) || !isFinite(st.vx)) return false;
    v.x = st.x; v.y = st.y; v.vx = st.vx; v.vy = st.vy; return true;
  }
  const RAIL_DT = 400; // tempo acelerado acima de ~×24 000: cada nave no espaço anda em trilhos, com passos do próprio tamanho (antes eram até 500 subpassos × cada nave por quadro e o jogo travava em ×100 000)
  function stepWorld(w, dtTotal, ctl) {
    if (dtTotal <= 0) return;
    const live = w.vessels.filter(v => !v.dead);
    if (dtTotal > RAIL_DT && w.active && !w.active.dead && !fine(w, w.active)) return stepRails(w, live, dtTotal, ctl);
    // Warp alto (passo > 1 s): se a nave ATIVA está em passo grosso (órbita/espaço), um estágio solto na atmosfera não obriga o mundo todo a subpassos de 0,02 s
    // (até 500 por quadro × cada nave → o jogo travava em ×1000). Com o tempo normal (passo ≤ 1 s) nada muda.
    const warped = dtTotal > 1 && w.active && !w.active.dead && !fine(w, w.active);
    let maxStep = 2; for (const v of live) maxStep = Math.min(maxStep, v === w.active || (!warped && fine(w, v)) ? maxStepFor(w, v) : 2);
    let n = Math.max(1, Math.ceil(dtTotal / maxStep)); if (n > 500) n = 500;
    const dt = dtTotal / n, fineSub = dt <= 0.05;
    // nave pousada parada (sem motor, sem carga/coleta) não precisa de física: só acompanha o chão. Ela é reposicionada a cada subpasso apenas se alguma
    // nave ativa estiver a menos de 3 km (para colisões no meio do passo); longe disso basta o reposicionamento do fim do passo (mesmo resultado, bem mais barato com muitas naves)
    const idle = new Set(), near = new Set(), awake = [];
    for (const v of live) { if (v.landed && v !== w.active && !v.parts.some(p => p.active) && !(v.chargeRate > 0) && !(v.depotRate > 0) && !(v.drillRate > 0) && !(v.isruRate > 0)) idle.add(v); else awake.push(v); }
    for (const v of idle) for (const o of awake) if (o.body === v.body && Math.abs(o.x - v.x) < 3000 && Math.abs(o.y - v.y) < 3000) { near.add(v); break; }
    for (let i = 0; i < n; i++) {
      for (const v of live) if (!v.dead) { if (idle.has(v)) { if (near.has(v)) placeLanded(w, v, w.bodies[v.body]); idleCharge(w, v, dt); continue; } stepVessel(w, v, dt, v === w.active ? ctl : null); }
      w.t += dt;
      // contato entre naves, jato sobre estágios soltos e paraquedas automático: a cada SUBPASSO fino (antes era uma vez por quadro — o resultado de um esbarrão
      // mudava com a taxa de quadros, 30 × 60 fps, e com o tempo acelerado naves rápidas podiam atravessar umas às outras entre dois quadros). Em passo grosso (espaço), uma vez no fim.
      if (fineSub) { for (const v of live) autoChutes(w, v); plumePush(w, live, dt); collideVessels(w, live); domeHit(w, live); }
    }
    for (const v of live) if (v.landed && !v.dead) placeLanded(w, v, w.bodies[v.body]); // o chão gira: a nave pousada acompanha o tempo final do passo (senão ficava atrasada ~1 subpasso, ~3,5 m, em relação à plataforma)
    if (!fineSub) { for (const v of live) autoChutes(w, v); plumePush(w, live, dtTotal); collideVessels(w, live); domeHit(w, live); }
    for (const s of w.scripts) if (!s.err && w.active) {
      try { s.fn(w.active, dtTotal, scriptApi(w)); } catch (e) { s.err = true; w.events.push({ t: w.t, kind: 'warn', msg: 'Script "' + s.mod + '" falhou e foi desligado: ' + e.message }); }
    }
    // limpeza
    const dead = w.vessels.filter(v => v.dead && v !== w.active);
    if (dead.length) w.vessels = w.vessels.filter(v => !dead.includes(v));
    while (w.vessels.length > w.S.maxVessels) { const k = w.vessels.findIndex(v => v !== w.active && v.debris); if (k < 0) break; w.vessels.splice(k, 1); } // acima do limite só some destroço (o mais antigo); satélites, estações e rovers do jogador nunca são apagados
  }
  /** tempo muito acelerado com a nave ativa no espaço: cada nave tem os próprios subpassos (em trilhos no vácuo, 2 s se precisa de passo fino) */
  function stepRails(w, live, dtTotal, ctl) {
    const t0 = w.t;
    for (const v of live) {
      if (v.dead) continue;
      if (v.landed && v !== w.active && !v.parts.some(p => p.active) && !(v.chargeRate > 0) && !(v.depotRate > 0) && !(v.drillRate > 0) && !(v.isruRate > 0)) { w.t = t0; idleCharge(w, v, dtTotal); continue; }
      let rem = dtTotal, k = 0; w.t = t0;
      // até 400 subpassos por nave; se não bastam (nave que desceu à faixa de passo fino no meio do salto), o resto do tempo dela fica para trás — nunca um passo gigante dentro do ar
      while (rem > 1e-9 && !v.dead && k < 400) {
        const fn = v.landed || fine(w, v); if (fn && v === w.active && k > 0) break; // a nave ativa chegou à faixa fina (atmosfera/relevo/outra nave): o salto acaba aqui e a interface reduz o tempo
        let h = fn ? Math.max(2, dtTotal / 400) : railStep(w, v); if (h > rem) h = rem;
        v._rail = true; try { stepVessel(w, v, h, v === w.active ? ctl : null); } finally { v._rail = false; }
        w.t += h; rem -= h; k++;
      }
    }
    w.t = t0 + dtTotal;
    for (const v of live) if (v.landed && !v.dead) placeLanded(w, v, w.bodies[v.body]);
    for (const v of live) autoChutes(w, v); plumePush(w, live, dtTotal); collideVessels(w, live);
    for (const s of w.scripts) if (!s.err && w.active) {
      try { s.fn(w.active, dtTotal, scriptApi(w)); } catch (e) { s.err = true; w.events.push({ t: w.t, kind: 'warn', msg: 'Script "' + s.mod + '" falhou e foi desligado: ' + e.message }); }
    }
    const dead = w.vessels.filter(v => v.dead && v !== w.active);
    if (dead.length) w.vessels = w.vessels.filter(v => !dead.includes(v));
    while (w.vessels.length > w.S.maxVessels) { const k = w.vessels.findIndex(v => v !== w.active && v.debris); if (k < 0) break; w.vessels.splice(k, 1); }
  }
  /** pontos (centros de peça + raio) no referencial do corpo */
  function hitCircles(v) { const ca = Math.cos(v.ang), sa = Math.sin(v.ang); return v.parts.map(p => { const [ox, oy] = rot(p.lx, p.ly, v.ang); return [v.x + ox, v.y + oy, 0.42 * Math.min(p.def.w, p.def.h) + 0.15]; }); }
  /** naves que se chocam em alta velocidade explodem juntas */
  /** o jato do motor empurra para trás os estágios soltos que ficam atrás do bocal (cone ~20°, alcance ~60 m) */
  function plumePush(w, live, dt) {
    for (const v of live) {
      if (v.dead || !(v.thrustN > 0) || !v.b) continue;
      const [nx, ny] = rot(0, v.b.y0, v.ang), px = v.x + nx, py = v.y + ny, dx = Math.sin(v.ang), dy = -Math.cos(v.ang); // sentido do jato
      for (const o of live) {
        if (o === v || o.dead || o.landed || o.body !== v.body || !o.parts.length) continue;
        const rx = o.x - px, ry = o.y - py, t = rx * dx + ry * dy; if (t <= 0 || t > 60) continue;
        const l = Math.abs(rx * dy - ry * dx); if (l > 0.36 * t + 3) continue;
        const a = (v.thrustN * 0.06 / Math.max(1, o.m)) * Math.exp(-t / 12) * (1 - l / (0.36 * t + 3) * 0.6);
        o.vx += dx * a * dt; o.vy += dy * a * dt;
      }
    }
  }
  /** círculos de contato mais densos (peças compridas viram várias bolas ao longo do eixo) — só para colisão entre naves */
  /** círculos de contato de uma peça traçada da arte: ao longo do eixo comprido, cada círculo fica no meio da seção do contorno e com o raio dela
   *  (antes a caixa inteira da célula: o mastro da antena ou o vão da broca batiam em outra nave onde não há nada desenhado) */
  function shapedCircles(p) {
    if (p._cc && p._cc.pts === p.pts) return p._cc.list;
    const w0 = p.w || p.def.w, h0 = p.h || p.def.h, vert = h0 >= w0, L = Math.max(w0, h0), r0 = Math.max(0.3, 0.5 * Math.min(w0, h0)), n = Math.min(10, Math.max(2, Math.ceil(L / 0.6))), P = p.pts, out = [];
    const a0 = (vert ? p.ly : p.lx) - L / 2;
    for (let k = 0; k < n; k++) {
      const s = a0 + L * (k + 0.5) / n; let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], sa = vert ? A[1] : A[0], sb = vert ? B[1] : B[0], ta = vert ? A[0] : A[1], tb = vert ? B[0] : B[1];
        if ((sa - s) * (sb - s) > 0 || sa === sb && sa !== s) continue; const t = sa === sb ? null : ta + (tb - ta) * (s - sa) / (sb - sa); for (const x of t == null ? [ta, tb] : [t]) { lo = Math.min(lo, x); hi = Math.max(hi, x); } }
      if (!(hi > lo)) continue; const rb = Math.max(0.12, Math.min(r0, L / n)), r = Math.max(0.12, Math.min(rb, (hi - lo) / 2)), m = Math.min(4, Math.max(1, Math.ceil((hi - lo) / (2 * rb) - 0.05))); // seção mais comprida que o círculo: vários lado a lado
      for (let j = 0; j < m; j++) { const c = m === 1 ? (lo + hi) / 2 : lo + r + (hi - lo - 2 * r) * j / (m - 1); out.push(vert ? [c - p.lx, s - p.ly, r] : [s - p.lx, c - p.ly, r]); }
    }
    Object.defineProperty(p, '_cc', { value: { pts: p.pts, list: out }, writable: true, enumerable: false, configurable: true }); return out; // cache fora do save
  }
  function contactCircles(v) {
    const out = []; for (const p of v.parts) {
      if (p.pts && ART_HULLS[p.def.id]) { for (const q of shapedCircles(p)) { const [ox, oy] = rot(p.lx + q[0], p.ly + q[1], v.ang); out.push([v.x + ox, v.y + oy, q[2]]); } continue; }
      const w0 = p.w || p.def.w, h0 = p.h || p.def.h, r = Math.max(0.3, 0.5 * Math.min(w0, h0)), n = Math.max(1, Math.round(Math.max(w0, h0) / Math.max(0.6, Math.min(w0, h0)))), vert = h0 >= w0;
      for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * (Math.max(w0, h0) - 2 * r) / Math.max(1, n - 1), [ox, oy] = rot(p.lx + (vert ? 0 : o), p.ly + (vert ? o : 0), v.ang); out.push([v.x + ox, v.y + oy, r]); }
    } return out;
  }
  const wrapA = x => Math.atan2(Math.sin(x), Math.cos(x));
  /** cúpula de vidro sobre a colônia: meia-elipse de semilargura w e altura h (m), com eclusas nas duas bordas. Indestrutível:
   *  quem cai ou voa contra ela explode; quem está pousado (rover dirigindo até a parede, nave antiga de um save de antes da cúpula) fica parado do lado de fora. */
  const DOME = { w: 36, h: 20, door: 4 };
  const domeOf = B => (B && B.colony && B.colony.surf != null) ? (B.colony.dome || DOME) : null;
  /** posição (x, y) no referencial da colônia: [u = metros pela superfície a partir do centro (+ = ângulo maior), h = altura sobre o chão do centro] */
  function domeLocal(w, B, x, y) { const ac = B.colony.surf + (B.omega || 0) * w.t, R0 = groundR(w, B, ac); return [wrapA(Math.atan2(y, x) - ac) * R0, Math.hypot(x, y) - R0]; }
  function domeHit(w, live) {
    for (const v of live) {
      if (v.dead) continue; const B = w.bodies[v.body], D = domeOf(B); if (!D) continue;
      const [u0, h0] = domeLocal(w, B, v.x, v.y); if (Math.abs(u0) > D.w + 150 || h0 > D.h + 150) continue;
      let hit = null, ext = 0, fmin = 1;
      for (const q of contactCircles(v)) { const [u, h] = domeLocal(w, B, q[0], q[1]), a = D.w + q[2], b = D.h + q[2], hh = Math.max(h, 0), f = (u / a) * (u / a) + (hh / b) * (hh / b); if (f < fmin) { fmin = f; hit = [u, hh, a, b, q[0], q[1]]; } ext = Math.max(ext, Math.abs(u - u0) + q[2]); }
      v.atDome = 0;
      if (v.landed) { if (Math.abs(u0) - ext >= D.w) continue; /* pousada: mede pelo centro e pela largura (no meio do passo a pose das peças ainda não acompanhou o chão) */ const s = u0 >= 0 ? 1 : -1, R0 = groundR(w, B, B.colony.surf + (B.omega || 0) * w.t); v.surf += s * (D.w + ext + 0.05 - Math.abs(u0)) / R0; /* relativo: o centro (x, y) e o ponto de apoio (surf) não coincidem */ v.drvV = 0; v.atDome = s; placeLanded(w, v, B); continue; }
      if (!hit) continue;
      if (v.debris) { // destroço quica no vidro: sai pela normal da elipse, perde metade da velocidade normal e um pouco da tangencial
        const [u, hh, a, b, qx, qy] = hit, th = Math.atan2(qy, qx), eu = [-Math.sin(th), Math.cos(th)], eh = [Math.cos(th), Math.sin(th)];
        let nu = u / (a * a), nh = hh / (b * b); const nl = Math.hypot(nu, nh) || 1; nu /= nl; nh /= nl; if (hh <= 0 && Math.abs(u) < 1e-6) { nu = 0; nh = 1; }
        const N = [nu * eu[0] + nh * eh[0], nu * eu[1] + nh * eh[1]], om = B.omega || 0, rvx = v.vx + om * v.y, rvy = v.vy - om * v.x, vn = rvx * N[0] + rvy * N[1];
        const pen = (1 - Math.sqrt(fmin)) * Math.min(a, b) + 0.02; v.x += N[0] * pen; v.y += N[1] * pen;
        if (vn < 0) { const tx = rvx - vn * N[0], ty = rvy - vn * N[1]; v.vx = tx * 0.8 - 0.4 * vn * N[0] - om * v.y; v.vy = ty * 0.8 - 0.4 * vn * N[1] + om * v.x; }
        continue; }
      const om = B.omega || 0; breakup(w, v, 'Bateu na cúpula da colônia.', { sp: Math.hypot(v.vx + om * v.y, v.vy - om * v.x) });
    }
  }
  function collideVessels(w, live) {
    const L = live.filter(v => !v.dead && v.parts.length); if (L.length < 2) return;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j]; if (a.body !== b.body || a.dead || b.dead) continue;
      const ra = (a.b ? Math.max(a.b.y1 - a.b.y0, a.b.x1 - a.b.x0) : 20) / 2 + 2, rb = (b.b ? Math.max(b.b.y1 - b.b.y0, b.b.x1 - b.b.x0) : 20) / 2 + 2;
      if (Math.hypot(a.x - b.x, a.y - b.y) > ra + rb) continue;
      const A = contactCircles(a), Bc = contactCircles(b); let pen = 0, nx = 0, ny = 0, cx = 0, cy = 0;
      for (const p of A) for (const q of Bc) { const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy), pn = p[2] + q[2] - d; if (pn > pen) { pen = pn; nx = d > 1e-6 ? dx / d : 0; ny = d > 1e-6 ? dy / d : 1; cx = p[0] + nx * (p[2] - pn / 2); cy = p[1] + ny * (p[2] - pn / 2); } }
      if (pen <= 0) continue;
      if ((a.ign && a.ign[b.id] > w.t) || (b.ign && b.ign[a.id] > w.t)) continue; // acabaram de se separar
      if (a.landed && b.landed) continue;
      if (a.debris && b.debris) continue;
      const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny, rv = Math.hypot(a.vx - b.vx, a.vy - b.vy), appr = Math.max(0, -vn);
      { // choque forte: cada nave sente uma mudança de velocidade proporcional à massa da OUTRA. Massas parecidas (ou contra nave pousada): igual a antes, as duas quebram.
        // Um anel de desacoplador de 60 kg atingido por um foguete de 4 t quebra só o anel; antes o foguete inteiro se desintegrava.
        const cs = w.S.crashSpeed || 6, mA = a.landed ? Infinity : Math.max(1, a.m), mB = b.landed ? Infinity : Math.max(1, b.m);
        const kA = Math.min(1, isFinite(mB) ? 2 * mB / ((isFinite(mA) ? mA : 0) + mB) : 1), kB = Math.min(1, isFinite(mA) ? 2 * mA / (mA + (isFinite(mB) ? mB : 0)) : 1);
        const hitA = appr * kA > cs * 0.9 || rv * kA > cs * 2.5, hitB = appr * kB > cs * 0.9 || rv * kB > cs * 2.5;
        if (hitA || hitB) {
          if (hitA !== hitB) { const s = hitA ? b : a, o = hitA ? a : b; if (!s.landed && isFinite(o.m)) { const f = o.m / (s.m + o.m); s.vx += (o.vx - s.vx) * f; s.vy += (o.vy - s.vy) * f; } } // a que aguenta absorve o momento da que quebrou
          const sa = a.debris && !b.debris, sb = b.debris && !a.debris;
          if (hitA) { if (!sa) breakup(w, a, 'colidiu com ' + b.name + ' a ' + rv.toFixed(0) + ' m/s', { sp: rv * kA }); else destroy(w, a, ''); }
          if (hitB) { if (!sb) breakup(w, b, 'colidiu com ' + a.name + ' a ' + rv.toFixed(0) + ' m/s', { sp: rv * kB }); else destroy(w, b, ''); }
          continue;
        }
      }
      // acoplamento e garra precisam encostar devagar: sem repulsão
      if (a.parts.some(p => p.def.port || p.def.type === 'claw') && b.parts.some(p => p.def.port || p.def.type === 'claw')) continue;
      // contato brando: empurra para fora e anula a velocidade de aproximação (nave pousada é imóvel)
      const ia = a.landed ? 0 : 1 / Math.max(1, a.m), ib = b.landed ? 0 : 1 / Math.max(1, b.m), is = ia + ib; if (!is) continue;
      const corr = pen / is * 1.02; a.x -= nx * corr * ia; a.y -= ny * corr * ia; b.x += nx * corr * ib; b.y += ny * corr * ib;
      { const tx = -ny, ty = nx, vt = (b.vx - a.vx) * tx + (b.vy - a.vy) * ty, f = Math.abs(vt) < 3 ? 0.85 : 0.3, dvt = vt * f / is; a.vx += tx * dvt * ia; a.vy += ty * dvt * ia; b.vx -= tx * dvt * ib; b.vy -= ty * dvt * ib; } // atrito: peça apoiada em outra não escorrega à toa
      { // impulso no ponto de contato: o choque também gira as naves (antes só empurrava o centro de massa e as peças "grudavam" no mesmo ponto)
        const rax = cx - a.x, ray = cy - a.y, rbx = cx - b.x, rby = cy - b.y, ja = a.landed ? 0 : 1 / Math.max(1, a.I || 1), jb = b.landed ? 0 : 1 / Math.max(1, b.I || 1);
        const wa = a.landed ? 0 : (a.angVel || 0), wb = b.landed ? 0 : (b.angVel || 0);
        const vnr = (b.vx - wb * rby - (a.vx - wa * ray)) * nx + (b.vy + wb * rbx - (a.vy + wa * rax)) * ny;
        if (vnr < 0) {
          const ca = rax * ny - ray * nx, cb = rbx * ny - rby * nx, e = 0.25, jj = -(1 + e) * vnr / (is + ca * ca * ja + cb * cb * jb);
          a.vx -= nx * jj * ia; a.vy -= ny * jj * ia; b.vx += nx * jj * ib; b.vy += ny * jj * ib;
          if (!a.landed) a.angVel = clamp(wa - ca * jj * ja, -2.5, 2.5); if (!b.landed) b.angVel = clamp(wb + cb * jj * jb, -2.5, 2.5);
        }
      }
      // apoio: nave livre pousando devagar em cima de outra pousada passa a "pousada sobre ela" (pode dirigir, acompanha a base)
      for (const [base, top, sg] of [[a, b, 1], [b, a, -1]]) {
        if (!base.landed || top.landed || rv > 2.5 || pen > 0.12) continue; const rt = Math.hypot(top.x, top.y) || 1, up = (top.x * nx * sg + top.y * ny * sg) / rt;
        if (up > 0.6 && rt > Math.hypot(base.x, base.y)) { const B2 = w.bodies[top.body]; top.landed = true; top.rideOn = base.id; top.rideH = rt - Math.hypot(base.x, base.y); top.rideDA = wrapA(top.ang - base.ang); top.surf = Math.atan2(top.y, top.x) - B2.omega * w.t; top.tilt = wrapA(top.ang - (Math.atan2(top.y, top.x) - Math.PI / 2)); top.vx = base.vx; top.vy = base.vy; top.throttle = 0; }
      }
    }
  }
  function scriptApi(w) {
    return { world: w, settings: w.S, log: m => w.events.push({ t: w.t, kind: 'script', msg: String(m) }), stage: () => stage(w, w.active),
      setThrottle: x => { w.active.throttle = clamp(+x || 0, 0, 1); }, altitude: v => Math.hypot(v.x, v.y) - w.bodies[v.body].radius };
  }
  // Ao pousar, o paraquedas aberto fecha (recolhe) e fica pronto para abrir de novo numa próxima queda.
  function stowChutes(w, v) {
    let n = 0;
    for (const p of v.parts) if (isChute(p.def) && p.deployed) { p.deployed = false; p.fired = false; p.infl = 0; p.depT = null; n++; }
    if (n) { computeProps(v); w.events.push({ t: w.t, kind: 'info', msg: 'Paraquedas fechado', vid: v.id }); }
  }
  /** peças que abrem paraquedas: o paraquedas e a cápsula com paraquedas na ponta */
  function isChute(d) { return !!d && (d.type === 'chute' || !!d.chuteTip); }
  function autoChutes(w, v) {
    if (v.dead || v.landed) return;
    const B = w.bodies[v.body], alt = groundAlt(w, v), auto = w.S.autoChutes !== false;
    const rvx = v.vx + B.omega * v.y, rvy = v.vy - B.omega * v.x, vr = (rvx * v.x + rvy * v.y) / Math.hypot(v.x, v.y); // velocidade radial relativa ao ar
    for (const p of v.parts) {
      if (!isChute(p.def) || p.deployed) continue;
      const armed = p.fired || auto; // com 'autoChutes' ligado (padrão), todo paraquedas abre sozinho ao cair, esteja num estágio ou não
      if (armed && vr < -3 && alt < (p.def.deployAlt || 5000) && densityAt(B, alt) > 0) { p.deployed = true; p.depT = w.t; w.events.push({ t: w.t, kind: 'info', msg: 'Paraquedas aberto', vid: v.id, snd: 'chute' }); }
    }
  }

  // ───────────── estágios ─────────────
  /** Δv, TWR e tempo de queima por estágio (simula o estagiamento numa cópia do mundo) */
  function stageAnalysis(w0, design) {
    const w = makeWorld(w0.cfg), g0 = 9.80665, rows = []; let v;
    try { v = launch(w, design); } catch (e) { return rows; }
    const fm = (w.S.fuelMul == null ? 1 : w.S.fuelMul);
    let guard = 0;
    while (v.stageIdx < 99 && guard++ < 30) {
      const idx = v.stageIdx; stage(w, v);
      const act = v.parts.filter(p => p.active && (p.def.type === 'engine' || p.def.type === 'srb') && !p.spent);
      if (!act.length) continue;
      const tanks = new Set();
      for (const e of act) { if (e.def.type === 'srb') tanks.add(e); else feedTanks(v, e).forEach(t => tanks.add(t)); }
      const fuel = [...tanks].reduce((a, t) => a + (t.fuel || 0), 0), m0 = v.m;
      const F = act.reduce((a, e) => a + (e.def.thrust || 0), 0);
      const mdotV = act.reduce((a, e) => a + (e.def.thrust || 0) / ((e.def.ispVac || e.def.ispSL || 250) * g0), 0);
      const mdotS = act.reduce((a, e) => a + (e.def.thrust || 0) / ((e.def.ispSL || e.def.ispVac || 250) * g0), 0);
      if (!F || !mdotV || fuel <= 0) continue;
      const ispV = F / mdotV / g0, m1 = Math.max(1, m0 - fuel);
      rows.push({ stage: idx, m0, m1, fuel, F, ispVac: ispV, ispSL: F / mdotS / g0, dv: ispV * g0 * Math.log(m0 / m1), dvSL: (F / mdotS) * Math.log(m0 / m1), twrSL: F / (m0 * 9.81), twrVac: F / (m0 * 9.81), burn: fuel / mdotV });
      for (const t of tanks) t.fuel = 0;
      for (const e of act) { e.active = false; e.spent = true; }
      computeProps(v);
    }
    return rows;
  }
  /** estado dinâmico do mundo em JSON (para salvar/retomar o voo) */
  function serialize(w) {
    const rep = function (k, val) { return ((k === 'w' && this && this.parts) || k === 'pts' || k === 'b' || k === 'feed') ? undefined : (k === 'def' && val && val.id) ? { __def: val.id } : val; };
    return JSON.stringify({ t: w.t, nextId: w.nextId, activeId: w.active ? w.active.id : null, vessels: w.vessels }, rep);
  }
  function restore(cfg, json) {
    const d = JSON.parse(json);
    if (!d || typeof d !== 'object' || !Array.isArray(d.vessels) || !d.vessels.every(o => o && typeof o === 'object' && Array.isArray(o.parts) && o.parts.every(p => p && typeof p === 'object'))) throw new Error('Save inválido');
    const w = makeWorld(cfg); w.t = d.t; w.nextId = d.nextId; w.vessels = [];
    for (const o of d.vessels) {
      const v = Object.assign({}, o); v.w = w;
      v.parts = o.parts.map(p => { const q = Object.assign({}, p); q.def = w.parts[p.def && p.def.__def]; if (!q.def) throw new Error('peça desconhecida'); return q; });
      computeProps(v); for (const k of ['x', 'y', 'vx', 'vy', 'ang', 'angVel']) if (!isFinite(v[k])) v[k] = 0;
      w.vessels.push(v); if (v.id === d.activeId) w.active = v;
    }
    if (!w.active) w.active = w.vessels.find(v => !v.dead) || w.vessels[0] || null;
    return w;
  }
  /** Δv de cada estágio que resta, a partir do estado atual da nave (cópia; o voo não muda) */
  function stageDvLeft(w, v) {
    const rep = function (k, val) { return ((k === 'w' && this && this.parts) || k === 'pts' || k === 'b' || k === 'feed') ? undefined : (k === 'def' && val && val.id) ? { __def: val.id } : val; };
    let w2; try { w2 = restore(w.cfg, JSON.stringify({ t: w.t, nextId: w.nextId, activeId: v.id, vessels: [v] }, rep)); } catch (e) { return []; }
    const c = w2.active, rows = []; if (!c) return rows; let first = true, guard = 0;
    while (guard++ < 30) { const dv = currentDv(w2, c); if (dv != null && dv > 0.5) rows.push({ stage: first ? 'agora' : c.stageIdx, dv }); first = false; if (c.stageIdx >= 99) break;
      for (const p of c.parts) if (p.active && (p.def.type === 'engine' || p.def.type === 'srb')) { if (p.def.type === 'srb') p.fuel = 0; else feedTanks(c, p).forEach(t => { t.fuel = 0; }); p.active = false; p.spent = true; }
      const n0 = c.parts.length; stage(w2, c); computeProps(c); if (c.parts.length === n0 && !c.parts.some(p => p.active)) { if (c.stageIdx >= 99) break; } }
    return rows; }
  /** Δv restante do estágio atual (motores ativos e seus tanques), em m/s; null se não há motor ativo */
  function currentDv(w, v) {
    const g0 = 9.80665, act = v.parts.filter(p => p.active && (p.def.type === 'engine' || p.def.type === 'srb'));
    if (!act.length) return null;
    const tanks = new Set(); for (const e of act) { if (e.def.type === 'srb') tanks.add(e); else feedTanks(v, e).forEach(t => tanks.add(t)); }
    const fuel = [...tanks].reduce((a, t) => a + (t.fuel || 0), 0); if (fuel <= 0) return 0;
    const F = act.reduce((a, e) => a + (e.def.thrust || 0), 0), md = act.reduce((a, e) => a + (e.def.thrust || 0) / ((e.def.ispVac || e.def.ispSL || 250) * g0), 0);
    if (!F || !md) return null; return (F / md) * (v.sk && v.sk[12] ? 1 / 0.9 : 1) * Math.log(v.m / Math.max(1, v.m - fuel));
  }
  /** atribui estágios automaticamente: motores/boosters do solo = 1, depois cada desacoplador abre um novo estágio
   *  (desacoplador n, e em seguida os motores acima dele), radiais logo após o 1, paraquedas por último */
  function autoStage(w, design) {
    if (designError(design)) return design;
    const ps = design.parts.filter(p => w.parts[p.pid]), def = p => w.parts[p.pid];
    const axial = ps.filter(p => def(p).type === 'decoupler' && !def(p).radial).sort((a, b) => a.y - b.y);
    const engines = ps.filter(p => def(p).type === 'engine' || def(p).type === 'srb');
    const out = new Map(); let st = 1;
    const band = p => axial.filter(d => d.y < p.y).length;               // quantos desacopladores axiais estão abaixo
    const maxBand = axial.length;
    // índice de estágio de cada banda: banda 0 → 1; banda k → 2k+1 ; desacoplador k (1..) → 2k
    for (const e of engines) out.set(e, def(e).type === 'srb' ? 1 : 2 * band(e) + 1);
    axial.forEach((d, i) => out.set(d, 2 * (i + 1)));
    const radialSt = 2;
    for (const p of ps) if (def(p).type === 'decoupler' && def(p).radial) out.set(p, radialSt);
    const top = 2 * maxBand + 2; for (const p of ps) if (def(p).type === 'chute') out.set(p, Math.max(top, radialSt + 1));
    for (const p of design.parts) p.stage = out.has(p) ? out.get(p) : (def(p) && def(p).type === 'engine' ? 1 : 99);
    return design;
  }
  function stage(w, v) {
    if (!v || v.dead || v.stageIdx == null || v.stageIdx >= 99) return false;
    const idx = v.stageIdx; let did = false, split = false, shed = false;
    for (const p of v.parts) {
      if (p.stage !== idx || p.fired) continue;
      const t = p.def.type;
      if (t === 'engine' || t === 'srb') { p.active = true; p.fired = true; did = true; if (t === 'engine' && (v.throttle == null || (v.landed && v.throttle === 0))) v.throttle = 1; }
      else if (t === 'decoupler') { p.fired = true; split = true; did = true; }
      else if (t === 'fairing') { p.fired = true; did = true; shed = true; }
      else if (t === 'chute') { p.fired = true; did = true; w.events.push({ t: w.t, kind: 'info', msg: 'Paraquedas armado: abre abaixo de ' + ((p.def.deployAlt || 5000) / 1000).toFixed(1) + ' km ao cair', vid: v.id }); }
      else { p.fired = true; did = true; }
    }
    if (shed) jettisonFairing(w, v);
    if (split) separate(w, v);
    computeProps(v);
    w.events.push({ t: w.t, kind: 'stage', msg: 'Estágio ' + idx + ' ativado', vid: v.id });
    return did;
  }
  /** solta as placas do Escudo Casca-Rocha: levam embora parte do calor acumulado */
  /** carenagens: cada base com uma ponta de mesma largura acima dela forma um casco que envolve o que está entre as duas */
  function fairingShells(parts, all) {
    const out = [];
    for (const b of parts) { if (b.def.type !== 'fairing' || (b.fired && !all)) continue;
      let tip = null; for (const t of parts) { if (!t.def.fairTip || t.gy < b.gy + b.h - 0.01 || Math.abs(t.gx - b.gx) > 0.01 || Math.abs(t.w - b.w) > 0.01) continue; if (!tip || t.gy < tip.gy) tip = t; }
      if (tip) out.push({ base: b, tip, x0: b.gx, x1: b.gx + b.w, y0: b.gy + b.h, y1: tip.gy, enc: parts.filter(q => q !== b && q !== tip && q.gy >= b.gy + b.h - 0.01 && q.gy + q.h <= tip.gy + 0.01 && q.gx >= b.gx - 0.01 && q.gx + q.w <= b.gx + b.w + 0.01) }); }
    return out;
  }
  /** solta a carenagem: as bases disparadas perdem a ponta (e o casco some) */
  function jettisonFairing(w, v, force) {
    if (force) for (const p of v.parts) if (p.def.type === 'fairing' && !p.fired) p.fired = true;
    const shl = fairingShells(v.parts, true).filter(s => s.base.fired), tips = new Set(shl.map(s => s.tip)); if (!tips.size) return false;
    const ref = v.parts.find(p => !tips.has(p) && p.lx != null), r0 = ref ? [ref.lx, ref.ly] : null;
    const rects = shl.map(s => { const ox = s.base.lx - (s.base.gx + s.base.w / 2), oy = s.base.ly - (s.base.gy + s.base.h / 2); return { x0: s.x0 + ox, x1: s.x1 + ox, y0: s.y0 + oy, y1: s.y1 + oy }; });
    v.parts = v.parts.filter(p => !tips.has(p)); if (!v.parts.length) { destroy(w, v, 'sem peças'); return true; }
    computeProps(v); recenter(v); if (r0 && ref.lx != null) { const dx = ref.lx - r0[0], dy = ref.ly - r0[1]; for (const r of rects) { r.x0 += dx; r.x1 += dx; r.y0 += dy; r.y1 += dy; } } v.fairFx = (v.fairFx || []).concat([{ t0: Date.now(), rects }]);
    w.events.push({ t: w.t, kind: 'info', msg: 'Carenagem solta', vid: v.id }); return true;
  }
  /** painéis solares: recolhe/abre (estende ou dobra); retorna o novo estado desejado */
  /** estado numa órbita kepleriana depois de dt segundos a partir da anomalia verdadeira nu0 (elíptica ou hiperbólica) */
  function stateAfter(el, nu0, dt) {
    const e = el.e, n = Math.sqrt(el.mu / Math.pow(Math.abs(el.a), 3)); let nu;
    if (e < 1) {
      const E0 = 2 * Math.atan2(Math.sqrt(1 - e) * Math.sin(nu0 / 2), Math.sqrt(1 + e) * Math.cos(nu0 / 2)), M = E0 - e * Math.sin(E0) + n * dt; let E = M;
      for (let i = 0; i < 30; i++) { const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); E -= d; if (Math.abs(d) < 1e-11) break; }
      nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
    } else {
      const H0 = 2 * Math.atanh(Math.max(-0.999999, Math.min(0.999999, Math.sqrt((e - 1) / (e + 1)) * Math.tan(nu0 / 2)))), M = e * Math.sinh(H0) - H0 + n * dt; let H = Math.asinh(M / e);
      for (let i = 0; i < 40; i++) { const d = (e * Math.sinh(H) - H - M) / (e * Math.cosh(H) - 1); H -= d; if (Math.abs(d) < 1e-11) break; }
      nu = 2 * Math.atan(Math.sqrt((e + 1) / (e - 1)) * Math.tanh(H / 2));
    }
    return stateAtNu(el, nu);
  }
  /** previsão de uma manobra: atravessa atmosfera / bate no chão e, se há alvo (lua do corpo atual), se haverá encontro (cônicas remendadas) */
  function predictNode(w, v, node, tgtId, eta) {
    const B = w.bodies[v.body], el = node.el0 || elements(w, v), e2 = applyNode(B, el, node), q = stateAtNu(el, node.nu), out = { atm: 0, peAlt: e2.peAlt, bound: e2.bound, enc: null, minAlt: null, tgt: tgtId || null };
    let nu2 = (e2.ccw ? 1 : -1) * (Math.atan2(q.y, q.x) - e2.argPe); nu2 = Math.atan2(Math.sin(nu2), Math.cos(nu2));
    const ahead = e2.bound || nu2 < 0, ah = B.atmo.height || 0;
    if (ahead && e2.peAlt < 0) out.atm = 2; else if (ahead && e2.peAlt < ah) out.atm = 1;
    const T = tgtId && w.bodies[tgtId];
    if (T && T.parent === B.id && eta != null && isFinite(e2.a) && e2.e > 1e-6) {
      const Pm = TAU / T.n, H = e2.bound ? Math.min(4 * e2.period, 8 * Pm) : 3 * Pm, N = 7000; let minD = Infinity, tMin = 0;
      for (let i = 0; i <= N; i++) {
        const dt = H * i / N, t = w.t + eta + dt, sh = stateAfter(e2, nu2, dt), mo = bodyRel(w, T, t), dx = sh.x - mo.x, dy = sh.y - mo.y, d = Math.hypot(dx, dy);
        if (sh.r < B.radius) break; if (d < minD) { minD = d; tMin = dt; }
        if (d < T.soi) { const re = elementsFrom(T, dx, dy, sh.vx - mo.vx, sh.vy - mo.vy), ta = T.atmo.height || 0;
          out.enc = { id: T.id, peAlt: re.peAlt, atm: re.peAlt < 0 ? 2 : re.peAlt < ta ? 1 : 0, dt: eta + dt, sx: sh.x, sy: sh.y, mx: mo.x, my: mo.y }; break; }
      }
      out.minAlt = minD - T.radius;
    }
    return out;
  }
  /** abre/recolhe as pernas (só pelo botão). Pousada, recolher é recusado (a nave está apoiada nelas); abrir no chão levanta a nave sobre elas. */
  function setLegs(w, v, on) {
    if (!v || !v.parts.some(p => p.def.legDrop)) return null; on = !!on; if (!!v.legsWant === on) return on;
    if (!on && v.landed) return true;
    v.legsWant = on; computeProps(v); recenter(v); if (v.landed) placeLanded(w, v, w.bodies[v.body]); return on;
  }
  function toggleSolar(w, v) { const sp = v.parts.filter(p => p.def.type === 'solar'); if (!sp.length) return null; const cur = v.solarWant != null ? v.solarWant : (v.solarTarget !== false); v.solarWant = !cur; return v.solarWant; }
  function jettison(w, v) {
    const gone = v.parts.filter(p => p.def.ablative); if (!gone.length) return false;
    v.parts = v.parts.filter(p => !p.def.ablative);
    if (!v.parts.length) { destroy(w, v, 'sem peças'); return true; }
    v.T = 300 + (v.T - 300) * 0.45; computeProps(v); recenter(v);
    w.events.push({ t: w.t, kind: 'info', msg: 'Placas de escudo soltas: levaram parte do calor', vid: v.id }); return true;
  }
  /** Garra de Pedra: prende a nave mais próxima (< alcance e < 1 m/s) sem precisar de porta */
  function clawCandidate(w, v) {
    const cl = v.parts.find(p => p.def.type === 'claw' && !p.held); if (!cl) return null;
    const o = nearestVessel(w, v, cl.def.clawRange || 30); if (!o) return null;
    if (Math.hypot(o.vx - v.vx, o.vy - v.vy) > (cl.def.clawSpeed || 1)) return { cl, o, tooFast: true };
    return { cl, o };
  }
  function capture(w, v) {
    const c = clawCandidate(w, v); if (!c) return { ok: false, msg: 'Nenhuma nave ao alcance da garra' };
    if (c.tooFast) return { ok: false, msg: 'Velocidade relativa alta demais (máx. ' + (c.cl.def.clawSpeed || 1) + ' m/s)' };
    const { cl, o } = c; let gx0 = 1e9, gy0 = 1e9, gx1 = -1e9;
    for (const p of o.parts) { gx0 = Math.min(gx0, p.gx); gy0 = Math.min(gy0, p.gy); gx1 = Math.max(gx1, p.gx + p.w); }
    const dgx = cl.gx + cl.w / 2 - (gx0 + gx1) / 2, dgy = cl.gy + cl.h - gy0;
    for (const p of o.parts) for (const q of v.parts) {
      const gx = p.gx + dgx, gy = p.gy + dgy;
      if (Math.min(gx + p.w, q.gx + q.w) - Math.max(gx, q.gx) > 0.01 && Math.min(gy + p.h, q.gy + q.h) - Math.max(gy, q.gy) > 0.01) return { ok: false, msg: 'Não há espaço acima da garra para a nave' };
    }
    const mA = v.m, mB = o.m;
    let cxA = 0, cyA = 0, mm = 0; for (const p of v.parts) { cxA += p.mass * p.cx; cyA += p.mass * p.cy; mm += p.mass; } cxA /= mm; cyA /= mm;
    for (const p of o.parts) { p.gx += dgx; p.gy += dgy; p.capt = true; p.stage = 99; p.active = false; }
    if (o.joaquim) v.joaquim = true;
    cl.held = true; cl.fired = false; v.parts = v.parts.concat(o.parts);
    const vx = (v.vx * mA + o.vx * mB) / (mA + mB), vy = (v.vy * mA + o.vy * mB) / (mA + mB), ch = v.charge + o.charge;
    computeProps(v);
    let cxN = 0, cyN = 0, mt = 0; for (const p of v.parts) { cxN += p.mass * p.cx; cyN += p.mass * p.cy; mt += p.mass; } cxN /= mt; cyN /= mt;
    const [ox, oy] = rot(cxN - cxA, cyN - cyA, v.ang);
    v.x += ox; v.y += oy; v.vx = vx; v.vy = vy; v.charge = Math.min(v.batCap, ch);
    w.vessels = w.vessels.filter(x => x !== o); if (w.active === o) w.active = v;
    w.events.push({ t: w.t, kind: 'dock', msg: 'Garra fechou sobre ' + o.name, vid: v.id });
    return { ok: true, vessel: v };
  }
  function releaseClaw(w, v) {
    const cl = v.parts.find(p => p.def.type === 'claw' && p.held); if (!cl) return false;
    cl.fired = true; separate(w, v); cl.fired = false; cl.held = false; computeProps(v);
    for (const k of w.vessels) if (k !== v) for (const p of k.parts) if (p.capt) { p.capt = false; p.stage = 99; }
    w.events.push({ t: w.t, kind: 'info', msg: 'Garra soltou a nave', vid: v.id }); return true;
  }
  function separate(w, v, opt) {
    const comps = components(v.parts);
    if (comps.length < 2) return;
    const mass = c => c.reduce((s, p) => s + (p.def.dryMass || 0) + p.fuel, 0);
    let mainI = comps.findIndex(c => c.some(p => (p.def.torque || 0) > 0));
    if (opt && opt.loose) { let bm = -1; comps.forEach((c, i) => { if (!c.some(p => p.def.type === 'pod')) return; const m = mass(c); if (m > bm) { bm = m; mainI = i; } }); } // projeto com grupos soltos: a nave ativa é o maior grupo com cápsula
    if (mainI < 0) { let bm = -1; comps.forEach((c, i) => { const m = mass(c); if (m > bm) { bm = m; mainI = i; } }); }
    const M = v.m, kids = [];
    const comOld = c => { let m = 0, x = 0, y = 0; for (const p of c) { const pm = (p.def.dryMass || 0) + p.fuel; m += pm; x += pm * p.lx; y += pm * p.ly; } return [x / m, y / m, m]; };
    const mainCom = comOld(comps[mainI]);
    const wasLanded = !!v.landed;
    const lowI = (() => { const mins = comps.map(c => Math.min(...c.map(p => p.ly - p.h / 2))); return mins.indexOf(Math.min(...mins)); })(); // pedaço mais baixo (antes de reposicionar as peças)
    const push = opt && opt.loose ? 0 : Math.max(...v.parts.filter(p => p.def.type === 'decoupler' && p.fired).map(p => p.def.push || 2), 1);
    comps.forEach((c, i) => {
      if (i === mainI) return;
      const [cx, cy, m] = comOld(c), [ox, oy] = rot(cx, cy, v.ang);
      const k = newVessel(w, c, 'Estágio solto'); if (v.legsWant) { k.legsWant = true; computeProps(k); } k.body = v.body; k.ang = v.ang; k.angVel = v.angVel; k.landed = v.landed; k.tilt = v.tilt; k.surf = v.surf;
      k.sas = 'off'; k.T = v.T; k.stageIdx = 99;
      let ddx = cx - mainCom[0], ddy = cy - mainCom[1]; const dn = Math.hypot(ddx, ddy); if (dn < 1e-6) { ddx = 0; ddy = -1; } else { ddx /= dn; ddy /= dn; }
      const [ux, uy] = rot(ddx, ddy, v.ang); let sep = push * (M - m) / M, ax = ux, ay = uy;
      if (opt && opt.sepV != null) { const mm = mass(comps[mainI]), sg = ddy >= 0 ? 1 : -1, [axx, axy] = rot(0, 1, v.ang); ax = axx * sg; ay = axy * sg; sep = opt.sepV * mm / (mm + m); k.sepRecoil = opt.sepV * m / (mm + m); } // porta: separação ao longo do eixo da nave, conservando momento
      k.x = v.x + ox; k.y = v.y + oy; k.vx = v.vx - v.angVel * oy + ax * sep; k.vy = v.vy + v.angVel * ox + ay * sep;
      if (c.length === 1 && c[0].def.type === 'decoupler') { const side = (c[0].gx + c[0].w / 2 < 0 ? -1 : 1) * 0.9 + 0.5, [lx, ly] = rot(side, 0, v.ang); k.vx += lx; k.vy += ly; k.angVel += 0.6; k.name = 'Anel do conector'; } // cai de lado, girando devagar
      // reposiciona relativo ao próprio CoM
      for (const p of c) { p.lx -= cx; p.ly -= cy; }
      computeProps(k); k.charge = Math.min(k.batCap, v.charge * (k.batCap / Math.max(1, v.batCap))); v.charge = Math.max(0, v.charge - k.charge); /* a energia do pedaço sai da nave principal (antes ficava duplicada se a bateria não estava cheia) */
      kids.push(k);
    });
    v.parts = comps[mainI];
    { const [mox, moy] = rot(mainCom[0], mainCom[1], v.ang); v.x += mox; v.y += moy; v.vx += -v.angVel * moy; v.vy += v.angVel * mox; for (const p of v.parts) { p.lx -= mainCom[0]; p.ly -= mainCom[1]; } }
    computeProps(v); recenter(v);
    const dirMain = -Math.sign(kids.length ? 1 : 0);
    for (const k of kids) { k.stageIdx = 99; w.vessels.push(k); }
    // impulso oposto na nave principal
    for (const k of kids) {
      if (k.sepRecoil != null) { const [axx, axy] = rot(0, 1, v.ang), sg = ((k.x - v.x) * axx + (k.y - v.y) * axy) >= 0 ? 1 : -1; v.vx -= axx * sg * k.sepRecoil; v.vy -= axy * sg * k.sepRecoil; continue; }
      let dx = k.x - v.x, dy = k.y - v.y; const dn = Math.hypot(dx, dy) || 1; dx /= dn; dy /= dn; const sep = push * k.m / M;
      v.vx += dx * sep * -1; v.vy += dy * sep * -1;
    }
    if (v.landed) { // só o pedaço mais baixo continua pousado; o resto fica livre (cai/pousa em cima, sem teleportar para o chão)
      let ki = 0; comps.forEach((c, i) => { const who = i === mainI ? v : kids[ki++]; who.landed = i === lowI; who.rideOn = null; if (!who.landed) { who.holdAng = who.ang; who.angVel = 0; const rr = Math.hypot(who.x, who.y) || 1, ux = who.x / rr, uy = who.y / rr, vr = who.vx * ux + who.vy * uy; if (vr < 0) { who.vx -= vr * ux; who.vy -= vr * uy; } } }); // pousado: nada é empurrado para dentro do chão/estágio de baixo
    }
    { const all = [v].concat(kids); for (const a of all) { a.ign = a.ign || {}; for (const b of all) if (a !== b) a.ign[b.id] = w.t + (wasLanded ? 0 : 0.6); } } // peças recém-separadas só colidem entre si depois de 0,6 s
    v.stageIdx = null; computeProps(v);
  }


  /** nave viva mais próxima no mesmo corpo dentro do alcance (m) */
  function nearestVessel(w, v, range) { let best = null, bd = range; for (const o of w.vessels) { if (o === v || o.dead || o.body !== v.body) continue; const d = Math.hypot(o.x - v.x, o.y - v.y); if (d < bd) { bd = d; best = o; } } return best; }
  // ───────────── acoplamento ─────────────
  /** procura um par de portas alinhadas (mesma orientação, uma em cima da outra) entre a nave v e outra nave próxima. Retorna null ou {a,b,pa,pb,dist,rv} (a = nave de baixo) */
  function dockCandidate(w, v) {
    if (!v || v.dead || v.landed) return null;
    const ports = x => x.parts.filter(p => p.def.port);
    const mine = ports(v); if (!mine.length) return null;
    let best = null;
    for (const o of w.vessels) {
      if (o === v || o.dead || o.body !== v.body || o.landed) continue;
      const op = ports(o); if (!op.length) continue;
      const K = v.sk && v.sk[8] ? 1.4 : 1; /* Acoplador a bordo: alcance e tolerância +40% */ const dang = Math.abs(wrap(o.ang - v.ang)); if (dang > 0.22 * K) continue;
      const rv = Math.hypot(o.vx - v.vx, o.vy - v.vy); if (rv > 2.5 * K || Math.abs(o.angVel - v.angVel) > 0.15 * K) continue;
      for (const pv of mine) for (const po of op) {
        const [wx, wy] = rot(po.lx, po.ly, o.ang), [vx, vy] = rot(pv.lx, pv.ly, v.ang);
        const [dx, dy] = rot(o.x + wx - v.x - vx, o.y + wy - v.y - vy, -v.ang); // posição da porta de o relativa à de v, no referencial de v
        if (Math.abs(dx) > 1.6 * K || Math.abs(dy) > 5 * K || Math.abs(dy) < 0.3) continue;
        const d = Math.hypot(dx, dy - Math.sign(dy));
        const lower = dy > 0 ? { a: v, b: o, pa: pv, pb: po } : { a: o, b: v, pa: po, pb: pv };
        if (!best || d < best.dist) best = Object.assign(lower, { dist: d, rv });
      }
    }
    return best;
  }
  /** une duas naves pelas portas: a nave de baixo (a) absorve as peças da de cima (b); conserva momento linear */
  function dock(w, v) {
    const c = dockCandidate(w, v); if (!c) return { ok: false, msg: 'Nenhuma porta alinhada por perto' };
    const { a, b, pa, pb } = c;
    const dgx = pa.gx - pb.gx, dgy = pa.gy + pa.h - pb.gy;
    for (const p of b.parts) for (const q of a.parts) {
      const gx = p.gx + dgx, gy = p.gy + dgy;
      if (Math.min(gx + p.w, q.gx + q.w) - Math.max(gx, q.gx) > 0.01 && Math.min(gy + p.h, q.gy + q.h) - Math.max(gy, q.gy) > 0.01) return { ok: false, msg: 'Peças se sobrepõem: naves não encaixam' };
    }
    const mA = a.m, mB = b.m, IA = a.I, IB = b.I;
    let cxA = 0, cyA = 0, mm = 0; for (const p of a.parts) { cxA += p.mass * p.cx; cyA += p.mass * p.cy; mm += p.mass; } cxA /= mm; cyA /= mm;
    for (const p of b.parts) { p.gx += dgx; p.gy += dgy; }
    if (b.joaquim) a.joaquim = true; a.rocks = (a.rocks || 0) + (b.rocks || 0);
    pa.fired = false; pb.fired = false; pa.docked = pb.docked = true; pa.stage = 99; pb.stage = 99;
    a.parts = a.parts.concat(b.parts);
    const vx = (a.vx * mA + b.vx * mB) / (mA + mB), vy = (a.vy * mA + b.vy * mB) / (mA + mB), av = (a.angVel * IA + b.angVel * IB) / (IA + IB), ch = a.charge + b.charge;
    computeProps(a); if (a.stageIdx >= 99 && a.stages.length) a.stageIdx = a.stages[0]; // motores/estágios do módulo acoplado voltam a poder ser acionados
    let cxN = 0, cyN = 0, mt = 0; for (const p of a.parts) { cxN += p.mass * p.cx; cyN += p.mass * p.cy; mt += p.mass; } cxN /= mt; cyN /= mt;
    const [ox, oy] = rot(cxN - cxA, cyN - cyA, a.ang);
    a.x += ox; a.y += oy; a.vx = vx; a.vy = vy; a.angVel = av; a.charge = Math.min(a.batCap, ch); a.stageIdx = a.stageIdx; a.throttle = Math.min(a.throttle, 1);
    w.vessels = w.vessels.filter(x => x !== b); if (w.active === b || w.active === a) w.active = a;
    w.events.push({ t: w.t, kind: 'dock', msg: 'Acoplamento concluído: ' + a.name + ' + ' + b.name, vid: a.id });
    return { ok: true, vessel: a };
  }
  // ───────────── comunicações ─────────────
  // Cada nave com energia é um nó (alcance = maior antena, no mínimo o transponder básico). O centro de controle fica na plataforma de
  // lançamento (gira com o planeta-raiz). Dois nós se ligam se a distância <= sqrt(alcanceA*alcanceB) e nenhum corpo bloqueia a linha.
  // Perfurador de regolito: pousado, em pé e com energia, junta rocha; Refinaria ISRU converte rocha em combustível
  function drillIsru(w, v, dt) {
    if (!(v.drillRate > 0 || v.isruRate > 0) || !v.landed || Math.abs(v.tilt || 0) > 0.35) { v.drilling = false; v.refining = false; return; }
    v.drilling = false; v.refining = false;
    if (v.drillRate > 0 && (v.rocks || 0) < 5000) {
      const W = v.parts.reduce((a, p) => a + (p.def.drillW || 0), 0), need = W * dt / 3600;
      if (v.charge > need + 0.002) { v.charge -= need; v.rocks = Math.min(5000, (v.rocks || 0) + v.drillRate * dt); v.drilling = true; }
    }
    if (v.isruRate > 0 && (v.rocks || 0) > 0) {
      const tanks = v.parts.filter(p => p.def.type === 'tank' && !p.def.mono && p.fuel < (p.def.fuel || 0) * w.S.fuelMul - 1e-6);
      if (tanks.length) {
        const W = v.parts.reduce((a, p) => a + (p.def.isruW || 0), 0), need = W * dt / 3600, yld = v.parts.reduce((a, p) => Math.max(a, p.def.isruYield || 0), 0);
        if (v.charge > need + 0.002) {
          let rock = Math.min(v.rocks, v.isruRate * dt), fuel = rock * yld;
          for (const t of tanks) { const room = (t.def.fuel || 0) * w.S.fuelMul - t.fuel, put = Math.min(room, fuel); t.fuel += put; fuel -= put; if (fuel <= 1e-9) break; }
          const used = rock - fuel / yld; if (used > 0) { v.charge -= need; v.rocks -= used; v.refining = true; v.massDirty = true; }
        }
      }
    }
  }
  /** lançador eletromagnético: impulso de energia pura, só pousado em corpo sem atmosfera */
  function railLaunch(w, v) {
    if (!v || v.dead) return { ok: false, msg: 'Sem nave' }; if (!(v.railDv > 0)) return { ok: false, msg: 'A nave não tem lançador' };
    const B = w.bodies[v.body];
    if (!v.landed) return { ok: false, msg: 'Pouse antes de usar o lançador' };
    if (B.atmo && B.atmo.height > 0) return { ok: false, msg: 'O lançador só funciona em corpo sem atmosfera' };
    if (Math.abs(v.tilt || 0) > 0.35) return { ok: false, msg: 'A nave precisa estar em pé' };
    if (v.m > v.railMax) return { ok: false, msg: 'Pesada demais: o lançador aguenta ' + Math.round(v.railMax / 1000) + ' t (a nave tem ' + (v.m / 1000).toFixed(1) + ' t)' };
    if (!(v.batCap > 0) || v.charge < v.batCap * 0.9) return { ok: false, msg: 'Bateria abaixo de 90%: carregue antes de lançar' };
    v.charge = v.batCap * 0.05; const ph = Math.atan2(v.y, v.x);
    v.landed = false; v.rideOn = null; placeLanded(w, v, B); v.vx += Math.cos(ph) * v.railDv; v.vy += Math.sin(ph) * v.railDv; v.age = Math.max(v.age || 0, 0);
    w.events.push({ t: w.t, kind: 'info', msg: 'Lançador: ' + Math.round(v.railDv) + ' m/s sem combustível', vid: v.id }); return { ok: true };
  }
  /** arpão: ancora em luas minúsculas sem usar motor */
  function harpoonFire(w, v) {
    if (!v || v.dead) return { ok: false, msg: 'Sem nave' }; if (!v.parts.some(p => p.def.type === 'harpoon')) return { ok: false, msg: 'A nave não tem arpão' };
    const B = w.bodies[v.body]; if (v.landed) return { ok: false, msg: 'Já está no chão' };
    if (B.radius > 30000) return { ok: false, msg: 'Só prende em luas minúsculas (raio até 30 km)' };
    const alt = groundAlt(w, v); if (alt > 500) return { ok: false, msg: 'Longe demais: chegue a menos de 500 m do chão' };
    const [qx, qy] = relVel(w, B, v.x, v.y, v.vx, v.vy), sp = Math.hypot(qx, qy); if (sp > 60) return { ok: false, msg: 'Rápido demais: abaixo de 60 m/s (agora ' + sp.toFixed(0) + ')' };
    v.landed = true; v.tilt = wrap(v.ang - (Math.atan2(v.y, v.x) - Math.PI / 2)); v.surf = Math.atan2(v.y, v.x) - B.omega * w.t; v.throttle = 0; v.angVel = 0; placeLanded(w, v, B);
    w.events.push({ t: w.t, kind: 'land', msg: 'Arpão fixou a nave em ' + B.name, vid: v.id }); return { ok: true };
  }
  function commsRange(w, v) { if (v.dead) return 0; if (!(v.charge > 0.001)) return v.passR > 0 ? v.passR : 0; return Math.max((w.S.basicRange || 1.5e6) * (v.crewRadio || 1) /* antena longa de um astronauta a bordo: +40% (0.36.1) */, (v.antR || 0) * (v.landed && v.mirrorA ? v.mirrorA : 1)); }
  /** raio que bloqueia sinal: com relevo, naves em vales/crateras ficam abaixo do raio médio e não podem ficar presas dentro da esfera */
  const commsBlockR = C => C.radius * (TERRAIN[C.id] && !C.star ? 0.975 : 0.999); // com relevo: margem de 2,5% do raio, mais funda que qualquer cratera
  function segBlocked(w, ax, ay, bx, by, bpos, skip) {
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
    for (const C of w.list) {
      if (C.id === skip) continue;
      const c = bpos[C.id], t = L2 > 0 ? clamp(((c.x - ax) * dx + (c.y - ay) * dy) / L2, 0, 1) : 0;
      if (Math.hypot(ax + dx * t - c.x, ay + dy * t - c.y) < commsBlockR(C)) return true;
    }
    return false;
  }
  function commsNet(w) {
    if (w._cn && w._cn.t === w.t && w._cn.n === w.vessels.length && w._cn.act === w.active) return w._cn;
    const bpos = {}; for (const C of w.list) bpos[C.id] = bodyAbs(w, C, w.t);
    const root = w.bodies[w.rootId], rb = bpos[root.id], ga = Math.PI / 2 + (root.omega || 0) * w.t;
    const nodes = [{ id: 'gs', x: rb.x + root.radius * Math.cos(ga), y: rb.y + root.radius * Math.sin(ga), r: w.S.groundRange || 8e6, hops: 0, from: null }];
    for (const v of w.vessels) { const r = commsRange(w, v); if (r > 0) { const b = bpos[v.body]; nodes.push({ id: v.id, x: b.x + v.x, y: b.y + v.y, r, hops: -1, from: null, v }); } }
    // o centro de controle é uma rede global de antenas: para cada nave vale o ponto da superfície do planeta-raiz mais próximo dela
    const ok = (A, B) => Math.hypot(A.x - B.x, A.y - B.y) <= Math.sqrt(A.r * B.r) && !segBlocked(w, A.x, A.y, B.x, B.y, bpos);
    const gsFor = n => { const dx = n.x - rb.x, dy = n.y - rb.y, d = Math.hypot(dx, dy) || 1; return { id: 'gs', x: rb.x + dx / d * root.radius, y: rb.y + dy / d * root.radius, r: nodes[0].r, hops: nodes[0].hops, from: null }; };
    const edges = []; const eg = [];
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      if (i === 0) { const g = gsFor(nodes[j]); if (Math.hypot(nodes[j].x - g.x, nodes[j].y - g.y) <= Math.sqrt(g.r * nodes[j].r) && !segBlocked(w, g.x, g.y, nodes[j].x, nodes[j].y, bpos, root.id)) { edges.push([i, j]); eg[edges.length - 1] = g; } }
      else if (ok(nodes[i], nodes[j])) edges.push([i, j]);
    }
    const q = [0]; while (q.length) { const i = q.shift(); for (const [a, b] of edges) { const j = a === i ? b : b === i ? a : -1; if (j >= 0 && nodes[j].hops < 0) { nodes[j].hops = nodes[i].hops + 1; nodes[j].from = nodes[i].id; q.push(j); } } }
    const info = {}; for (const n of nodes) if (n.hops >= 0) info[n.id] = { hops: n.hops, from: n.from };
    w._cn = { t: w.t, n: w.vessels.length, act: w.active, nodes, edges: edges.map(([a, b], k) => ({ a: eg[k] || nodes[a], b: nodes[b], live: nodes[a].hops >= 0 && nodes[b].hops >= 0 })), info, gs: nodes[0], bpos };
    return w._cn;
  }
  /** a nave tem enlace (direto ou por cadeia de relés) com o centro de controle? (sempre sim com a regra desligada) */
  function hasSignal(w, v) { if (w.S.commsMode === false) return true; const n = commsNet(w).info[v.id]; return !!n; }
  /** nomes da cadeia de sinal da nave até a Terra: ['Terra', 'Estação', 'Relé', ...] */
  function commsChain(w, v) {
    const net = commsNet(w); if (!net.info[v.id]) return null;
    const out = []; let id = v.id; for (let k = 0; k < 20 && id != null; k++) { const vv = id === 'gs' ? null : w.vessels.find(x => x.id === id); out.unshift(id === 'gs' ? w.bodies[w.rootId].name : vv ? vv.name : '?'); const n = net.info[id]; id = n ? n.from : null; }
    return out;
  }
  /** desacopla na primeira porta acoplada da nave */
  function undock(w, v) {
    const ps = v.parts.filter(p => p.docked && !p.fired && p.def.port);
    if (!ps.length) return false;
    ps.sort((p, q) => p.gy - q.gy); const p = ps[0]; // a de baixo corta o que está acima
    p.fired = true; p.docked = false; ps.forEach(q => { if (q !== p) q.docked = false; });
    separate(w, v, { sepV: p.sep != null ? p.sep : 1 }); computeProps(v);
    w.events.push({ t: w.t, kind: 'info', msg: 'Desacoplado', vid: v.id }); return true;
  }

  // ───────────── órbita ─────────────
  /** segundos até o próximo periastro e apoastro da órbita atual (null se aberta/sem órbita ligada) */
  function eventTimes(w, v) {
    const el = elements(w, v); if (!el.bound || !(el.period > 0) || !(el.e < 0.999)) return null;
    const TAU2 = 2 * Math.PI, sg = el.ccw ? 1 : -1; let nu = sg * (Math.atan2(v.y, v.x) - el.argPe); nu = ((nu % TAU2) + TAU2) % TAU2;
    const E = 2 * Math.atan2(Math.sqrt(1 - el.e) * Math.sin(nu / 2), Math.sqrt(1 + el.e) * Math.cos(nu / 2)), M = ((E - el.e * Math.sin(E)) % TAU2 + TAU2) % TAU2, n = TAU2 / el.period;
    return { pe: ((TAU2 - M) % TAU2) / n, ap: (((Math.PI - M) % TAU2) + TAU2) % TAU2 / n };
  }
  function elements(w, v) { return elementsFrom(w.bodies[v.body], v.x, v.y, v.vx, v.vy); }
  /** elementos orbitais a partir de um vetor de estado (referencial do corpo B) */
  function elementsFrom(B, x, y, vx, vy) {
    const v = { x, y, vx, vy }, mu = B.mu, r = Math.hypot(v.x, v.y), v2 = v.vx * v.vx + v.vy * v.vy;
    const hz = v.x * v.vy - v.y * v.vx, eps = v2 / 2 - mu / r;
    const rv = v.x * v.vx + v.y * v.vy;
    const ex = ((v2 - mu / r) * v.x - rv * v.vx) / mu, ey = ((v2 - mu / r) * v.y - rv * v.vy) / mu, e0 = Math.hypot(ex, ey), e = (eps < 0 && e0 >= 1) ? 1 - 1e-12 : e0; // queda radial: e numericamente ≥1 mas a energia é negativa (órbita ligada)
    const a = Math.abs(eps) < 1e-12 ? Infinity : -mu / (2 * eps);
    const o = { body: B.id, r, alt: r - B.radius, speed: Math.sqrt(v2), e, a, hz, argPe: e > 1e-9 ? Math.atan2(ey, ex) : Math.atan2(v.y, v.x), mu, ccw: hz >= 0 };
    o.pe = a * (1 - e); o.peAlt = o.pe - B.radius;
    if (e < 1 && a > 0) { o.ap = a * (1 + e); o.apAlt = o.ap - B.radius; o.period = TAU * Math.sqrt(a * a * a / mu); o.bound = true; }
    else { o.ap = Infinity; o.apAlt = Infinity; o.period = Infinity; o.bound = false; }
    o.stable = o.bound && o.peAlt > (B.atmo.height || 0) + 1000;
    return o;
  }
  /** posição/velocidade num ponto da órbita (anomalia verdadeira nu) */
  function stateAtNu(el, nu) {
    const mu = el.mu, p = el.a * (1 - el.e * el.e), r = p / (1 + el.e * Math.cos(nu)), s = el.ccw ? 1 : -1, ang = el.argPe + s * nu;
    const vr = Math.sqrt(mu / p) * el.e * Math.sin(nu), vt = Math.sqrt(mu / p) * (1 + el.e * Math.cos(nu));
    const er = [Math.cos(ang), Math.sin(ang)], et = [-Math.sin(ang) * s, Math.cos(ang) * s];
    return { x: r * er[0], y: r * er[1], vx: vr * er[0] + vt * et[0], vy: vr * er[1] + vt * et[1], r };
  }
  /** órbita resultante de uma queima impulsiva (pro = prógrado, rad = radial para fora) em nu */
  function applyNode(B, el, node) {
    const st = stateAtNu(el, node.nu), sp = Math.hypot(st.vx, st.vy) || 1, tx = st.vx / sp, ty = st.vy / sp, rx = st.x / st.r, ry = st.y / st.r;
    return elementsFrom(B, st.x, st.y, st.vx + tx * node.pro + rx * node.rad, st.vy + ty * node.pro + ry * node.rad);
  }
  function surfaceSpeed(w, v) { const B = w.bodies[v.body]; return Math.hypot(v.vx + B.omega * v.y, v.vy - B.omega * v.x); }

  const api = { stageDvLeft, planetWindows, joinable, mountMode, shieldFix, domeOf, domeLocal, domeHit, legGeom, setLegs, contactCircles, diagnose, designWarnings, terrainH, groundR, groundAlt, hasTerrain: B => !!TERRAIN[B.id] && !B.star, collideVessels, solarDistFactor, flowExposure, sunAngleAt, fairingShells, jettisonFairing, toggleSolar, jettison, capture, releaseClaw, clawCandidate, commsNet, commsRange, railLaunch, harpoonFire, hasSignal, commsChain, transferWindow, joints, eventTimes, nearestVessel, dockCandidate, dock, undock, autoStage, currentDv, elementsFrom, stateAtNu, applyNode, predictNode, serialize, restore, stageAnalysis, speedOfSound, machFactor, windVec, relVel, hullOf, partPts, feedTanks, analyze, aeroLoads, buildConfig, makeWorld, launch, stepWorld, stage, elements, surfaceSpeed, validateDesign, computeProps, instParts, bodyRel, bodyAbs, densityAt, fine, clamp, wrap, rot, clone, TAU, destroy, newVessel, soi };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OFSim = api;
})(typeof window !== 'undefined' ? window : this);
