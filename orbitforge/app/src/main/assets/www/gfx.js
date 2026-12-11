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
    g.addColorStop(0, shade(col, -0.42)); g.addColorStop(0.14, shade(col, -0.14)); g.addColorStop(0.34, shade(col, 0.16));
    g.addColorStop(0.55, col); g.addColorStop(0.82, shade(col, -0.22)); g.addColorStop(1, shade(col, -0.5)); return g;
  }
  function cylOver(c, x0, x1) {
    const g = c.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, 'rgba(0,0,0,.3)'); g.addColorStop(0.3, 'rgba(255,255,255,.1)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.36)'); return g;
  }
  const line = (c, x0, y0, x1, y1, st, lw) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.strokeStyle = st; c.lineWidth = lw; c.stroke(); };
  const rivets = (c, xs, y, r) => { c.fillStyle = 'rgba(0,0,0,.4)'; for (const x of xs) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.fillStyle = 'rgba(255,255,255,.25)'; for (const x of xs) { c.beginPath(); c.arc(x - r * 0.3, y + r * 0.3, r * 0.45, 0, 7); c.fill(); } };

  /** peça girada k quartos de volta (anti-horário); caixa resultante w'×h' com origem no canto inferior esquerdo */
  function drawPartR(c, def, k, o) {
    k = ((k || 0) % 4 + 4) % 4; if (!k) return drawPart(c, def, def.w, def.h, o);
    const W = k % 2 ? def.h : def.w, H = k % 2 ? def.w : def.h;
    c.save(); c.translate(W / 2, H / 2); c.rotate(k * Math.PI / 2); c.translate(-def.w / 2, -def.h / 2); drawPart(c, def, def.w, def.h, o); c.restore();
  }
  /** desenha a peça em metros, origem no canto inferior esquerdo, y para cima */
  function drawPart(c, def, w, h, o) {
    o = o || {}; const col = def.color || '#aab', OL = 'rgba(8,12,24,.62)', t = def.type, sh = def.shape || 'rect';
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = 0.045; c.strokeStyle = OL;
    if (o.img) { c.save(); c.scale(1, -1); c.drawImage(o.img, 0, -h, w, h); c.restore(); c.restore(); return; }
    if (t === 'engine') {
      const hb = h * 0.64, tw = w * 0.7, bx0 = (w - tw) / 2;
      c.beginPath(); c.moveTo(bx0, hb); c.lineTo(bx0 + tw, hb); c.lineTo(w * 0.97, 0); c.lineTo(w * 0.03, 0); c.closePath();
      c.fillStyle = cyl(c, 0, w, shade(col, -0.05)); c.fill(); c.fillStyle = cylOver(c, 0, w); c.fill(); c.stroke();
      for (const y of [hb * 0.3, hb * 0.62]) { const xl = w * 0.03 + (bx0 - w * 0.03) * (y / hb); line(c, xl, y, w - xl, y, 'rgba(0,0,0,.4)', 0.04); line(c, xl, y + 0.04, w - xl, y + 0.04, 'rgba(255,255,255,.22)', 0.025); }
      c.save(); c.beginPath(); c.moveTo(bx0, hb); c.lineTo(bx0 + tw, hb); c.lineTo(w * 0.97, 0); c.lineTo(w * 0.03, 0); c.closePath(); c.clip(); const sg = c.createLinearGradient(0, 0, 0, hb); sg.addColorStop(0, 'rgba(18,12,8,.7)'); sg.addColorStop(0.45, 'rgba(70,48,30,.35)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sg; c.fillRect(0, 0, w, hb); c.restore();
      const g = c.createRadialGradient(w / 2, 0.02, 0.05, w / 2, 0.02, w * 0.46); g.addColorStop(0, '#2a1d17'); g.addColorStop(1, '#08090c');
      c.fillStyle = g; c.beginPath(); c.ellipse(w / 2, 0.03, w * 0.45, h * 0.07, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 0.03; c.stroke(); c.strokeStyle = OL; c.lineWidth = 0.045;
      c.fillStyle = cyl(c, 0, w, shade(col, -0.18)); c.fillRect(0, hb - 0.02, w, h - hb + 0.02); c.strokeRect(0, hb - 0.02, w, h - hb + 0.02);
      c.fillStyle = shade(col, 0.35); c.fillRect(w * 0.22, hb + 0.03, w * 0.1, (h - hb) * 0.65); c.fillRect(w * 0.68, hb + 0.03, w * 0.1, (h - hb) * 0.65);
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, h - 0.1, w, 0.1);
    } else if (t === 'srb') {
      c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, h * 0.84); c.quadraticCurveTo(w, h * 0.99, w / 2, h); c.quadraticCurveTo(0, h * 0.99, 0, h * 0.84); c.closePath();
      c.fillStyle = cyl(c, 0, w, col); c.fill(); c.stroke();
      c.fillStyle = 'rgba(20,20,30,.55)'; c.fillRect(0, h * 0.3, w, h * 0.04); c.fillRect(0, h * 0.62, w, h * 0.04);
      c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(0, h * 0.38, w, h * 0.12);
      c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, 0, w, h * 0.07); c.fillStyle = cylOver(c, 0, w); c.fillRect(0, 0, w, h * 0.84);
    } else if (t === 'fin') {
      const col = def.color || '#8b93a3'; c.beginPath(); c.moveTo(0.02 * w, 0); c.lineTo(0.98 * w, 0); c.lineTo(0.98 * w, h * 0.62); c.lineTo(0.5 * w, h); c.lineTo(0.02 * w, h * 0.62); c.closePath();
      c.fillStyle = col; c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(0.02 * w, 0, w * 0.46, h * 0.62); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(w * 0.5, 0, w * 0.48, h * 0.62);
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.03; c.beginPath(); c.moveTo(w * 0.5, h * 0.05); c.lineTo(w * 0.5, h * 0.9); c.stroke();
    } else if (t === 'rcs') {
      c.fillStyle = cyl(c, 0, w, col); c.fillRect(w * 0.18, h * 0.2, w * 0.64, h * 0.6); c.strokeRect(w * 0.18, h * 0.2, w * 0.64, h * 0.6);
      for (const sd of [0, 1]) { const x0 = sd ? w * 0.82 : w * 0.18, dx = sd ? 1 : -1; c.beginPath(); c.moveTo(x0, h * 0.34); c.lineTo(x0 + dx * w * 0.18, h * 0.22); c.lineTo(x0 + dx * w * 0.18, h * 0.78); c.lineTo(x0, h * 0.66); c.closePath(); c.fillStyle = '#2b2f38'; c.fill(); c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(w * 0.3, h * 0.3, w * 0.4, h * 0.08); c.fillStyle = cylOver(c, w * 0.18, w * 0.64); c.fillRect(w * 0.18, h * 0.2, w * 0.64, h * 0.6);
    } else if (t === 'decoupler' && def.port) {
      c.fillStyle = cyl(c, 0, w, shade(col, 0.05)); c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(20,24,32,.75)'; c.fillRect(w * 0.12, h * 0.34, w * 0.76, h * 0.32);
      c.fillStyle = 'rgba(111,191,115,.85)'; c.fillRect(w * 0.44, h * 0.42, w * 0.12, h * 0.16);
      line(c, 0, h * 0.12, w, h * 0.12, 'rgba(255,255,255,.4)', 0.03); line(c, 0, h * 0.88, w, h * 0.88, 'rgba(0,0,0,.5)', 0.03);
      c.fillStyle = cylOver(c, 0, w); c.fillRect(0, 0, w, h); c.strokeRect(0, 0, w, h);
    } else if (t === 'decoupler') {
      c.fillStyle = cyl(c, 0, w, shade(col, 0.02)); c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(0,0,0,.42)'; c.fillRect(0, h * 0.38, w, h * 0.24); c.fillStyle = 'rgba(217,164,65,.65)'; c.fillRect(0, h * 0.46, w, h * 0.06);
      rivets(c, [w * 0.1, w * 0.26, w * 0.42, w * 0.58, w * 0.74, w * 0.9], h * 0.2, 0.035); rivets(c, [w * 0.1, w * 0.26, w * 0.42, w * 0.58, w * 0.74, w * 0.9], h * 0.8, 0.035);
      c.fillStyle = cylOver(c, 0, w); c.fillRect(0, 0, w, h); c.strokeRect(0, 0, w, h);
      line(c, 0, h * 0.38, w, h * 0.38, 'rgba(0,0,0,.6)', 0.03); line(c, 0, h * 0.62, w, h * 0.62, 'rgba(0,0,0,.6)', 0.03);
    } else if (t === 'pod') {
      c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, h * 0.38); c.quadraticCurveTo(w * 0.98, h * 0.72, w * 0.7, h * 0.92); c.quadraticCurveTo(w * 0.5, h * 1.02, w * 0.3, h * 0.92); c.quadraticCurveTo(w * 0.02, h * 0.72, 0, h * 0.38); c.closePath();
      c.fillStyle = cyl(c, 0, w, col); c.fill(); c.fillStyle = cylOver(c, 0, w); c.fill(); c.stroke();
      c.save(); c.clip(); c.fillStyle = '#26221f'; c.fillRect(0, 0, w, h * 0.1); c.fillStyle = cylOver(c, 0, w); c.fillRect(0, 0, w, h * 0.1); c.restore();
      line(c, 0, h * 0.1, w, h * 0.1, 'rgba(0,0,0,.55)', 0.03); line(c, w * 0.03, h * 0.26, w * 0.97, h * 0.26, 'rgba(0,0,0,.28)', 0.03);
      const cx = w / 2, cy = h * 0.58, r = Math.min(w, h) * 0.15, g = c.createLinearGradient(cx - r, cy + r, cx + r, cy - r); g.addColorStop(0, '#0b141f'); g.addColorStop(0.6, '#1c3048'); g.addColorStop(1, '#3d5a78'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
      c.strokeStyle = '#4a515c'; c.lineWidth = 0.06; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 0.025; c.beginPath(); c.arc(cx, cy, r * 0.68, 3.4, 4.5); c.stroke();
    } else if (t === 'tank' || (t === 'aero' && sh === 'rect')) {
      c.fillStyle = cyl(c, 0, w, col); c.fillRect(0, 0, w, h);
      const cap = Math.min(0.15, h * 0.08); c.fillStyle = 'rgba(0,0,0,.26)'; c.fillRect(0, 0, w, cap); c.fillRect(0, h - cap, w, cap);
      line(c, 0, cap, w, cap, 'rgba(255,255,255,.3)', 0.02); line(c, 0, h - cap, w, h - cap, 'rgba(0,0,0,.4)', 0.025);
      for (let y = 2; y < h - 0.05; y += 2) { line(c, 0, y, w, y, 'rgba(0,0,0,.38)', 0.03); line(c, 0, y + 0.035, w, y + 0.035, 'rgba(255,255,255,.22)', 0.02); }
      if (h >= 3) { c.fillStyle = def.band ? cyl(c, 0, w, def.band) : 'rgba(18,20,24,.78)'; c.fillRect(0, h * 0.5, w, 0.12); c.fillRect(0, h * 0.5 + 0.2, w, 0.05); c.fillStyle = 'rgba(18,20,24,.5)'; c.fillRect(w * 0.3, h * 0.5 - 0.5, w * 0.4, 0.14); }
      rivets(c, [w * 0.12, w * 0.4, w * 0.62, w * 0.88], cap / 2, 0.03); rivets(c, [w * 0.12, w * 0.4, w * 0.62, w * 0.88], h - cap / 2, 0.03);
      c.strokeRect(0, 0, w, h);
    } else if (t === 'solar') {
      c.fillStyle = '#7d838d'; c.fillRect(0, 0, w, h);
      const m = Math.min(0.05, h * 0.1), g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, shade(col, -0.05)); g.addColorStop(0.5, shade(col, -0.35)); g.addColorStop(1, shade(col, -0.6));
      c.fillStyle = g; c.fillRect(m, m, w - 2 * m, h - 2 * m);
      c.strokeStyle = 'rgba(150,175,215,.3)'; c.lineWidth = 0.018; for (let x = 0.5; x < w; x += 0.5) { c.beginPath(); c.moveTo(x, m); c.lineTo(x, h - m); c.stroke(); } line(c, m, h / 2, w - m, h / 2, 'rgba(190,215,255,.3)', 0.02);
      c.fillStyle = 'rgba(255,255,255,.06)'; c.beginPath(); c.moveTo(m, m); c.lineTo(w * 0.55, m); c.lineTo(m, h - m); c.fill();
      c.strokeStyle = OL; c.lineWidth = 0.045; c.strokeRect(0, 0, w, h);
    } else if (t === 'battery' && def.genW) {
      c.fillStyle = cyl(c, 0, w, col); c.fillRect(w * 0.16, h * 0.12, w * 0.68, h * 0.76); c.strokeRect(w * 0.16, h * 0.12, w * 0.68, h * 0.76);
      for (let k = 0; k < 4; k++) { const y = h * (0.2 + k * 0.17); c.fillStyle = 'rgba(30,32,12,.75)'; c.fillRect(0, y, w, h * 0.07); c.strokeRect(0, y, w, h * 0.07); }
      c.fillStyle = 'rgba(255,225,80,.9)'; c.beginPath(); c.arc(w / 2, h * 0.5, Math.min(w, h) * 0.09, 0, 7); c.fill(); c.fillStyle = cylOver(c, w * 0.16, w * 0.68); c.fillRect(w * 0.16, h * 0.12, w * 0.68, h * 0.76);
    } else if (t === 'battery') {
      c.fillStyle = cyl(c, 0, w, col); c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(0, 0, w, h * 0.12); c.fillRect(0, h * 0.88, w, h * 0.12);
      c.fillStyle = 'rgba(15,18,22,.7)'; c.fillRect(w * 0.18, h * 0.3, w * 0.64, h * 0.4); c.fillStyle = 'rgba(111,191,115,.9)'; c.fillRect(w * 0.24, h * 0.42, w * 0.18, h * 0.16); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(w * 0.5, h * 0.4, w * 0.26, 0.04); c.fillRect(w * 0.5, h * 0.56, w * 0.2, 0.04);
      c.fillStyle = cylOver(c, 0, w); c.fillRect(0, 0, w, h); c.strokeRect(0, 0, w, h);
    } else if (t === 'chute') {
      c.beginPath(); c.moveTo(0.05, 0); c.lineTo(w - 0.05, 0); c.lineTo(w, h * 0.7); c.quadraticCurveTo(w * 0.5, h * 1.15, 0, h * 0.7); c.closePath();
      c.fillStyle = cyl(c, 0, w, col); c.fill(); c.fillStyle = cylOver(c, 0, w); c.fill(); c.stroke();
      c.fillStyle = '#b8652f'; c.fillRect(0, h * 0.3, w, h * 0.14); line(c, w * 0.5, h * 0.1, w * 0.5, h * 0.95, 'rgba(0,0,0,.35)', 0.03);
    } else if (t === 'leg') {
      c.fillStyle = cyl(c, 0, w, shade(col, -0.2)); c.fillRect(0, h * 0.84, w, h * 0.16); c.strokeRect(0, h * 0.84, w, h * 0.16);
      c.fillStyle = cyl(c, w * 0.3, w * 0.7, col); c.fillRect(w * 0.3, h * 0.12, w * 0.4, h * 0.74); c.strokeRect(w * 0.3, h * 0.12, w * 0.4, h * 0.74);
      c.fillStyle = cyl(c, w * 0.38, w * 0.62, shade(col, 0.25)); c.fillRect(w * 0.38, h * 0.12, w * 0.24, h * 0.34);
      c.fillStyle = cyl(c, 0, w, shade(col, -0.35)); c.beginPath(); c.moveTo(w * 0.05, 0); c.lineTo(w * 0.95, 0); c.lineTo(w * 0.8, h * 0.13); c.lineTo(w * 0.2, h * 0.13); c.closePath(); c.fill(); c.stroke();
    } else if (t === 'shield') {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1b1613'); g.addColorStop(1, shade(col, -0.1)); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 0.03; for (let x = -h; x < w + h; x += 0.4) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + h, h); c.stroke(); } c.restore();
      c.fillStyle = cylOver(c, 0, w); c.fillRect(0, 0, w, h); c.strokeRect(0, 0, w, h);
    } else {
      c.beginPath();
      if (sh === 'cone') { c.moveTo(0, 0); c.lineTo(w, 0); c.quadraticCurveTo(w * 0.93, h * 0.55, w * 0.58, h); c.lineTo(w * 0.42, h); c.quadraticCurveTo(w * 0.07, h * 0.55, 0, 0); }
      else if (sh === 'ogive') { c.moveTo(0, 0); c.lineTo(w, 0); c.bezierCurveTo(w, h * 0.45, w * 0.78, h * 0.8, w * 0.5, h); c.bezierCurveTo(w * 0.22, h * 0.8, 0, h * 0.45, 0, 0); }
      else if (sh === 'taper') { c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w * 0.75, h); c.lineTo(w * 0.25, h); }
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
    let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#090d13'); g.addColorStop(1, '#101822'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const cell = B.cell, oy = B.oy, ox = B.ox;
    c.lineWidth = 1; c.beginPath(); c.strokeStyle = 'rgba(120,150,190,.07)';
    for (let x = ox % cell; x < W; x += cell) { c.moveTo(x, 0); c.lineTo(x, oy); } for (let y = oy % cell; y < oy; y += cell) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
    c.beginPath(); c.strokeStyle = 'rgba(120,150,190,.16)';
    for (let k = Math.floor(-ox / (cell * 5)); ox + k * cell * 5 < W; k++) { const x = ox + k * cell * 5; c.moveTo(x, 0); c.lineTo(x, oy); } for (let k = 0; oy - k * cell * 5 > 0; k++) { const y = oy - k * cell * 5; c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
    c.strokeStyle = 'rgba(217,164,65,.45)'; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(ox, 0); c.lineTo(ox, oy); c.stroke(); c.setLineDash([]);
    c.font = '10px ui-monospace,Menlo,monospace'; c.fillStyle = 'rgba(140,160,185,.65)'; c.textAlign = 'left'; c.textBaseline = 'middle';
    for (let k = 1; oy - k * cell * 5 > 12; k++) c.fillText(k * 5 + ' m', 6, oy - k * cell * 5 - 8);
    g = c.createLinearGradient(0, oy, 0, H); g.addColorStop(0, '#171f28'); g.addColorStop(1, '#0c1117'); c.fillStyle = g; c.fillRect(0, oy, W, H - oy);
    c.strokeStyle = 'rgba(120,150,190,.09)'; c.beginPath(); for (let x = -H; x < W; x += 14) { c.moveTo(x, H); c.lineTo(x + (H - oy), oy); } c.stroke();
    c.strokeStyle = '#4a586a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, oy); c.lineTo(W, oy); c.stroke();
    c.save(); c.translate(ox, oy); c.scale(cell, -cell);
    c.fillStyle = '#2a323c'; c.fillRect(-7, -1.6, 14, 1.6); c.fillStyle = '#3c4654'; c.fillRect(-7, -0.1, 14, 0.1); c.strokeStyle = '#566478'; c.lineWidth = 0.05; c.strokeRect(-7, -1.6, 14, 1.6);
    c.fillStyle = '#1b2128'; c.fillRect(-1.6, -0.9, 3.2, 0.9);
    const tx = -5.2, th2 = 20; c.strokeStyle = '#566478'; c.lineWidth = 0.07;
    line(c, tx - 0.7, 0, tx - 0.7, th2, '#566478', 0.07); line(c, tx + 0.7, 0, tx + 0.7, th2, '#566478', 0.07);
    for (let y = 0; y < th2; y += 1.6) { line(c, tx - 0.7, y, tx + 0.7, y + 1.6, '#3f4b5c', 0.04); line(c, tx + 0.7, y, tx - 0.7, y + 1.6, '#3f4b5c', 0.04); line(c, tx - 0.7, y, tx + 0.7, y, '#3f4b5c', 0.04); }
    line(c, tx + 0.7, th2 - 1.4, -2.7, th2 - 1.4, '#566478', 0.07); c.fillStyle = Math.sin(now / 500) > 0 ? '#d9534f' : '#4a2220'; c.beginPath(); c.arc(tx, th2 + 0.15, 0.18, 0, 7); c.fill();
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
      const thr = p.def.type === 'srb' ? 1 : v.throttle, rk = p.rotK || 0, ex = rk === 1 ? 1 : rk === 3 ? -1 : 0, ey = rk === 0 ? -1 : rk === 2 ? 1 : 0, hh = (rk % 2 ? p.w : p.h) / 2 + 0.1, o = Sim.rot(p.lx + ex * hh, p.ly + ey * hh, v.ang), dir = Sim.rot(ex, ey, v.ang);
      const n = Math.floor(dt * 90 * thr + Math.random());
      for (let i = 0; i < n && F.fx.length < 420; i++) {
        const sp = 40 + Math.random() * 60, sd = (Math.random() - 0.5) * 0.35 * (1 + (1 - air) * 2);
        const cs = Math.cos(sd), sn = Math.sin(sd), dx = dir[0] * cs - dir[1] * sn, dy = dir[0] * sn + dir[1] * cs;
        F.fx.push({ k: 'smoke', x: v.x + o[0], y: v.y + o[1], vx: v.vx + dx * sp, vy: v.vy + dy * sp, life: 0, max: air > 0.02 ? 2.2 + Math.random() * 3 : 0.9, s0: p.def.w * 0.5, s1: p.def.w * (2.6 + 3 * (1 - air)), a: 0.05 + 0.15 * air });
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
      const rr0 = Math.hypot(p.x, p.y), inAir = Bd.atmo && Bd.atmo.height && rr0 < R + Bd.atmo.height, wx = inAir ? -Bd.omega * p.y : 0, wy = inAir ? Bd.omega * p.x : 0; // o ar gira junto com o planeta
      if (p.k === 'smoke') { const k = Math.exp(-dt * 1.1); p.vx = wx + (p.vx - wx) * k; p.vy = wy + (p.vy - wy) * k; }
      const r = Math.hypot(p.x, p.y);
      if (r < R) { const ux = p.x / r, uy = p.y / r, vr = p.vx * ux + p.vy * uy; p.x = ux * R; p.y = uy * R; if (vr < 0) { p.vx -= vr * ux; p.vy -= vr * uy; } if (Bd.omega) { p.vx = p.vx * 0.5 - Bd.omega * p.y * 0.5; p.vy = p.vy * 0.5 + Bd.omega * p.x * 0.5; } if (p.k === 'spark') { p.vx *= 0.6; p.vy *= 0.6; } }
    }
    F.fx = F.fx.filter(p => p.life < p.max);
  }
  function fxDraw(c, X, toS, z, d, day) {
    const F = X.F; if (!F.fx || !F.fx.length) return;
    for (const p of F.fx) {
      const t = p.life / p.max, s = toS(p.x, p.y), px = (p.s0 + (p.s1 - p.s0) * t) / z; if (px < 0.4) continue;
      if (p.k === 'smoke') { const g = 0.55 + 0.4 * day; c.fillStyle = `rgba(${178 * g | 0},${178 * g | 0},${184 * g | 0},${p.a * Math.pow(1 - t, 1.5)})`; c.beginPath(); c.arc(s[0], s[1], Math.max(px, 1.2 * d), 0, 7); c.fill(); }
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
      c.save(); c.translate(p.lx, p.ly); c.rotate((p.rotK || 0) * Math.PI / 2);
      const thr = p.def.type === 'srb' ? 1 : v.throttle, y0 = -p.def.h / 2, wide = 1 + (1 - air) * 0.9;
      const len = (1.4 + 4.2 * thr) * (0.85 + 0.3 * Math.random()) * (1 + (1 - air) * 0.8), wv = p.def.w * 0.36 * wide, x = 0;
      let g = c.createLinearGradient(0, y0, 0, y0 - len); g.addColorStop(0, 'rgba(255,246,222,.9)'); g.addColorStop(0.25, 'rgba(255,198,112,.75)'); g.addColorStop(0.6, 'rgba(232,120,52,.34)'); g.addColorStop(1, 'rgba(190,70,24,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x - wv, y0); c.quadraticCurveTo(x - wv * 0.9, y0 - len * 0.55, x, y0 - len); c.quadraticCurveTo(x + wv * 0.9, y0 - len * 0.55, x + wv, y0); c.closePath(); c.fill();
      g = c.createLinearGradient(0, y0, 0, y0 - len * 0.6); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(180,220,255,0)'); c.fillStyle = g;
      c.beginPath(); c.moveTo(x - wv * 0.4, y0); c.quadraticCurveTo(x - wv * 0.35, y0 - len * 0.3, x, y0 - len * 0.6); c.quadraticCurveTo(x + wv * 0.35, y0 - len * 0.3, x + wv * 0.4, y0); c.fill();
      g = c.createRadialGradient(x, y0, 0, x, y0, wv * 2.6); g.addColorStop(0, 'rgba(255,205,130,.28)'); g.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y0, wv * 2.6, 0, 7); c.fill();
      c.restore();
    }
    c.globalCompositeOperation = 'source-over';
    for (const p of v.parts) {
      if (p.deployed && p.def.type === 'chute') {
        const r = clamp(Math.sqrt((p.def.chuteArea || 60) / Math.PI) * 0.9, 3, 14), cx = p.lx, cy = p.ly + p.h / 2 + r * 1.9;
        c.strokeStyle = 'rgba(230,230,230,.7)'; c.lineWidth = 0.05; for (const k of [-1, -0.5, 0.5, 1]) line(c, p.lx + k * 0.3, p.ly + p.h / 2, cx + k * r, cy, 'rgba(230,230,230,.7)', 0.05);
        for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fff4e6' : '#ff7e33'; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6); c.closePath(); c.fill(); }
        c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 0.06; c.beginPath(); c.arc(cx, cy, r, Math.PI, 0); c.stroke();
      }
      c.save(); c.translate(p.lx - p.w / 2, p.ly - p.h / 2); drawPartR(c, p.def, p.rotK, { img: X.imgFor ? X.imgFor(p.def) : null }); c.restore();
    }
    c.restore();
    if (!active && z > 0.5) { c.fillStyle = '#fff'; c.beginPath(); c.arc(s[0], s[1], 3 * d, 0, 7); c.fill(); }
  }

  // ───────────── trajetória prevista (órbita kepleriana, sem arrasto) ─────────────
  function pathLine(c, X, toS, d, diag, R, th) {
    const { w, v, Sim } = X, el = Sim.elements(w, v);
    if (!isFinite(el.a) || !isFinite(el.e) || Math.abs(el.e - 1) < 1e-4) return;
    const s = el.ccw ? 1 : -1, p0 = el.a * (1 - el.e * el.e); if (!(p0 > 0)) return;
    let nu0 = s * (Math.atan2(v.y, v.x) - el.argPe); nu0 = Math.atan2(Math.sin(nu0), Math.cos(nu0));
    const numax = el.bound ? Infinity : Math.acos(clamp(-1 / el.e, -1, 1)) * 0.995, span = clamp(diag * 1.5 / Math.max(el.r, 1), 0.01, Math.PI);
    let hit = null;
    const run = (from, to, n, alpha, dash) => {
      c.beginPath(); c.setLineDash(dash); c.strokeStyle = rgba(th.accent, alpha); c.lineWidth = 1.6 * d; let st = false, h = null;
      for (let i = 0; i <= n; i++) {
        const nu = from + (to - from) * i / n; if (Math.abs(nu) > numax) break; const r = p0 / (1 + el.e * Math.cos(nu)); if (!(r > 0)) break; const a = el.argPe + s * nu;
        if (r < R) { const q = toS(R * Math.cos(a), R * Math.sin(a)); st ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); h = q; break; }
        const q = toS(r * Math.cos(a), r * Math.sin(a)); st ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); st = true;
      }
      c.stroke(); c.setLineDash([]); return h;
    };
    const full = el.bound && span >= Math.PI * 0.98;
    hit = run(nu0, nu0 + (full ? 2 * Math.PI : span), full ? 420 : 200, 0.8, [9 * d, 7 * d]);
    if (!full) run(nu0, nu0 - span, 120, 0.2, [3 * d, 8 * d]);
    if (hit) { c.strokeStyle = th.bad; c.lineWidth = 2 * d; c.beginPath(); c.moveTo(hit[0] - 6 * d, hit[1] - 6 * d); c.lineTo(hit[0] + 6 * d, hit[1] + 6 * d); c.moveTo(hit[0] + 6 * d, hit[1] - 6 * d); c.lineTo(hit[0] - 6 * d, hit[1] + 6 * d); c.stroke(); }
  }

  // ───────────── mundo (voo) ─────────────
  /** clima: longos períodos normais (limpo) e, de vez em quando, nublado ou chuva; muda devagar com o tempo do mundo */
  function weatherAt(t) {
    const SL = 900, s = Math.floor(t / SL), f = t / SL - s;
    const kindOf = n => { if (n <= 0) return 0; const h = hash(n * 7.13 + 3.1); return h < 0.6 ? 0 : h < 0.82 ? 1 : 2; }; // 0 limpo, 1 nublado, 2 chuva
    const cl = [0.3, 1, 1.15], ov = [0, 0.55, 0.85];
    const a = kindOf(s), b = kindOf(s + 1), m = sstep(0.82, 1, f);
    const rainA = a === 2 ? Math.sin(Math.PI * Math.min(1, f * 1.0)) : 0, rainB = b === 2 ? 0 : 0;
    const mix2 = (x, y) => x + (y - x) * m;
    const rain = a === 2 ? clamp(Math.sin(Math.PI * f) * 1.6, 0, 1) * (1 - m) : 0;
    return { kind: a, cloud: mix2(cl[a], cl[b]), over: mix2(ov[a], ov[b]), rain: rain, name: ['Limpo', 'Nublado', 'Chuva'][a] };
  }
  function world(c, W, H, d, X) {
    const { F, w, v, cfg, Sim, now } = X, Bd = w.bodies[v.body], z = F.zoom / d, R = Bd.radius, ah = Bd.atmo.height || 0, th = cfg.settings.theme;
    const alt = Math.hypot(v.x, v.y) - R, phi = Math.atan2(v.y, v.x), camAng = phi - Math.PI / 2, sa = cfg.settings.sunAngle || 0;
    const day = sstep(-0.2, 0.3, Math.cos(phi - sa)), cy0 = H * 0.5, cx0 = W / 2, diag = Math.hypot(W, H) * z;
    const toS = (x, y) => { const r = Sim.rot(x - v.x, y - v.y, -camAng); return [cx0 + r[0] / z, cy0 - r[1] / z]; };
    const skyC = Bd.colors.sky || '#4aa3ff', gcol = Bd.colors.ground || th.ground, g2 = Bd.colors.ground2 || shade(gcol, -0.3);
    // céu: a cor depende da ALTITUDE de cada ponto da tela (afastar o zoom no chão mostra o céu escurecendo até o espaço)
    const fAt = a => ah ? Math.pow(clamp(a / (ah * 0.85), 0, 1), 0.7) : 1;
    const f = fAt(alt), fTop = fAt(alt + cy0 * z);
    const skyAt = (a, rel) => {
      const fa = fAt(a);
      let Zc = ah ? mix(mix(skyC, '#000010', 0.25), '#010208', fa) : '#010208', Hc = ah ? mix(shade(skyC, 0.55), '#010208', Math.pow(fa, 1.1)) : '#010208';
      if (ah) { Zc = mix('#02030a', Zc, day); Hc = mix('#0a0c18', Hc, day); const tw = clamp(1 - Math.abs(day - 0.4) / 0.4, 0, 1) * (1 - fa); Hc = mix(Hc, '#ff8a3d', tw * 0.55); Zc = mix(Zc, '#2a2250', tw * 0.25); }
      return mix(Zc, Hc, clamp(rel, 0, 1));
    };
    let Hc = skyAt(alt, 1), Zc = skyAt(alt + cy0 * z, 0);
    let g;
    const pc = toS(0, 0), Rpx = R / z;
    if (ah && Rpx < 4e4) { // vista afastada: espaço + atmosfera CIRCULAR em volta do planeta
      c.fillStyle = '#010208'; c.fillRect(0, 0, W, H);
      const r0 = Rpx, r1 = (R + ah) / z;
      g = c.createRadialGradient(pc[0], pc[1], r0, pc[0], pc[1], r1);
      for (let k = 0; k <= 12; k++) { const t = k / 12, a = ah * t, fa = fAt(a), col = skyAt(a, 0.55 + 0.45 * (1 - t)), al = Math.pow(1 - t, 0.8) * (0.35 + 0.65 * day) + (1 - day) * 0.0; g.addColorStop(t, rgba(col, clamp(al, 0, 1))); }
      c.fillStyle = g; c.beginPath(); c.arc(pc[0], pc[1], r1, 0, 7); c.fill();
      // brilho suave logo acima do limbo
      g = c.createRadialGradient(pc[0], pc[1], r0 * 0.995, pc[0], pc[1], r0 + Math.max(4, (r1 - r0) * 0.25)); g.addColorStop(0, rgba(Bd.colors.atmo || '#8fb0d4', 0.35 * (0.3 + 0.7 * day))); g.addColorStop(1, rgba(Bd.colors.atmo || '#8fb0d4', 0));
      c.fillStyle = g; c.beginPath(); c.arc(pc[0], pc[1], r0 + Math.max(4, (r1 - r0) * 0.25), 0, 7); c.fill();
    } else {
    g = c.createLinearGradient(0, 0, 0, H * 0.9);
    for (let k = 0; k <= 10; k++) { const t = k / 10, y = t * H * 0.9, a = Math.max(0, alt + (cy0 - y) * z); g.addColorStop(t, skyAt(a, t)); }
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    const WX = ah ? weatherAt(w.t) : { kind: 0, cloud: 0.3, over: 0, rain: 0 }; F.wx = WX;
    const starA = ah ? clamp(Math.max(fTop * 1.1, (1 - day) * 0.9), 0, 1) * (1 - 0.8 * WX.over * (1 - f)) : 1;
    if (starA > 0.02) {
      for (let i = 0; i < F.stars.length; i++) { const s = F.stars[i], x = (((Math.abs(s[0]) * W + camAng * W * 0.12) % W) + W) % W, y = Math.abs(s[1]) * H * 0.9; c.globalAlpha = starA * s[2] * (0.65 + 0.35 * Math.sin(now / 420 + i * 3.7)); c.fillStyle = i % 7 === 0 ? '#ffd9b0' : i % 11 === 0 ? '#b8d0ff' : '#fff'; const sz = (1 + s[2] * (i % 13 === 0 ? 2.6 : 1.3)) * d; c.fillRect(x, y, sz, sz); }
      c.globalAlpha = 1;
    }
    // sol
    const sdx = Math.cos(sa - camAng), sdy = -Math.sin(sa - camAng), sx = W / 2 + sdx * W * 0.5, sy = H * 0.5 + sdy * H * 0.8, vis = (ah ? clamp(0.25 + day, 0, 1) : 1) * (ah ? 1 - f * 0.3 : 1);
    c.globalCompositeOperation = 'lighter'; g = c.createRadialGradient(sx, sy, 0, sx, sy, H * 0.8); g.addColorStop(0, `rgba(255,225,170,${0.3 * vis})`); g.addColorStop(0.15, `rgba(255,200,130,${0.1 * vis})`); g.addColorStop(1, 'rgba(255,160,80,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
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
    // nuvens (camadas finas e suaves)
    if (ah && alt < ah * 0.6) {
      const sp = Math.max(1400, diag / 26), k0 = Math.floor((phi * R - diag * 1.3) / sp), k1 = Math.ceil((phi * R + diag * 1.3) / sp), vis2 = clamp(1 - alt / (ah * 0.6), 0, 1) * (0.2 + 0.8 * day) * (0.55 + 0.45 * WX.cloud);
      for (let k = k0; k <= k1; k++) {
        if (hash(k) < 0.78 - 0.55 * Math.min(1, WX.cloud)) continue;
        const cAlt = (1500 + hash(k * 1.7) * 6500) * (ah / 45000), cw = 900 + hash(k * 2.3) * 2600, ang = (k * sp + (hash(k * 3.1) - 0.5) * sp * 0.8) / R, p = toS((R + cAlt) * Math.cos(ang), (R + cAlt) * Math.sin(ang)), px = cw / z;
        if (px < 3 || px > 9000 || p[0] < -px || p[0] > W + px) continue;
        for (let j = 0; j < 7; j++) {
          const ox = (j - 3) * cw * 0.15 / z + (hash(k + j * 0.7) - 0.5) * cw * 0.1 / z, oy = -(hash(k + j) * 0.3) * cw * 0.05 / z, rx = cw * (0.16 + 0.1 * hash(k + j * 1.3)) / z, ry = rx * (0.2 + 0.1 * hash(k + j));
          c.fillStyle = `rgba(110,122,140,${0.07 * vis2})`; c.beginPath(); c.ellipse(p[0] + ox, p[1] + oy + ry * 0.5, rx, ry * 0.8, 0, 0, 7); c.fill();
          for (const [f, a] of [[1, 0.07], [0.74, 0.08], [0.5, 0.1]]) { c.fillStyle = `rgba(232,237,244,${a * vis2})`; c.beginPath(); c.ellipse(p[0] + ox, p[1] + oy, rx * f, ry * f, 0, 0, 7); c.fill(); }
        }
      }
    }
    // chão
    polyPath(R); const sp0 = toS(R * Math.cos(phi), R * Math.sin(phi)), lit = 0.25 + 0.75 * day;
    g = c.createLinearGradient(sp0[0], sp0[1], sp0[0], sp0[1] + Math.min(H * 0.8, 9000 / z)); g.addColorStop(0, mix('#05070a', shade(gcol, 0.1), lit)); g.addColorStop(1, mix('#05070a', g2, lit)); c.fillStyle = g; c.fill();
    if (z < 3) {
      c.save(); polyPath(R); c.clip();
      const cs = Math.pow(2, Math.round(Math.log2(Math.max(1.5, z * 16)))), k0 = Math.floor((phi * R - diag * 0.9) / cs), k1 = Math.ceil((phi * R + diag * 0.9) / cs);
      if (k1 - k0 < 300) for (let k = k0; k <= k1; k++) for (let j = 0; j < 3; j++) {
        const hh = hash(k * 3.1 + j * 17.7); if (hh < 0.35) continue;
        const dep = cs * (0.25 + j * 1.1 + hash(k + j) * 0.8), a = (k + hash(k * 5 + j)) * cs / R, p = toS((R - dep) * Math.cos(a), (R - dep) * Math.sin(a)), len = cs * (0.5 + hash(k + 9 + j) * 1.2) / z;
        c.strokeStyle = hh > 0.72 ? `rgba(255,255,255,${0.06 * lit})` : 'rgba(0,0,0,.14)'; c.lineWidth = Math.max(1, cs * 0.12 / z); c.beginPath(); c.moveTo(p[0] - len / 2, p[1]); c.lineTo(p[0] + len / 2, p[1]); c.stroke();
      }
      c.restore();
    }
    // linha do horizonte
    c.beginPath(); for (let i = 0; i <= 110; i++) { const a = phi - dl + 2 * dl * i / 110, p = toS(R * Math.cos(a), R * Math.sin(a)); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }
    if (ah) { c.strokeStyle = rgba(Bd.colors.atmo || '#9cf', 0.22 * (0.3 + day)); c.lineWidth = 7 * d; c.stroke(); }
    c.strokeStyle = mix(gcol, '#ffffff', 0.35 * lit); c.lineWidth = 1.6 * d; c.stroke();
    // plataforma e vegetação (só perto do ponto de lançamento do corpo raiz)
    const a0 = Math.PI / 2 + (Bd.omega || 0) * w.t;
    if (Bd.id === w.rootId && Math.abs(phi - a0) * R < 5000) {
      const p = toS(R * Math.cos(a0), R * Math.sin(a0)); c.save(); c.translate(p[0], p[1]); c.rotate(camAng - (a0 - Math.PI / 2)); c.scale(1 / z, -1 / z); const dm = 0.55 + 0.45 * day;
      if (z < 1.5) {
        const half = W * z * 0.6; for (let i = -Math.ceil(half / 3.7); i <= Math.ceil(half / 3.7); i++) { const x = i * 3.7 + (hash(i) - 0.5) * 2.5; if (Math.abs(x) < 17) continue; const hh = 0.5 + hash(i + 7) * 1.1, gg = hash(i * 1.3); c.fillStyle = mix('#2b3220', '#667150', gg * dm); c.beginPath(); c.moveTo(x - 0.25, 0); c.lineTo(x - 0.1, hh); c.lineTo(x, 0); c.moveTo(x, 0); c.lineTo(x + 0.12, hh * 1.2); c.lineTo(x + 0.3, 0); c.fill(); if (hash(i + 3) > 0.93) { c.fillStyle = mix('#3d4147', '#868b93', dm); c.beginPath(); c.ellipse(x, 0.25, 0.7 + hash(i) * 0.6, 0.45, 0, 0, 7); c.fill(); } }
      }
      const pg = c.createLinearGradient(0, -2.2, 0, 0); pg.addColorStop(0, mix('#05070a', '#8f959d', dm)); pg.addColorStop(1, mix('#05070a', '#585d66', dm)); c.fillStyle = pg; c.fillRect(-14, -2.2, 28, 2.2); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(-14, -0.1, 28, 0.1);
      c.fillStyle = '#4d5362'; c.fillRect(-2.4, -1.2, 4.8, 1.2); const tx = -9.5, th2 = 44;
      for (const dx of [-0.9, 0.9]) line(c, tx + dx, 0, tx + dx, th2, mix('#05070a', '#6c727c', dm), 0.22);
      for (let y = 0; y < th2; y += 3) { line(c, tx - 0.9, y, tx + 0.9, y + 3, mix('#05070a', '#545a64', dm), 0.12); line(c, tx + 0.9, y, tx - 0.9, y + 3, mix('#05070a', '#545a64', dm), 0.12); line(c, tx - 0.9, y, tx + 0.9, y, mix('#05070a', '#545a64', dm), 0.12); }
      line(c, tx + 0.9, th2 - 3, -2.8, th2 - 3, mix('#05070a', '#6c727c', dm), 0.2); line(c, tx + 0.9, 20, -2.8, 20, mix('#05070a', '#6c727c', dm), 0.2); c.fillStyle = Math.sin(now / 400) > 0 ? '#ff3d3d' : '#661a1a'; c.beginPath(); c.arc(tx, th2 + 0.3, 0.4, 0, 7); c.fill();
      c.restore();
    }
    if (F.showPath !== false && !v.landed && !v.dead) pathLine(c, X, toS, d, diag, R, th);
    // partículas atrás da nave
    fxDraw(c, X, toS, z, d, day);
    // naves
    for (const q of w.vessels) if (q.body === v.body && !q.dead) vessel(c, q, toS, z, camAng, q === v, d, X);
    // indicador do alvo (nave mais próxima): marcador na tela ou seta na borda com distância
    { const o = Sim.nearestVessel ? Sim.nearestVessel(w, v, 5000) : null;
      if (o) {
        const p = toS(o.x, o.y), dist = Math.hypot(o.x - v.x, o.y - v.y), txt = dist < 1000 ? dist.toFixed(0) + ' m' : (dist / 1000).toFixed(1) + ' km';
        const narrow = W < 700, x0 = narrow ? 20 : 262, x1 = W - (narrow ? 20 : 74), y0 = narrow ? 120 : 122, y1 = H - 34; // área livre dos painéis do HUD
        const inside = p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1;
        c.save(); c.strokeStyle = '#f0a830'; c.fillStyle = '#f0a830'; c.lineWidth = 1.6; c.font = '600 11px system-ui'; c.textAlign = 'center';
        if (inside) { const r = Math.max(10, 3 / z); c.strokeRect(p[0] - r, p[1] - r, 2 * r, 2 * r); c.fillText(txt, p[0], p[1] - r - 5); }
        else {
          const ox = (x0 + x1) / 2, oy = (y0 + y1) / 2, dx = p[0] - ox, dy = p[1] - oy, k = Math.min(dx ? (x1 - x0) / 2 / Math.abs(dx) : 1e9, dy ? (y1 - y0) / 2 / Math.abs(dy) : 1e9), ex = ox + dx * k, ey = oy + dy * k, a = Math.atan2(dy, dx);
          c.translate(ex, ey); c.rotate(a); c.beginPath(); c.moveTo(10, 0); c.lineTo(-7, -7); c.lineTo(-7, 7); c.closePath(); c.fill(); c.rotate(-a); c.fillText(txt, 0, dy > 0 ? -14 : 22);
        }
        c.restore();
      } }
    // reentrada e linhas de vento
    const sp = Math.hypot(v.vx, v.vy), rho = Sim.densityAt(Bd, alt), q = 0.5 * rho * sp * sp, glow = Math.max(clamp((v.T - 520) / 1500, 0, 1), clamp((q - 25000) / 90000, 0, 1));
    if (glow > 0.02 && sp > 50) {
      const vs = Sim.rot(v.vx, v.vy, -camAng), n = Math.hypot(vs[0], vs[1]) || 1, ux = vs[0] / n, uy = -vs[1] / n, sz = Math.max(4, (v.b ? Math.max(v.b.x1 - v.b.x0, v.b.y1 - v.b.y0) : 6) * 0.55), p = toS(v.x, v.y);
      c.globalCompositeOperation = 'lighter';
      const px = p[0] + ux * sz / z * 0.6, py = p[1] + uy * sz / z * 0.6; g = c.createRadialGradient(px, py, 0, px, py, sz * 2.2 / z); g.addColorStop(0, `rgba(255,235,200,${0.75 * glow})`); g.addColorStop(0.35, `rgba(255,140,50,${0.5 * glow})`); g.addColorStop(1, 'rgba(255,60,10,0)'); c.fillStyle = g; c.beginPath(); c.arc(px, py, sz * 2.2 / z, 0, 7); c.fill();
      for (let i = 0; i < 7; i++) { const off = (i - 3) * sz * 0.3 / z, len = sz * (3 + 5 * hash(i + Math.floor(now / 70))) / z; const nx = -uy, ny = ux; c.strokeStyle = `rgba(255,${150 + 60 * hash(i) | 0},60,${0.5 * glow})`; c.lineWidth = Math.max(1, sz * 0.18 / z); c.beginPath(); c.moveTo(p[0] + nx * off, p[1] + ny * off); c.lineTo(p[0] + nx * off - ux * len, p[1] + ny * off - uy * len); c.stroke(); }
      c.globalCompositeOperation = 'source-over';
    }
    if (ah && alt < ah) { // cobertura de nuvens (sobre o céu) e chuva ocasional
      const ovk = WX.over * (1 - fAt(alt)) * 0.45; if (ovk > 0.01) { c.fillStyle = `rgba(70,78,88,${ovk})`; c.fillRect(0, 0, W, H); }
      if (WX.rain > 0.05 && alt < 5000) {
        const a = WX.rain * (1 - alt / 5000), n = Math.floor(90 * a), rvx = v.vx + Bd.omega * v.y, rvy = v.vy - Bd.omega * v.x, rs = Sim.rot(rvx, rvy, -camAng), tilt = clamp(rs[0] / 120, -1.5, 1.5) * 0.35 + 0.18;
        c.strokeStyle = `rgba(190,205,225,${0.32 * a})`; c.lineWidth = d; c.beginPath();
        for (let i = 0; i < n; i++) { const x = (hash(i * 1.7) * (W + 200 * d) + now * 0.05 * (i % 3) * 0) % (W + 200 * d), y = ((hash(i * 3.3) * H * 1.2 + now * (0.9 + 0.6 * hash(i))) % (H * 1.2)) - H * 0.1, len = (12 + 18 * hash(i * 5.9)) * d; c.moveTo(x - 100 * d, y); c.lineTo(x - 100 * d - tilt * len, y + len); }
        c.stroke();
      }
    }
    { const rvx = v.vx + Bd.omega * v.y, rvy = v.vy - Bd.omega * v.x, rsp = Math.hypot(rvx, rvy); // linhas de vento relativo: só em alta velocidade REAL em relação ao ar
      if (ah && alt < ah && rsp > 220 && rho > 2e-3) {
        const vs = Sim.rot(rvx, rvy, -camAng), n = Math.hypot(vs[0], vs[1]) || 1, ux = vs[0] / n, uy = -vs[1] / n, a = clamp((rho * rsp - 0.6 * 220) / 900, 0, 0.22) * day;
        if (a > 0.01) { c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = d; c.beginPath();
          for (let i = 0; i < 14; i++) { const x = hash(i + Math.floor(now / 60) * 0.37) * W, y = hash(i * 2.1 + Math.floor(now / 60)) * H, len = clamp(rsp * 0.08, 14, 110) * d; c.moveTo(x, y); c.lineTo(x - ux * len, y - uy * len); }
          c.stroke(); } } }
    g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.hypot(W, H) * 0.62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.38)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  }

  // ───────────── mapa ─────────────
  function map(c, W, H, d, X) {
    const { F, w, v, cfg, Sim, now } = X, th = cfg.settings.theme, focus = w.bodies[F.focus && w.bodies[F.focus] ? F.focus : v.body];
    const wide = W >= 640 * d, top = (F.mTop || 80) * d + (wide ? 0 : 118 * d), bot = (F.mBot || 56) * d, left = wide ? 184 * d : 0;
    const mcx = (left + W) / 2, mcy = (top + H - bot) / 2, half = Math.max(40 * d, Math.min((W - left) / 2, (H - top - bot) / 2) * 0.88);
    if (!F.mz) {
      let ext = focus.radius * 3.2;
      if (v.body === focus.id) { const e0 = Sim.elements(w, v); ext = Math.max(focus.radius * 1.5, e0.bound ? e0.ap * 1.12 : e0.r * 2, e0.r * 1.3); }
      else for (const Cb of w.list) if (Cb.parent === focus.id && Cb.orbit) ext = Math.max(ext, Cb.orbit.a * 1.08);
      F.mz = ext / half * d; F.pan = [0, 0]; F.mzFit = F.mz;
    }
    { let far = focus.radius * 4; for (const Cb of w.list) if (Cb.parent === focus.id && Cb.orbit) far = Math.max(far, Cb.orbit.a * 1.2); const fit = F.mzFit || F.mz; F.mzMin = Math.min(fit, focus.radius * 0.02 / half * d) ; F.mzMin = Math.max(F.mzMin, 0.05); F.mzMax = Math.max(fit * 3, far / half * d); F.mz = clamp(F.mz, F.mzMin, F.mzMax); }
    const z = F.mz / d; F.pan = F.pan || [0, 0]; const ox = mcx + F.pan[0], oy = mcy + F.pan[1], P = (x, y) => [ox + x / z, oy - y / z], sa = cfg.settings.sunAngle || 0;
    let g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.hypot(W, H) / 1.6); g.addColorStop(0, '#0d1430'); g.addColorStop(1, '#02030a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < F.stars.length; i++) { const s = F.stars[i]; c.globalAlpha = s[2] * 0.8; c.fillStyle = '#fff'; c.fillRect(Math.abs(s[0]) * W, Math.abs(s[1]) * H, 1.6 * d, 1.6 * d); } c.globalAlpha = 1;
    const pill = (x, y, txt, col) => { c.font = `600 ${11 * d}px system-ui`; const tw = c.measureText(txt).width + 12 * d; x = Math.max(4 * d, Math.min(x, W - tw - 4 * d)); c.fillStyle = 'rgba(8,12,28,.72)'; c.strokeStyle = rgba(col, 0.6); c.lineWidth = d; c.beginPath(); c.roundRect ? c.roundRect(x, y - 9 * d, tw, 18 * d, 9 * d) : c.rect(x, y - 9 * d, tw, 18 * d); c.fill(); c.stroke(); c.fillStyle = col; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(txt, x + 6 * d, y); };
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
      // nó de manobra: marcador + órbita resultante
      if (F.node) {
        const nd = F.node, e2 = Sim.applyNode(focus, el, nd), q = Sim.stateAtNu(el, nd.nu), pn = P(q.x, q.y);
        if (nd.pro || nd.rad) {
          const pp0 = e2.a * (1 - e2.e * e2.e), s2 = e2.ccw ? 1 : -1, nm2 = e2.bound ? Math.PI : Math.acos(clamp(-1 / e2.e, -1, 1)) * 0.98;
          c.beginPath(); let st2 = false; for (let i = 0; i <= 260; i++) { const nu = -nm2 + 2 * nm2 * i / 260, r = pp0 / (1 + e2.e * Math.cos(nu)); if (r < 0 || !isFinite(r)) continue; const ang = e2.argPe + s2 * nu, pp = P(r * Math.cos(ang), r * Math.sin(ang)); st2 ? c.lineTo(pp[0], pp[1]) : c.moveTo(pp[0], pp[1]); st2 = true; }
          c.setLineDash([6 * d, 5 * d]); c.strokeStyle = '#6fe0ff'; c.lineWidth = 2 * d; c.stroke(); c.setLineDash([]);
        }
        c.fillStyle = '#6fe0ff'; c.strokeStyle = '#06101f'; c.lineWidth = 1.5 * d; c.beginPath(); c.arc(pn[0], pn[1], 7 * d, 0, 7); c.fill(); c.stroke();
        c.fillStyle = '#06101f'; c.beginPath(); c.moveTo(pn[0], pn[1] - 4 * d); c.lineTo(pn[0] + 3 * d, pn[1] + 3 * d); c.lineTo(pn[0] - 3 * d, pn[1] + 3 * d); c.closePath(); c.fill();
        pill(pn[0] + 12 * d, pn[1] + 16 * d, 'Nó ' + Math.hypot(nd.pro, nd.rad).toFixed(0) + ' m/s', '#6fe0ff');
      }
    }
    { const p = P(0, 0), r = Math.max(focus.radius / z, 3 * d); pill(clamp(p[0] - 20 * d, 6 * d, W - 70 * d), clamp(p[1] + r + 14 * d, 16 * d, Math.max(40 * d, H - bot - 34 * d)), focus.name, '#e6ecf8'); }
    for (const q of w.vessels) if (!q.dead && q.body === focus.id) {
      const p = P(q.x, q.y), a = Math.atan2(q.vy, q.vx), me = q === v;
      if (me) { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.5 * d; c.beginPath(); c.arc(p[0], p[1], 12 * d, 0, 7); c.stroke(); }
      c.save(); c.translate(p[0], p[1]); c.rotate(-a); const sz = (me ? 7 : 4.5) * d; c.fillStyle = me ? '#fff' : '#9ab'; c.strokeStyle = '#06101f'; c.lineWidth = d; c.beginPath(); c.moveTo(sz, 0); c.lineTo(-sz * 0.8, sz * 0.7); c.lineTo(-sz * 0.4, 0); c.lineTo(-sz * 0.8, -sz * 0.7); c.closePath(); c.fill(); c.stroke(); c.restore();
      if (me) pill(p[0] + 16 * d, p[1] + 14 * d, 'Você', '#ffffff');
    }
    // cartão da órbita
    { const L = [], el = v.body === focus.id ? Sim.elements(w, v) : null, T = X.fmtT || (s => s.toFixed(0) + 's');
      L.push(['SUA NAVE', v.body === focus.id ? focus.name : '(em ' + w.bodies[v.body].name + ')']);
      if (el) {
        L.push(['Apoastro', el.bound ? X.fmtD(el.apAlt) : '—']); L.push(['Periastro', X.fmtD(el.peAlt)]);
        if (el.bound) {
          L.push(['Período', T(el.period)]);
          const sg = el.ccw ? 1 : -1; let nu = sg * (Math.atan2(v.y, v.x) - el.argPe); nu = ((nu % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
          const E = 2 * Math.atan2(Math.sqrt(1 - el.e) * Math.sin(nu / 2), Math.sqrt(1 + el.e) * Math.cos(nu / 2)), M = ((E - el.e * Math.sin(E)) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), n = 2 * Math.PI / el.period;
          L.push(['Até Pe', T(((2 * Math.PI - M) % (2 * Math.PI)) / n)]); L.push(['Até Ap', T((((Math.PI - M) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI)) / n)]);
        } else L.push(['Órbita', 'escape / aberta']);
        L.push(['Vel.', el.speed.toFixed(0) + ' m/s']);
        if (el.bound) {
          const mu = el.mu, vc = r => Math.sqrt(mu / r), va = (r, a) => Math.sqrt(Math.max(0, mu * (2 / r - 1 / a)));
          L.push(['Δv circ. Ap', (vc(el.ap) - va(el.ap, el.a)).toFixed(0) + ' m/s']);
          if (el.pe > focus.radius) L.push(['Δv circ. Pe', (va(el.pe, el.a) - vc(el.pe)).toFixed(0) + ' m/s']);
          if (el.pe > focus.radius + (focus.atmo.height || 0)) for (const moon of w.list.filter(C => C.parent === focus.id && C.orbit)) { const rm = moon.orbit.a, at = (el.pe + rm) / 2; L.push(['Δv → ' + moon.name + ' (no Pe)', (va(el.pe, at) - va(el.pe, el.a)).toFixed(0) + ' m/s']); }
        }
      } else L.push(['Dica', 'toque em “Nave”']);
      { const maxRows = Math.max(6, Math.floor((H - 108 * d - 22 * d - (H > W && W < 700 * d ? 54 * d : 0)) / (16 * d))); const cap = (H > W && W < 700 * d) ? Math.min(maxRows, 6) : maxRows; if (L.length > cap) L.length = cap; } // não invade a barra de foco do mapa em telas baixas
      const lh = 16 * d, pw = 168 * d, ph = (L.length * lh + 14 * d), x0 = 8 * d, y0 = (H > W && W < 700 * d ? 62 : 8) * d;
      c.fillStyle = 'rgba(8,12,18,.78)'; c.strokeStyle = 'rgba(120,140,170,.35)'; c.lineWidth = d; c.fillRect(x0, y0, pw, ph); c.strokeRect(x0, y0, pw, ph);
      c.textBaseline = 'middle'; L.forEach((r, k) => { const y = y0 + 7 * d + lh * (k + 0.5); c.font = `${(k ? 400 : 700) * 1} ${11 * d}px system-ui`; c.fillStyle = k ? '#8d9db3' : th.accent; c.textAlign = 'left'; c.fillText(r[0], x0 + 8 * d, y); c.fillStyle = '#e6ecf8'; c.textAlign = 'right'; c.fillText(r[1], x0 + pw - 8 * d, y); });
    }
    // barra de escala
    { const want = 110 * d * z, p10 = Math.pow(10, Math.floor(Math.log10(want))), nice = [1, 2, 5, 10].map(k => k * p10).reduce((a, b) => Math.abs(b - want) < Math.abs(a - want) ? b : a), px = nice / z, bx = (left + W) / 2 - px / 2, by = H - bot - 4 * d;
      if (px > 12 * d) { c.strokeStyle = 'rgba(210,220,240,.8)'; c.lineWidth = 1.5 * d; c.beginPath(); c.moveTo(bx, by - 4 * d); c.lineTo(bx, by); c.lineTo(bx + px, by); c.lineTo(bx + px, by - 4 * d); c.stroke(); c.fillStyle = 'rgba(210,220,240,.85)'; c.font = `${10 * d}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(X.fmtD(nice), bx + px / 2, by - 7 * d); } }
  }

  // ───────────── mostrador de atitude ─────────────
  function dial(c, S, v) {
    c.clearRect(0, 0, S, S); const r = S / 2 - 4; c.save(); c.translate(S / 2, S / 2);
    const radAng = Math.atan2(-v.x, v.y), dd = v.ang - radAng;
    c.save(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip(); c.rotate(dd);
    let g = c.createLinearGradient(0, -r, 0, 0); g.addColorStop(0, '#2c4a6e'); g.addColorStop(1, '#6c8db0'); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, r);
    g = c.createLinearGradient(0, 0, 0, r); g.addColorStop(0, '#5c4934'); g.addColorStop(1, '#2a2218'); c.fillStyle = g; c.fillRect(-r, 0, 2 * r, r);
    c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(-r, -1, 2 * r, 2); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.2; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, l = i % 3 ? 4 : 8; c.beginPath(); c.moveTo(Math.sin(a) * (r - l), -Math.cos(a) * (r - l)); c.lineTo(Math.sin(a) * r, -Math.cos(a) * r); c.stroke(); }
    c.strokeStyle = '#aab3c0'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, r + 1.5, 0, 7); c.stroke();
    const mk = (th, fn) => { c.save(); c.translate(Math.sin(th) * r * 0.74, -Math.cos(th) * r * 0.74); fn(); c.restore(); };
    if (Math.hypot(v.vx, v.vy) > 1) {
      const P = Math.atan2(-v.vx, v.vy);
      mk(v.ang - P, () => { c.strokeStyle = '#5be37d'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 6, 0, 7); c.stroke(); for (const [x, y] of [[0, -6, 0, -10], [-6, 0, -10, 0], [6, 0, 10, 0]].map(a => [a[0], a[1]])) { } line(c, 0, -6, 0, -10, '#5be37d', 2); line(c, -6, 0, -10, 0, '#5be37d', 2); line(c, 6, 0, 10, 0, '#5be37d', 2); });
      mk(v.ang - P - Math.PI, () => { c.strokeStyle = '#ffb347'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 6, 0, 7); c.stroke(); line(c, -4, -4, 4, 4, '#ffb347', 2); line(c, -4, 4, 4, -4, '#ffb347', 2); });
    }
    if (v.sas === 'hold') mk(v.ang - v.holdAng, () => { c.strokeStyle = '#6fe0ff'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -7); c.lineTo(7, 0); c.lineTo(0, 7); c.lineTo(-7, 0); c.closePath(); c.stroke(); });
    c.fillStyle = '#d9a441'; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -9); c.lineTo(7, 8); c.lineTo(0, 4); c.lineTo(-7, 8); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }

  root.OFGfx = { drawPart, drawPartR, buildBG, world, map, dial, emit, fxUpdate, mix, shade, rgba, hash };
})(typeof window !== 'undefined' ? window : this);
