/* Orbitforge — motor gráfico: peças sombreadas, céu, nuvens, terreno, partículas, reentrada, mapa e instrumentos. */
(function (root) {
  'use strict';
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const hex = h => { h = String(h || '#888888'); if (h[0] !== '#' || h.length < 7) return [136, 136, 136]; const n = parseInt(h.slice(1, 7), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const toHex = (r, g, b) => '#' + [r, g, b].map(x => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
  const shade = (h, k) => k >= 0 ? mix(h, '#ffffff', k) : mix(h, '#000000', -k);
  const rgba = (h, a) => { const c = hex(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const ridge = x => (Math.sin(x) + 0.6 * Math.sin(2.3 * x + 1.7) + 0.3 * Math.sin(5.1 * x + 0.4)) / 1.9;

  // ───────────── peças ─────────────
  function cyl(c, x0, x1, col) {
    const g = c.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, shade(col, -0.5)); g.addColorStop(0.16, shade(col, -0.12)); g.addColorStop(0.36, shade(col, 0.38));
    g.addColorStop(0.58, col); g.addColorStop(0.84, shade(col, -0.28)); g.addColorStop(1, shade(col, -0.6)); return g;
  }
  function cylOver(c, x0, x1) {
    const g = c.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(0.3, 'rgba(255,255,255,.28)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); return g;
  }
  const line = (c, x0, y0, x1, y1, st, lw) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.strokeStyle = st; c.lineWidth = lw; c.stroke(); };
  const rivets = (c, xs, y, r) => { c.fillStyle = 'rgba(0,0,0,.4)'; for (const x of xs) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.fillStyle = 'rgba(255,255,255,.25)'; for (const x of xs) { c.beginPath(); c.arc(x - r * 0.3, y + r * 0.3, r * 0.45, 0, 7); c.fill(); } };

  /** desenha a peça em metros, origem no canto inferior esquerdo, y para cima */
  function drawPart(c, def, w, h, o) {
    o = o || {}; const col = def.color || '#aab', OL = 'rgba(8,12,24,.62)', t = def.type, sh = def.shape || 'rect';
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = 0.045; c.strokeStyle = OL;
    if (o.img) { c.save(); c.scale(1, -1); c.drawImage(o.img, 0, -h, w, h); c.restore(); c.restore(); return; }
    if (t === 'engine') {
      const tw = w * 0.46, bx0 = (w - tw) / 2, hb = h * 0.7;
      c.beginPath(); c.moveTo(bx0, hb); c.lineTo(bx0 + tw, hb); c.lineTo(w * 0.97, 0); c.lineTo(w * 0.03, 0); c.closePath();
      c.fillStyle = cyl(c, 0, w, shade(col, -0.05)); c.fill(); c.fillStyle = cylOver(c, 0, w); c.fill(); c.stroke();
      for (const y of [hb * 0.28, hb * 0.58]) { const xl = w * 0.03 + (bx0 - w * 0.03) * (y / hb); line(c, xl, y, w - xl, y, 'rgba(0,0,0,.4)', 0.04); line(c, xl, y + 0.04, w - xl, y + 0.04, 'rgba(255,255,255,.22)', 0.025); }
      const g = c.createRadialGradient(w / 2, 0.02, 0.05, w / 2, 0.02, w * 0.46); g.addColorStop(0, '#3a2a22'); g.addColorStop(1, '#0d0e14');
      c.fillStyle = g; c.beginPath(); c.ellipse(w / 2, 0.03, w * 0.45, h * 0.07, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 0.03; c.stroke(); c.strokeStyle = OL; c.lineWidth = 0.045;
      c.fillStyle = cyl(c, w * 0.2, w * 0.8, shade(col, -0.18)); c.fillRect(w * 0.2, hb - 0.02, w * 0.6, h - hb + 0.02); c.strokeRect(w * 0.2, hb - 0.02, w * 0.6, h - hb + 0.02);
      c.fillStyle = shade(col, 0.35); c.fillRect(w * 0.27, hb + 0.03, w * 0.09, (h - hb) * 0.7); c.fillRect(w * 0.64, hb + 0.03, w * 0.09, (h - hb) * 0.7);
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(w * 0.2, h - 0.1, w * 0.6, 0.1);
    } else if (t === 'srb') {
      c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, h * 0.84); c.quadraticCurveTo(w, h * 0.99, w / 2, h); c.quadraticCurveTo(0, h * 0.99, 0, h * 0.84); c.closePath();
      c.fillStyle = cyl(c, 0, w, col); c.fill(); c.stroke();
      c.fillStyle = 'rgba(20,20,30,.55)'; c.fillRect(0, h * 0.3, w, h * 0.04); c.fillRect(0, h * 0.62, w, h * 0.04);
      c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(0, h * 0.38, w, h * 0.12);
      c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, 0, w, h * 0.07); c.fillStyle = cylOver(c, 0, w); c.fillRect(0, 0, w, h * 0.84);
    } else if (t === 'decoupler') {
      c.fillStyle = cyl(c, 0, w, shade(col, 0.05)); c.fillRect(0, 0, w, h);
      c.save(); c.beginPath(); c.rect(0, h * 0.28, w, h * 0.44); c.clip();
      for (let i = -3; i < w / 0.5 + 3; i++) { c.fillStyle = i % 2 ? '#e9b81a' : '#17181d'; c.beginPath(); c.moveTo(i * 0.5, h * 0.28); c.lineTo(i * 0.5 + 0.5, h * 0.28); c.lineTo(i * 0.5 + 0.5 + h * 0.44, h * 0.72); c.lineTo(i * 0.5 + h * 0.44, h * 0.72); c.fill(); }
      c.restore(); c.fillStyle = cylOver(c, 0, w); c.fillRect(0, 0, w, h); c.strokeRect(0, 0, w, h);
      line(c, 0, h * 0.28, w, h * 0.28, 'rgba(0,0,0,.6)', 0.03); line(c, 0, h * 0.72, w, h * 0.72, 'rgba(0,0,0,.6)', 0.03);
    } else if (t === 'pod') {
      c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.quadraticCurveTo(w * 0.99, h * 0.58, w * 0.7, h * 0.88); c.quadraticCurveTo(w * 0.5, h * 1.03, w * 0.3, h * 0.88); c.quadraticCurveTo(w * 0.01, h * 0.58, 0, 0); c.closePath();
      c.fillStyle = cyl(c, 0, w, col); c.fill(); c.fillStyle = cylOver(c, 0, w); c.fill(); c.stroke();
      line(c, w * 0.02, h * 0.16, w * 0.98, h * 0.16, 'rgba(0,0,0,.4)', 0.035); line(c, w * 0.04, h * 0.2, w * 0.96, h * 0.2, 'rgba(255,255,255,.3)', 0.02);
      const cx = w / 2, cy = h * 0.52, r = Math.min(w, h) * 0.2, g = c.createRadialGradient(cx - r * 0.3, cy + r * 0.3, r * 0.1, cx, cy, r);
      g.addColorStop(0, '#d8f3ff'); g.addColorStop(0.55, '#4aa0e8'); g.addColorStop(1, '#0d2c58'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
      c.strokeStyle = '#8b94a8'; c.lineWidth = 0.07; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 0.03; c.beginPath(); c.arc(cx, cy, r * 0.7, 2.4, 3.6); c.stroke();
      line(c, w / 2, h * 0.97, w / 2, h * 1.1 > h ? h : h, 'rgba(0,0,0,0)', 0.01);
    } else if (t === 'tank' || (t === 'aero' && sh === 'rect')) {
      c.fillStyle = cyl(c, 0, w, col); c.fillRect(0, 0, w, h);
      const cap = Math.min(0.15, h * 0.08); c.fillStyle = 'rgba(0,0,0,.26)'; c.fillRect(0, 0, w, cap); c.fillRect(0, h - cap, w, cap);
      line(c, 0, cap, w, cap, 'rgba(255,255,255,.3)', 0.02); line(c, 0, h - cap, w, h - cap, 'rgba(0,0,0,.4)', 0.025);
      for (let y = 2; y < h - 0.05; y += 2) { line(c, 0, y, w, y, 'rgba(0,0,0,.38)', 0.03); line(c, 0, y + 0.035, w, y + 0.035, 'rgba(255,255,255,.22)', 0.02); }
      if (h >= 3) { c.save(); c.beginPath(); c.rect(0, h * 0.42, w, 0.5); c.clip(); c.fillStyle = cyl(c, 0, w, def.band || mix(col, '#d8452e', 0.85)); c.fillRect(0, h * 0.42, w, 0.5); c.restore(); }
      rivets(c, [w * 0.12, w * 0.4, w * 0.62, w * 0.88], cap / 2, 0.03); rivets(c, [w * 0.12, w * 0.4, w * 0.62, w * 0.88], h - cap / 2, 0.03);
      c.strokeRect(0, 0, w, h);
    } else if (t === 'solar') {
      c.fillStyle = '#9aa3b8'; c.fillRect(0, 0, w, h);
      const m = Math.min(0.07, h * 0.12), g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, shade(col, 0.45)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, -0.45));
      c.fillStyle = g; c.fillRect(m, m, w - 2 * m, h - 2 * m);
      c.strokeStyle = 'rgba(190,215,255,.38)'; c.lineWidth = 0.02; for (let x = 0.5; x < w; x += 0.5) { c.beginPath(); c.moveTo(x, m); c.lineTo(x, h - m); c.stroke(); } line(c, m, h / 2, w - m, h / 2, 'rgba(190,215,255,.3)', 0.02);
      c.fillStyle = 'rgba(255,255,255,.13)'; c.beginPath(); c.moveTo(m, m); c.lineTo(w * 0.55, m); c.lineTo(m, h - m); c.fill();
      c.strokeStyle = OL; c.lineWidth = 0.045; c.strokeRect(0, 0, w, h);
    } else if (t === 'battery') {
      c.fillStyle = cyl(c, 0, w, col); c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(0, 0, w, h * 0.12); c.fillRect(0, h * 0.88, w, h * 0.12);
      const s = Math.min(w, h) * 0.34, cx = w / 2, cy = h / 2; c.fillStyle = 'rgba(255,255,255,.88)'; c.beginPath(); c.moveTo(cx + s * 0.15, cy + s); c.lineTo(cx - s * 0.5, cy - s * 0.1); c.lineTo(cx - s * 0.05, cy - s * 0.1); c.lineTo(cx - s * 0.2, cy - s); c.lineTo(cx + s * 0.5, cy + s * 0.1); c.lineTo(cx + s * 0.05, cy + s * 0.1); c.closePath(); c.fill();
      c.fillStyle = cylOver(c, 0, w); c.fillRect(0, 0, w, h); c.strokeRect(0, 0, w, h);
    } else if (t === 'chute') {
      c.beginPath(); c.moveTo(0.05, 0); c.lineTo(w - 0.05, 0); c.lineTo(w, h * 0.7); c.quadraticCurveTo(w * 0.5, h * 1.15, 0, h * 0.7); c.closePath();
      c.fillStyle = cyl(c, 0, w, col); c.fill(); c.fillStyle = cylOver(c, 0, w); c.fill(); c.stroke();
      c.fillStyle = '#ff8c42'; c.fillRect(0, h * 0.3, w, h * 0.16); line(c, w * 0.5, h * 0.1, w * 0.5, h * 0.95, 'rgba(0,0,0,.35)', 0.03);
    } else if (t === 'shield') {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1b1613'); g.addColorStop(1, shade(col, -0.1)); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 0.03; for (let x = -h; x < w + h; x += 0.4) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + h, h); c.stroke(); } c.restore();
      c.fillStyle = cylOver(c, 0, w); c.fillRect(0, 0, w, h); c.strokeRect(0, 0, w, h);
    } else {
      c.beginPath();
      if (sh === 'cone') { c.moveTo(0, 0); c.lineTo(w, 0); c.quadraticCurveTo(w * 0.93, h * 0.55, w * 0.58, h); c.lineTo(w * 0.42, h); c.quadraticCurveTo(w * 0.07, h * 0.55, 0, 0); }
      else if (sh === 'trap') { c.moveTo(0, h); c.lineTo(w, h); c.lineTo(w * 0.8, 0); c.lineTo(w * 0.2, 0); }
      else if (sh === 'poly' && Array.isArray(def.poly) && def.poly.length > 2) def.poly.forEach((p, i) => (i ? c.lineTo(p[0] * w, p[1] * h) : c.moveTo(p[0] * w, p[1] * h)));
      else c.rect(0, 0, w, h);
      c.closePath(); c.fillStyle = cyl(c, 0, w, col); c.fill(); c.fillStyle = cylOver(c, 0, w); c.fill(); c.stroke();
      if (sh === 'cone') { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(w / 2, h - 0.04, w * 0.1, 0, 7); c.fill(); }
      if (sh === 'rect') for (let y = 2; y < h - 0.05; y += 2) line(c, 0, y, w, y, 'rgba(0,0,0,.35)', 0.03);
    }
    c.restore();
  }

  // ───────────── fundo da montagem ─────────────
  function buildBG(c, W, H, B, th, now) {
    const g = c.createLinearGradient(0, 0, 0, B.oy); g.addColorStop(0, '#060a1f'); g.addColorStop(0.55, '#1b3566'); g.addColorStop(0.9, '#e08a5a'); g.addColorStop(1, '#ffc98b');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { const x = hash(i) * W, y = hash(i + 50) * B.oy * 0.7, a = (0.3 + 0.7 * hash(i + 9)) * (1 - y / (B.oy * 0.75)); c.globalAlpha = Math.max(0, a) * (0.7 + 0.3 * Math.sin(now / 500 + i)); c.fillStyle = '#fff'; c.fillRect(x, y, 1.6, 1.6); }
    c.globalAlpha = 1;
    const cell = B.cell, lay = [{ s: 0.35, a: 0.4, c: '#2a2f55', f: 1 / 120 }, { s: 0.22, a: 0.6, c: '#1b2140', f: 1 / 70 }];
    for (const L of lay) { c.fillStyle = L.c; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 8) { const hh = (0.5 + 0.5 * ridge((x - B.ox * 0.1) * L.f)) * 70 * L.a * (cell / 20) + 8; c.lineTo(x, B.oy - hh); } c.lineTo(W, H); c.closePath(); c.fill(); }
    c.strokeStyle = 'rgba(160,190,255,.07)'; c.lineWidth = 1; c.beginPath();
    for (let x = B.ox % cell; x < W; x += cell) { c.moveTo(x, 0); c.lineTo(x, B.oy); } for (let y = B.oy % cell; y < B.oy; y += cell) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
    c.strokeStyle = 'rgba(255,179,71,.35)'; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(B.ox, 0); c.lineTo(B.ox, B.oy); c.stroke(); c.setLineDash([]);
    const gg = c.createLinearGradient(0, B.oy, 0, H); gg.addColorStop(0, '#5f9a4f'); gg.addColorStop(0.08, '#3f7339'); gg.addColorStop(1, '#1c2c1c'); c.fillStyle = gg; c.fillRect(0, B.oy, W, H - B.oy);
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(0, B.oy, W, 2);
    for (let i = 0; i < 120; i++) { const x = hash(i * 1.7) * W, hh = (0.25 + hash(i)) * cell * 0.35; c.strokeStyle = i % 2 ? '#78b05f' : '#2f6330'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, B.oy); c.lineTo(x + (hash(i + 3) - 0.5) * 5, B.oy - hh); c.stroke(); }
    // plataforma e torre (em metros: 1 célula = 1 m)
    c.save(); c.translate(B.ox, B.oy); c.scale(cell, -cell);
    const pg = c.createLinearGradient(0, -1.8, 0, 0); pg.addColorStop(0, '#b9bfc9'); pg.addColorStop(1, '#6d7482'); c.fillStyle = pg; c.fillRect(-7, -1.8, 14, 1.8); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-7, -0.08, 14, 0.08);
    c.fillStyle = '#6d7482'; c.fillRect(-1.6, -0.9, 3.2, 0.9); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 0.05; c.strokeRect(-7, -1.8, 14, 1.8);
    c.strokeStyle = '#7f8798'; c.lineWidth = 0.09; const tx = -5.2, th2 = 20; line(c, tx - 0.7, 0, tx - 0.7, th2, '#8b93a6', 0.1); line(c, tx + 0.7, 0, tx + 0.7, th2, '#8b93a6', 0.1);
    for (let y = 0; y < th2; y += 1.6) { line(c, tx - 0.7, y, tx + 0.7, y + 1.6, '#6f7788', 0.05); line(c, tx + 0.7, y, tx - 0.7, y + 1.6, '#6f7788', 0.05); line(c, tx - 0.7, y, tx + 0.7, y, '#6f7788', 0.05); }
    line(c, tx + 0.7, th2 - 1.4, -2.7, th2 - 1.4, '#7f8798', 0.1); c.fillStyle = Math.sin(now / 400) > 0 ? '#ff3d3d' : '#661a1a'; c.beginPath(); c.arc(tx, th2 + 0.15, 0.2, 0, 7); c.fill();
    c.restore();
  }

  // ───────────── partículas ─────────────
  function ensureFx(X) { const F = X.F, v = X.v; if (F.fxBody !== v.body || !F.fx) { F.fx = []; F.fxBody = v.body; } }
  function emit(X, dt, warp) {
    const { F, w, v, Sim } = X; ensureFx(X);
    if (warp > 1.5) { F.fx.length = 0; return; }
    const Bd = w.bodies[v.body], alt = Math.hypot(v.x, v.y) - Bd.radius, rho = Sim.densityAt(Bd, alt), air = clamp(rho / 1.2, 0, 1);
    if (!v.dead && v.thrustN > 0) for (const p of v.parts) {
      if (!(p.active && (p.def.type === 'engine' || p.def.type === 'srb') && (p.fuel > 0 || p.def.type === 'engine'))) continue;
      const thr = p.def.type === 'srb' ? 1 : v.throttle, o = Sim.rot(p.lx, p.ly - p.h / 2 - 0.1, v.ang), dir = Sim.rot(0, -1, v.ang);
      const n = Math.floor(dt * 90 * thr + Math.random());
      for (let i = 0; i < n && F.fx.length < 420; i++) {
        const sp = 40 + Math.random() * 60, sd = (Math.random() - 0.5) * 0.35 * (1 + (1 - air) * 2);
        const cs = Math.cos(sd), sn = Math.sin(sd), dx = dir[0] * cs - dir[1] * sn, dy = dir[0] * sn + dir[1] * cs;
        F.fx.push({ k: 'smoke', x: v.x + o[0], y: v.y + o[1], vx: v.vx + dx * sp, vy: v.vy + dy * sp, life: 0, max: air > 0.02 ? 2.2 + Math.random() * 3 : 0.9, s0: p.w * 0.35, s1: p.w * (1.5 + 3 * (1 - air)), a: 0.1 + 0.3 * air });
        if (Math.random() < 0.35) F.fx.push({ k: 'glow', x: v.x + o[0], y: v.y + o[1], vx: v.vx + dx * sp * 2, vy: v.vy + dy * sp * 2, life: 0, max: 0.25, s0: p.w * 0.3, s1: p.w * 0.9, a: 0.7 });
      }
    }
    for (const q of w.vessels) if (q.dead && !q._boom && q.body === v.body) { q._boom = true; boom(F, q); }
  }
  function boom(F, q) {
    if (!F.fx) F.fx = [];
    for (let i = 0; i < 26; i++) { const a = Math.random() * 7, s = 8 + Math.random() * 90; F.fx.push({ k: 'fire', x: q.x, y: q.y, vx: q.vx + Math.cos(a) * s * 0.35, vy: q.vy + Math.sin(a) * s * 0.35, life: 0, max: 0.8 + Math.random() * 1.2, s0: 2, s1: 12 + Math.random() * 14, a: 0.8 }); }
    for (let i = 0; i < 70; i++) { const a = Math.random() * 7, s = 15 + Math.random() * 140; F.fx.push({ k: 'spark', x: q.x, y: q.y, vx: q.vx + Math.cos(a) * s, vy: q.vy + Math.sin(a) * s, life: 0, max: 0.6 + Math.random() * 1.6, s0: 0.25, s1: 0.1, a: 1 }); }
    for (let i = 0; i < 18; i++) { const a = Math.random() * 7, s = 10 + Math.random() * 60; F.fx.push({ k: 'smoke', x: q.x, y: q.y, vx: q.vx + Math.cos(a) * s * 0.4, vy: q.vy + Math.sin(a) * s * 0.4, life: 0, max: 5 + Math.random() * 4, s0: 4, s1: 24, a: 0.5 }); }
  }
  function fxUpdate(X, dt) {
    const { F, w, v } = X; if (!F.fx) return; const Bd = w.bodies[v.body], R = Bd.radius;
    for (const p of F.fx) {
      p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.k === 'smoke') { const k = Math.exp(-dt * 1.1); p.vx *= k; p.vy *= k; }
      const r = Math.hypot(p.x, p.y);
      if (r < R) { const ux = p.x / r, uy = p.y / r, vr = p.vx * ux + p.vy * uy; p.x = ux * R; p.y = uy * R; if (vr < 0) { p.vx -= vr * ux; p.vy -= vr * uy; } if (p.k === 'spark') { p.vx *= 0.6; p.vy *= 0.6; } }
    }
    F.fx = F.fx.filter(p => p.life < p.max);
  }
  function fxDraw(c, X, toS, z, d, day) {
    const F = X.F; if (!F.fx || !F.fx.length) return;
    for (const p of F.fx) {
      const t = p.life / p.max, s = toS(p.x, p.y), px = (p.s0 + (p.s1 - p.s0) * t) / z; if (px < 0.4) continue;
      if (p.k === 'smoke') { const g = 0.55 + 0.4 * day; c.fillStyle = `rgba(${200 * g | 0},${200 * g | 0},${210 * g | 0},${p.a * Math.pow(1 - t, 1.4)})`; c.beginPath(); c.arc(s[0], s[1], Math.max(px, 1.2 * d), 0, 7); c.fill(); }
    }
    c.globalCompositeOperation = 'lighter';
    for (const p of F.fx) {
      const t = p.life / p.max, s = toS(p.x, p.y), px = (p.s0 + (p.s1 - p.s0) * t) / z; if (p.k === 'smoke') continue;
      if (p.k === 'glow') { c.fillStyle = `rgba(255,${150 + 80 * (1 - t) | 0},60,${p.a * (1 - t)})`; c.beginPath(); c.arc(s[0], s[1], Math.max(px, 1.5 * d), 0, 7); c.fill(); }
      else if (p.k === 'fire') { const g = c.createRadialGradient(s[0], s[1], 0, s[0], s[1], Math.max(px, 2)); g.addColorStop(0, `rgba(255,240,180,${p.a * (1 - t)})`); g.addColorStop(0.5, `rgba(255,120,30,${p.a * 0.6 * (1 - t)})`); g.addColorStop(1, 'rgba(120,20,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(s[0], s[1], Math.max(px, 2), 0, 7); c.fill(); }
      else { c.fillStyle = `rgba(255,${190 - 120 * t | 0},70,${1 - t})`; c.fillRect(s[0], s[1], Math.max(px * 3, 2 * d), Math.max(px * 3, 2 * d)); }
    }
    c.globalCompositeOperation = 'source-over';
  }

  // ───────────── nave ─────────────
  function vessel(c, v, toS, z, camAng, active, d, X) {
    const { Sim, w, now } = X, Bd = w.bodies[v.body], alt = Math.hypot(v.x, v.y) - Bd.radius, air = clamp(Sim.densityAt(Bd, alt) / 1.2, 0, 1);
    const s = toS(v.x, v.y); c.save(); c.translate(s[0], s[1]); c.rotate(-(v.ang - camAng)); c.scale(1 / z, -1 / z);
    c.globalCompositeOperation = 'lighter';
    for (const p of v.parts) {
      if (!((p.def.type === 'engine' || p.def.type === 'srb') && p.active && v.thrustN > 0 && (p.fuel > 0 || p.def.type === 'engine'))) continue;
      const thr = p.def.type === 'srb' ? 1 : v.throttle, y0 = p.ly - p.h / 2, wide = 1 + (1 - air) * 0.9;
      const len = (1.4 + 4.2 * thr) * (0.85 + 0.3 * Math.random()) * (1 + (1 - air) * 0.8), wv = p.w * 0.36 * wide, x = p.lx;
      let g = c.createLinearGradient(0, y0, 0, y0 - len); g.addColorStop(0, 'rgba(255,255,235,.95)'); g.addColorStop(0.2, 'rgba(255,210,100,.9)'); g.addColorStop(0.6, 'rgba(255,110,30,.5)'); g.addColorStop(1, 'rgba(255,60,10,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x - wv, y0); c.quadraticCurveTo(x - wv * 0.9, y0 - len * 0.55, x, y0 - len); c.quadraticCurveTo(x + wv * 0.9, y0 - len * 0.55, x + wv, y0); c.closePath(); c.fill();
      g = c.createLinearGradient(0, y0, 0, y0 - len * 0.6); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(180,220,255,0)'); c.fillStyle = g;
      c.beginPath(); c.moveTo(x - wv * 0.4, y0); c.quadraticCurveTo(x - wv * 0.35, y0 - len * 0.3, x, y0 - len * 0.6); c.quadraticCurveTo(x + wv * 0.35, y0 - len * 0.3, x + wv * 0.4, y0); c.fill();
      g = c.createRadialGradient(x, y0, 0, x, y0, wv * 2.6); g.addColorStop(0, 'rgba(255,200,120,.55)'); g.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y0, wv * 2.6, 0, 7); c.fill();
    }
    c.globalCompositeOperation = 'source-over';
    for (const p of v.parts) {
      if (p.deployed && p.def.type === 'chute') {
        const r = clamp(Math.sqrt((p.def.chuteArea || 60) / Math.PI) * 0.9, 3, 14), cx = p.lx, cy = p.ly + p.h / 2 + r * 1.9;
        c.strokeStyle = 'rgba(230,230,230,.7)'; c.lineWidth = 0.05; for (const k of [-1, -0.5, 0.5, 1]) line(c, p.lx + k * 0.3, p.ly + p.h / 2, cx + k * r, cy, 'rgba(230,230,230,.7)', 0.05);
        for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fff4e6' : '#ff7e33'; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6); c.closePath(); c.fill(); }
        c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 0.06; c.beginPath(); c.arc(cx, cy, r, Math.PI, 0); c.stroke();
      }
      c.save(); c.translate(p.lx - p.w / 2, p.ly - p.h / 2); drawPart(c, p.def, p.w, p.h, { img: X.imgFor ? X.imgFor(p.def) : null }); c.restore();
    }
    c.restore();
    if (!active && z > 0.5) { c.fillStyle = '#fff'; c.beginPath(); c.arc(s[0], s[1], 3 * d, 0, 7); c.fill(); }
  }

  // ───────────── mundo (voo) ─────────────
  function world(c, W, H, d, X) {
    const { F, w, v, cfg, Sim, now } = X, Bd = w.bodies[v.body], z = F.zoom / d, R = Bd.radius, ah = Bd.atmo.height || 0, th = cfg.settings.theme;
    const alt = Math.hypot(v.x, v.y) - R, phi = Math.atan2(v.y, v.x), camAng = phi - Math.PI / 2, sa = cfg.settings.sunAngle || 0;
    const day = sstep(-0.2, 0.3, Math.cos(phi - sa)), cy0 = H * 0.5, cx0 = W / 2, diag = Math.hypot(W, H) * z;
    const toS = (x, y) => { const r = Sim.rot(x - v.x, y - v.y, -camAng); return [cx0 + r[0] / z, cy0 - r[1] / z]; };
    const skyC = Bd.colors.sky || '#4aa3ff', gcol = Bd.colors.ground || th.ground, g2 = Bd.colors.ground2 || shade(gcol, -0.3);
    // céu
    const f = ah ? Math.pow(clamp(alt / (ah * 0.85), 0, 1), 0.7) : 1;
    let Zc = ah ? mix(mix(skyC, '#000010', 0.25), '#010208', f) : '#010208', Hc = ah ? mix(shade(skyC, 0.55), '#010208', Math.pow(f, 1.1)) : '#010208';
    if (ah) { Zc = mix('#02030a', Zc, day); Hc = mix('#0a0c18', Hc, day); const tw = clamp(1 - Math.abs(day - 0.4) / 0.4, 0, 1) * (1 - f); Hc = mix(Hc, '#ff8a3d', tw * 0.55); Zc = mix(Zc, '#2a2250', tw * 0.25); }
    let g = c.createLinearGradient(0, 0, 0, H * 0.9); g.addColorStop(0, Zc); g.addColorStop(1, Hc); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const starA = ah ? clamp(Math.max(f * 1.1, (1 - day) * 0.9), 0, 1) : 1;
    if (starA > 0.02) {
      for (let i = 0; i < F.stars.length; i++) { const s = F.stars[i], x = (((Math.abs(s[0]) * W + camAng * W * 0.12) % W) + W) % W, y = Math.abs(s[1]) * H * 0.9; c.globalAlpha = starA * s[2] * (0.65 + 0.35 * Math.sin(now / 420 + i * 3.7)); c.fillStyle = i % 7 === 0 ? '#ffd9b0' : i % 11 === 0 ? '#b8d0ff' : '#fff'; const sz = (1 + s[2] * (i % 13 === 0 ? 2.6 : 1.3)) * d; c.fillRect(x, y, sz, sz); }
      c.globalAlpha = 1;
    }
    // sol
    const sdx = Math.cos(sa - camAng), sdy = -Math.sin(sa - camAng), sx = W / 2 + sdx * W * 0.5, sy = H * 0.5 + sdy * H * 0.8, vis = (ah ? clamp(0.25 + day, 0, 1) : 1) * (ah ? 1 - f * 0.3 : 1);
    c.globalCompositeOperation = 'lighter'; g = c.createRadialGradient(sx, sy, 0, sx, sy, H * 0.8); g.addColorStop(0, `rgba(255,225,170,${0.5 * vis})`); g.addColorStop(0.15, `rgba(255,190,110,${0.18 * vis})`); g.addColorStop(1, 'rgba(255,160,80,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(sx, sy, 0, sx, sy, H * 0.045); g.addColorStop(0, `rgba(255,255,240,${vis})`); g.addColorStop(0.7, `rgba(255,240,190,${0.9 * vis})`); g.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = g; c.beginPath(); c.arc(sx, sy, H * 0.045, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over';
    // trajetos de polígono (terreno)
    const dl = Math.min(Math.PI, 1.7 * diag / R + 0.002);
    const polyPath = (Rr, hf) => { c.beginPath(); const n = hf ? 170 : 110; for (let i = 0; i <= n; i++) { const a = phi - dl + 2 * dl * i / n, rr = Rr + (hf ? hf(a) : 0), p = toS(rr * Math.cos(a), rr * Math.sin(a)); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } if (dl >= Math.PI) c.closePath(); else { const ri = Math.max(0, R - 3 * diag); for (const a of [phi + dl, phi - dl]) { const p = toS(ri * Math.cos(a), ri * Math.sin(a)); c.lineTo(p[0], p[1]); } c.closePath(); } };
    // halo atmosférico visto do espaço
    if (ah && alt > ah * 0.2) {
      const k = clamp((alt - ah * 0.2) / (ah * 0.5), 0, 1) * (0.35 + 0.65 * day), ac = Bd.colors.atmo || '#7ec8ff';
      for (const s of [1, 0.65, 0.35]) { polyPath(R + ah * s); c.fillStyle = rgba(ac, 0.11 * k); c.fill(); }
    }
    // colinas ao fundo
    const hl = alt < (ah ? 7000 : 3500) ? clamp(1 - alt / (ah ? 7000 : 3500), 0, 1) : 0;
    if (hl > 0.01) {
      const base = ah ? Hc : '#15151a', lamMin = W * z * 0.9, L = [{ amp: Math.min(1100, R * 0.0018, H * z * 0.16), fq: 2 * Math.PI / Math.max(16000, lamMin * 1.4), col: mix(base, g2, 0.4), ph: 0 }, { amp: Math.min(520, R * 0.0009, H * z * 0.09), fq: 2 * Math.PI / Math.max(6000, lamMin * 0.7), col: mix(base, g2, 0.68), ph: 5 }];
      for (const l of L) { polyPath(R, a => l.amp * (0.5 + 0.5 * ridge(a * R * l.fq + l.ph))); c.globalAlpha = hl; c.fillStyle = l.col; c.fill(); }
      c.globalAlpha = 1;
    }
    // nuvens
    if (ah && alt < ah * 0.6) {
      const sp = Math.max(1600, diag / 28), k0 = Math.floor((phi * R - diag * 1.3) / sp), k1 = Math.ceil((phi * R + diag * 1.3) / sp), vis2 = clamp(1 - alt / (ah * 0.6), 0, 1) * (0.25 + 0.75 * day);
      for (let k = k0; k <= k1; k++) {
        if (hash(k) < 0.42) continue;
        const cAlt = (1200 + hash(k * 1.7) * 7000) * (ah / 45000), cw = 700 + hash(k * 2.3) * 2000, ang = (k * sp + (hash(k * 3.1) - 0.5) * sp * 0.8) / R, p = toS((R + cAlt) * Math.cos(ang), (R + cAlt) * Math.sin(ang)), px = cw / z;
        if (px < 3 || px > 6000 || p[0] < -px || p[0] > W + px) continue;
        for (let j = 0; j < 6; j++) { const ox = (j - 2.5) * cw * 0.2 / z, oy = -(hash(k + j) * 0.5) * cw * 0.1 / z, rx = cw * 0.26 / z * (0.8 + 0.5 * hash(k + j * 1.3)); c.fillStyle = `rgba(110,125,160,${0.2 * vis2})`; c.beginPath(); c.ellipse(p[0] + ox, p[1] + oy + rx * 0.18, rx, rx * 0.4, 0, 0, 7); c.fill(); c.fillStyle = `rgba(255,255,255,${0.55 * vis2})`; c.beginPath(); c.ellipse(p[0] + ox, p[1] + oy, rx, rx * 0.4, 0, 0, 7); c.fill(); }
      }
    }
    // chão
    polyPath(R); const sp0 = toS(R * Math.cos(phi), R * Math.sin(phi)), lit = 0.25 + 0.75 * day;
    g = c.createLinearGradient(sp0[0], sp0[1], sp0[0], sp0[1] + Math.min(H * 0.8, 9000 / z)); g.addColorStop(0, mix('#05070a', shade(gcol, 0.1), lit)); g.addColorStop(1, mix('#05070a', g2, lit)); c.fillStyle = g; c.fill();
    // linha do horizonte
    c.beginPath(); for (let i = 0; i <= 110; i++) { const a = phi - dl + 2 * dl * i / 110, p = toS(R * Math.cos(a), R * Math.sin(a)); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }
    if (ah) { c.strokeStyle = rgba(Bd.colors.atmo || '#9cf', 0.22 * (0.3 + day)); c.lineWidth = 7 * d; c.stroke(); }
    c.strokeStyle = mix(gcol, '#ffffff', 0.35 * lit); c.lineWidth = 1.6 * d; c.stroke();
    // plataforma e vegetação (só perto do ponto de lançamento do corpo raiz)
    const a0 = Math.PI / 2 + (Bd.omega || 0) * w.t;
    if (Bd.id === w.rootId && Math.abs(phi - a0) * R < 5000) {
      const p = toS(R * Math.cos(a0), R * Math.sin(a0)); c.save(); c.translate(p[0], p[1]); c.rotate(camAng - (a0 - Math.PI / 2)); c.scale(1 / z, -1 / z); const dm = 0.55 + 0.45 * day;
      if (z < 1.5) {
        const half = W * z * 0.6; for (let i = -Math.ceil(half / 3.7); i <= Math.ceil(half / 3.7); i++) { const x = i * 3.7 + (hash(i) - 0.5) * 2.5; if (Math.abs(x) < 17) continue; const hh = 0.5 + hash(i + 7) * 1.1, gg = hash(i * 1.3); c.fillStyle = mix('#2c5a2a', '#79b25f', gg * dm); c.beginPath(); c.moveTo(x - 0.25, 0); c.lineTo(x - 0.1, hh); c.lineTo(x, 0); c.moveTo(x, 0); c.lineTo(x + 0.12, hh * 1.2); c.lineTo(x + 0.3, 0); c.fill(); if (hash(i + 3) > 0.93) { c.fillStyle = mix('#555a63', '#9ea5b0', dm); c.beginPath(); c.ellipse(x, 0.25, 0.7 + hash(i) * 0.6, 0.45, 0, 0, 7); c.fill(); } }
      }
      const pg = c.createLinearGradient(0, -2.2, 0, 0); pg.addColorStop(0, mix('#05070a', '#b9bfc9', dm)); pg.addColorStop(1, mix('#05070a', '#6a7080', dm)); c.fillStyle = pg; c.fillRect(-14, -2.2, 28, 2.2); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(-14, -0.1, 28, 0.1);
      c.fillStyle = '#4d5362'; c.fillRect(-2.4, -1.2, 4.8, 1.2); const tx = -9.5, th2 = 44;
      for (const dx of [-0.9, 0.9]) line(c, tx + dx, 0, tx + dx, th2, mix('#05070a', '#8b93a6', dm), 0.22);
      for (let y = 0; y < th2; y += 3) { line(c, tx - 0.9, y, tx + 0.9, y + 3, mix('#05070a', '#6f7788', dm), 0.12); line(c, tx + 0.9, y, tx - 0.9, y + 3, mix('#05070a', '#6f7788', dm), 0.12); line(c, tx - 0.9, y, tx + 0.9, y, mix('#05070a', '#6f7788', dm), 0.12); }
      line(c, tx + 0.9, th2 - 3, -2.8, th2 - 3, mix('#05070a', '#8b93a6', dm), 0.2); line(c, tx + 0.9, 20, -2.8, 20, mix('#05070a', '#8b93a6', dm), 0.2); c.fillStyle = Math.sin(now / 400) > 0 ? '#ff3d3d' : '#661a1a'; c.beginPath(); c.arc(tx, th2 + 0.3, 0.4, 0, 7); c.fill();
      c.restore();
    }
    // partículas atrás da nave
    fxDraw(c, X, toS, z, d, day);
    // naves
    for (const q of w.vessels) if (q.body === v.body && !q.dead) vessel(c, q, toS, z, camAng, q === v, d, X);
    // reentrada e linhas de vento
    const sp = Math.hypot(v.vx, v.vy), rho = Sim.densityAt(Bd, alt), q = 0.5 * rho * sp * sp, glow = Math.max(clamp((v.T - 520) / 1500, 0, 1), clamp((q - 25000) / 90000, 0, 1));
    if (glow > 0.02 && sp > 50) {
      const vs = Sim.rot(v.vx, v.vy, -camAng), n = Math.hypot(vs[0], vs[1]) || 1, ux = vs[0] / n, uy = -vs[1] / n, sz = Math.max(4, (v.b ? Math.max(v.b.x1 - v.b.x0, v.b.y1 - v.b.y0) : 6) * 0.55), p = toS(v.x, v.y);
      c.globalCompositeOperation = 'lighter';
      const px = p[0] + ux * sz / z * 0.6, py = p[1] + uy * sz / z * 0.6; g = c.createRadialGradient(px, py, 0, px, py, sz * 2.2 / z); g.addColorStop(0, `rgba(255,235,200,${0.75 * glow})`); g.addColorStop(0.35, `rgba(255,140,50,${0.5 * glow})`); g.addColorStop(1, 'rgba(255,60,10,0)'); c.fillStyle = g; c.beginPath(); c.arc(px, py, sz * 2.2 / z, 0, 7); c.fill();
      for (let i = 0; i < 7; i++) { const off = (i - 3) * sz * 0.3 / z, len = sz * (3 + 5 * hash(i + Math.floor(now / 70))) / z; const nx = -uy, ny = ux; c.strokeStyle = `rgba(255,${150 + 60 * hash(i) | 0},60,${0.5 * glow})`; c.lineWidth = Math.max(1, sz * 0.18 / z); c.beginPath(); c.moveTo(p[0] + nx * off, p[1] + ny * off); c.lineTo(p[0] + nx * off - ux * len, p[1] + ny * off - uy * len); c.stroke(); }
      c.globalCompositeOperation = 'source-over';
    }
    if (ah && alt < ah && sp > 120 && rho > 1e-4) {
      const vs = Sim.rot(v.vx, v.vy, -camAng), n = Math.hypot(vs[0], vs[1]) || 1, ux = vs[0] / n, uy = -vs[1] / n, a = clamp(rho * sp / 600, 0, 0.35) * day;
      c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = d; c.beginPath();
      for (let i = 0; i < 22; i++) { const x = hash(i + Math.floor(now / 60) * 0.37) * W, y = hash(i * 2.1 + Math.floor(now / 60)) * H, len = clamp(sp * 0.12, 20, 160) * d; c.moveTo(x, y); c.lineTo(x - ux * len, y - uy * len); }
      c.stroke();
    }
    g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.hypot(W, H) * 0.62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.38)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  }

  // ───────────── mapa ─────────────
  function map(c, W, H, d, X) {
    const { F, w, v, cfg, Sim, now } = X, th = cfg.settings.theme, focus = w.bodies[F.focus && w.bodies[F.focus] ? F.focus : v.body];
    if (!F.mz) F.mz = Math.max(focus.radius * 4, 1) / (Math.min(W, H) / 2);
    const z = F.mz / d; F.pan = F.pan || [0, 0]; const ox = W / 2 + F.pan[0], oy = H / 2 + F.pan[1], P = (x, y) => [ox + x / z, oy - y / z], sa = cfg.settings.sunAngle || 0;
    let g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.hypot(W, H) / 1.6); g.addColorStop(0, '#0d1430'); g.addColorStop(1, '#02030a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < F.stars.length; i++) { const s = F.stars[i]; c.globalAlpha = s[2] * 0.8; c.fillStyle = '#fff'; c.fillRect(Math.abs(s[0]) * W, Math.abs(s[1]) * H, 1.6 * d, 1.6 * d); } c.globalAlpha = 1;
    const pill = (x, y, txt, col) => { c.font = `600 ${11 * d}px system-ui`; const tw = c.measureText(txt).width + 12 * d; c.fillStyle = 'rgba(8,12,28,.72)'; c.strokeStyle = rgba(col, 0.6); c.lineWidth = d; c.beginPath(); c.roundRect ? c.roundRect(x, y - 9 * d, tw, 18 * d, 9 * d) : c.rect(x, y - 9 * d, tw, 18 * d); c.fill(); c.stroke(); c.fillStyle = col; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(txt, x + 6 * d, y); };
    const ball = (b, x, y) => {
      const p = P(x, y), r = Math.max(b.radius / z, 3 * d), lx = Math.cos(sa), ly = -Math.sin(sa);
      if (b.atmo.height) { const rr = (b.radius + b.atmo.height) / z, hg = c.createRadialGradient(p[0], p[1], r * 0.9, p[0], p[1], Math.max(rr, r + 3 * d)); hg.addColorStop(0, rgba(b.colors.atmo || '#7ec8ff', 0.5)); hg.addColorStop(1, rgba(b.colors.atmo || '#7ec8ff', 0)); c.fillStyle = hg; c.beginPath(); c.arc(p[0], p[1], Math.max(rr, r + 3 * d), 0, 7); c.fill(); }
      const bg = c.createRadialGradient(p[0] + lx * r * 0.45, p[1] + ly * r * 0.45, r * 0.05, p[0], p[1], r); bg.addColorStop(0, shade(b.colors.ground || '#888', 0.35)); bg.addColorStop(0.6, b.colors.ground || '#888'); bg.addColorStop(1, shade(b.colors.ground || '#888', -0.7)); c.fillStyle = bg; c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fill();
    };
    ball(focus, 0, 0);
    for (const Cb of w.list) if (Cb.parent === focus.id) {
      const s = Sim.bodyRel(w, Cb, w.t), p = P(s.x, s.y); c.strokeStyle = 'rgba(150,170,220,.28)'; c.lineWidth = d; c.beginPath(); c.arc(P(0, 0)[0], P(0, 0)[1], Cb.orbit.a / z, 0, 7); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.22)'; c.setLineDash([3 * d, 5 * d]); c.beginPath(); c.arc(p[0], p[1], Cb.soi / z, 0, 7); c.stroke(); c.setLineDash([]); ball(Cb, s.x, s.y); pill(p[0] + 10 * d, p[1] - 12 * d, Cb.name, '#cfd8f0');
    }
    if (focus.parent) { const s = Sim.bodyRel(w, focus, w.t), p = P(-s.x, -s.y); pill(Math.min(Math.max(p[0], 8 * d), W - 90 * d), Math.min(Math.max(p[1], 20 * d), H - 20 * d), '↖ ' + w.bodies[focus.parent].name, '#7da0ff'); }
    if (v.body === focus.id) {
      const el = Sim.elements(w, v), s = el.ccw ? 1 : -1, p0 = el.a * (1 - el.e * el.e), nmax = el.bound ? Math.PI : Math.acos(clamp(-1 / el.e, -1, 1)) * 0.98;
      const path = () => { c.beginPath(); let st = false; for (let i = 0; i <= 260; i++) { const nu = -nmax + 2 * nmax * i / 260, r = p0 / (1 + el.e * Math.cos(nu)); if (r < 0 || !isFinite(r)) continue; const ang = el.argPe + s * nu, pp = P(r * Math.cos(ang), r * Math.sin(ang)); st ? c.lineTo(pp[0], pp[1]) : c.moveTo(pp[0], pp[1]); st = true; } };
      path(); c.strokeStyle = rgba(th.trail, 0.25); c.lineWidth = 7 * d; c.stroke(); path(); c.strokeStyle = th.trail; c.lineWidth = 2.2 * d; c.stroke();
      const mark = (nu, label, alt) => { const r = p0 / (1 + el.e * Math.cos(nu)), ang = el.argPe + s * nu, pp = P(r * Math.cos(ang), r * Math.sin(ang)); c.fillStyle = th.accent; c.save(); c.translate(pp[0], pp[1]); c.rotate(Math.PI / 4); c.fillRect(-4 * d, -4 * d, 8 * d, 8 * d); c.restore(); pill(pp[0] + 10 * d, pp[1] - 14 * d, label + ' ' + X.fmtD(alt), th.accent); };
      if (el.e > 1e-4) { mark(0, 'Pe', el.peAlt); if (el.bound) mark(Math.PI, 'Ap', el.apAlt); }
    }
    for (const q of w.vessels) if (!q.dead && q.body === focus.id) {
      const p = P(q.x, q.y), a = Math.atan2(q.vy, q.vx); c.save(); c.translate(p[0], p[1]); c.rotate(-a); const sz = (q === v ? 7 : 4.5) * d; c.fillStyle = q === v ? '#fff' : '#9ab'; c.strokeStyle = '#06101f'; c.lineWidth = d; c.beginPath(); c.moveTo(sz, 0); c.lineTo(-sz * 0.8, sz * 0.7); c.lineTo(-sz * 0.4, 0); c.lineTo(-sz * 0.8, -sz * 0.7); c.closePath(); c.fill(); c.stroke(); c.restore();
    }
    c.fillStyle = 'rgba(190,205,235,.85)'; c.font = `${11 * d}px system-ui`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText('Foco: ' + focus.name + ' · arraste: mover · pinça/＋－: zoom · 🗺 volta', 10 * d, H - 10 * d);
  }

  // ───────────── mostrador de atitude ─────────────
  function dial(c, S, v) {
    c.clearRect(0, 0, S, S); const r = S / 2 - 4; c.save(); c.translate(S / 2, S / 2);
    const radAng = Math.atan2(-v.x, v.y), dd = v.ang - radAng;
    c.save(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip(); c.rotate(dd);
    let g = c.createLinearGradient(0, -r, 0, 0); g.addColorStop(0, '#2d6fcc'); g.addColorStop(1, '#8ec8ff'); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, r);
    g = c.createLinearGradient(0, 0, 0, r); g.addColorStop(0, '#7a5530'); g.addColorStop(1, '#33241a'); c.fillStyle = g; c.fillRect(-r, 0, 2 * r, r);
    c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(-r, -1, 2 * r, 2); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.2; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, l = i % 3 ? 4 : 8; c.beginPath(); c.moveTo(Math.sin(a) * (r - l), -Math.cos(a) * (r - l)); c.lineTo(Math.sin(a) * r, -Math.cos(a) * r); c.stroke(); }
    c.strokeStyle = '#d6def5'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, r + 1.5, 0, 7); c.stroke();
    const mk = (th, fn) => { c.save(); c.translate(Math.sin(th) * r * 0.74, -Math.cos(th) * r * 0.74); fn(); c.restore(); };
    if (Math.hypot(v.vx, v.vy) > 1) {
      const P = Math.atan2(-v.vx, v.vy);
      mk(v.ang - P, () => { c.strokeStyle = '#5be37d'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 6, 0, 7); c.stroke(); for (const [x, y] of [[0, -6, 0, -10], [-6, 0, -10, 0], [6, 0, 10, 0]].map(a => [a[0], a[1]])) { } line(c, 0, -6, 0, -10, '#5be37d', 2); line(c, -6, 0, -10, 0, '#5be37d', 2); line(c, 6, 0, 10, 0, '#5be37d', 2); });
      mk(v.ang - P - Math.PI, () => { c.strokeStyle = '#ffb347'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 6, 0, 7); c.stroke(); line(c, -4, -4, 4, 4, '#ffb347', 2); line(c, -4, 4, 4, -4, '#ffb347', 2); });
    }
    if (v.sas === 'hold') mk(v.ang - v.holdAng, () => { c.strokeStyle = '#6fe0ff'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -7); c.lineTo(7, 0); c.lineTo(0, 7); c.lineTo(-7, 0); c.closePath(); c.stroke(); });
    c.fillStyle = '#ffcc33'; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -9); c.lineTo(7, 8); c.lineTo(0, 4); c.lineTo(-7, 8); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }

  root.OFGfx = { drawPart, buildBG, world, map, dial, emit, fxUpdate, mix, shade, rgba, hash };
})(typeof window !== 'undefined' ? window : this);
