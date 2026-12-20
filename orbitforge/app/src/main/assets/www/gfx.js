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
    g.addColorStop(0, shade(col, -0.36)); g.addColorStop(0.12, shade(col, -0.1)); g.addColorStop(0.27, shade(col, 0.1)); g.addColorStop(0.33, shade(col, 0.2));
    g.addColorStop(0.4, shade(col, 0.08)); g.addColorStop(0.62, col); g.addColorStop(0.86, shade(col, -0.2)); g.addColorStop(1, shade(col, -0.44)); return g;
  }
  function cylOver(c, x0, x1) {
    const g = c.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, 'rgba(0,0,0,.3)'); g.addColorStop(0.3, 'rgba(255,255,255,.1)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.36)'); return g;
  }
  const line = (c, x0, y0, x1, y1, st, lw) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.strokeStyle = st; c.lineWidth = lw; c.stroke(); };
  const rivets = (c, xs, y, r) => { c.fillStyle = 'rgba(0,0,0,.4)'; for (const x of xs) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.fillStyle = 'rgba(255,255,255,.25)'; for (const x of xs) { c.beginPath(); c.arc(x - r * 0.3, y + r * 0.3, r * 0.45, 0, 7); c.fill(); } };

  /** peça girada k quartos de volta (anti-horário); caixa resultante w'×h' com origem no canto inferior esquerdo */
  /** Peças que se ligam (tanques de combustível e vigas) encostadas e alinhadas viram um desenho só, esticado no comprimento todo, em vez de repetir a arte de cada peça.
   *  items: [{x, y, w, h (caixa no referencial da nave/grade, já girada), rotK, fx, fy, def, pk (chave da pintura), mark (emblema), no (não junta: sprite de mod, em arrasto)}]
   *  Devolve { lead: Map(índice → {x, y, w, h, def, rotK, fx, fy}), hide: Set(índices desenhados pelo líder) }. Só muda o desenho: física e colisão continuam por peça. */
  function mergeRuns(items) {
    const E = 1e-6, lead = new Map(), hide = new Set();
    const kind = d => d.shape === 'truss' ? 'truss' : (d.type === 'tank' && !d.depotRate && !d.radial) ? 'tank' : null;
    const sig = d => kind(d) === 'truss' ? 'T' : 'K:' + (d.look ? d.look : (d.alien || d.pump) ? d.id : 'std');
    const ok = items.map(it => !it.no && !!kind(it.def));
    const runs = (axisV, can) => { // fileiras ao longo de y (axisV) ou de x
      const used = new Set(), L = items.map((it, i) => i).filter(i => ok[i] && !hide.has(i) && !lead.has(i) && can(items[i]));
      L.sort((a, b) => axisV ? items[a].y - items[b].y : items[a].x - items[b].x);
      for (const i of L) { if (used.has(i)) continue; const run = [i]; used.add(i); let cur = items[i];
        for (;;) { const nx = L.find(j => !used.has(j) && compat(items[i], items[j]) && (axisV ? Math.abs(items[j].x - cur.x) < E && Math.abs(items[j].w - cur.w) < E && Math.abs(items[j].y - (cur.y + cur.h)) < E
          : Math.abs(items[j].y - cur.y) < E && Math.abs(items[j].h - cur.h) < E && Math.abs(items[j].x - (cur.x + cur.w)) < E)); if (nx == null) break; run.push(nx); used.add(nx); cur = items[nx]; }
        if (run.length < 2) continue; const a = items[run[0]], z = items[run[run.length - 1]], W = axisV ? a.w : z.x + z.w - a.x, H = axisV ? z.y + z.h - a.y : a.h;
        const tr = kind(a.def) === 'truss', rk = tr ? 0 : (a.rotK || 0), odd = rk % 2 === 1, def = Object.assign({}, a.def, tr ? { w: W, h: H } : { h: odd ? W : H }); // viga: arte independe do giro; tanque: estica no comprimento local
        const li = Math.min(...run); lead.set(li, { x: a.x, y: a.y, w: W, h: H, def, rotK: rk, fx: tr ? 0 : a.fx, fy: tr ? 0 : a.fy, mark: run.some(j => items[j].mark) }); /* o emblema da pintura vai para a fileira inteira */ for (const j of run) if (j !== li) hide.add(j); } // desenhada na vez da primeira peça da lista: o que vem depois (etiquetas, seleção) fica por cima
    };
    const compat = (a, b) => sig(a.def) === sig(b.def) && kind(a.def) === kind(b.def) && a.pk === b.pk && (kind(a.def) === 'truss' || ((a.rotK || 0) === (b.rotK || 0) && !a.fx === !b.fx && !a.fy === !b.fy && Math.abs(a.def.w - b.def.w) < E));
    // tanques: só no comprimento local (empilhados se em pé, lado a lado se deitados); vigas: colunas na vertical, depois vigas na horizontal
    runs(true, it => kind(it.def) === 'tank' ? (it.rotK || 0) % 2 === 0 : it.h >= it.w - E);
    runs(false, it => kind(it.def) === 'tank' ? (it.rotK || 0) % 2 === 1 : it.w >= it.h - E);
    return { lead, hide };
  }
  /** fileiras de tanques/vigas de uma nave (guardado enquanto a lista de peças não muda) */
  function mergedOf(v, X) {
    const ps = v.parts, k = ps.length + ':' + (ps[0] && ps[0].lx) + ':' + (ps[ps.length - 1] && ps[ps.length - 1].ly);
    if (v._mr && v._mr.ps === ps && v._mr.k === k) return v._mr.r;
    const pk = q => JSON.stringify(q.paint || null);
    const r = mergeRuns(ps.map(q => ({ x: q.lx - q.w / 2, y: q.ly - q.h / 2, w: q.w, h: q.h, rotK: q.rotK || 0, fx: q.fx, fy: q.fy, def: q.def, pk: pk(q), mark: !!q.mark, no: !!(X.imgFor && X.imgFor(q.def)) })));
    Object.defineProperty(v, '_mr', { value: { ps, k, r }, writable: true, enumerable: false, configurable: true }); return r;
  }
  function drawPartR(c, def, k, o) {
    k = ((k || 0) % 4 + 4) % 4; if (!k) return drawPart(c, def, def.w, def.h, o);
    const W = k % 2 ? def.h : def.w, H = k % 2 ? def.w : def.h;
    c.save(); c.translate(W / 2, H / 2); c.rotate(k * Math.PI / 2); c.translate(-def.w / 2, -def.h / 2); drawPart(c, def, def.w, def.h, o); c.restore();
  }
  // ───────────── arte das peças: estilo ilustrado retrô-futurista ─────────────
  // casco creme, faixas de cor-sinal, listras de aviso, letreiros, bocais de cobre. Tudo em metros, y para cima.
  const PAL = { cream: '#d6d9df', ink: '#10151f', orange: '#b4542f', teal: '#3f7f8a', gold: '#a98b4a', navy: '#2b3445', copper: '#9a6a3f', red: '#9b3b34' };
  const ACC = [PAL.orange, PAL.teal, PAL.gold, PAL.red];
  const HULLS = ['#d6d9df', '#e6e8ec', '#b9c0cc', '#c9bba0', '#8d9db0', '#3a4558', '#272b34', '#8a4a3c'];
  const ACCS = ['#b4542f', '#3f7f8a', '#a98b4a', '#9b3b34', '#59753a', '#6f5a96', '#cfd2d8', '#2b3445'];
  const PATS = ['band', 'chev', 'check', 'dots', 'none'], EMBS = ['none', 'star', 'bolt', 'ring', 'flag'];
  const strHash = s => [...String(s || '')].reduce((a, ch) => a * 31 + ch.charCodeAt(0) | 0, 17);
  /** pintura efetiva: o que o jogador escolheu; o resto vem de uma semente (nome do projeto), então cada foguete nasce diferente */
  const RPC = new WeakMap(); // pintura resolvida por objeto (chamada por peça a cada quadro; com dezenas de naves o hash do nome pesava)
  function resolvePaint(p) {
    if (p && typeof p === 'object') { const c = RPC.get(p); if (c && c.s === p.seed && c.h === p.hull && c.a === p.acc && c.p === p.pat && c.t === p.text && c.e === p.emb) return c.r; const r = resolvePaint0(p); RPC.set(p, { s: p.seed, h: p.hull, a: p.acc, p: p.pat, t: p.text, e: p.emb, r }); return r; }
    return resolvePaint0(p);
  }
  function resolvePaint0(p) {
    p = p || {}; const sd = Math.abs(strHash(p.seed)), pick = (arr, k) => arr[(sd >> k) % arr.length];
    const acc = p.acc || pick(['#1f3a5f', '#2b3445', '#9b3b34', '#3f7f8a', '#b4542f'], 3);
    return { hull: p.hull || pick(['#e9ebee', '#dfe2e6', '#eceae4', '#d3d7dd', '#e9ebee', '#2a2e36'], 0), acc, acc2: shade(acc, -0.38), pat: p.pat && p.pat !== 'auto' ? p.pat : pick(['none', 'band', 'none', 'none'], 6), text: String(p.text || '').slice(0, 14), emb: p.emb || 'none' };
  }
  /** índice da peça que leva letreiro e emblema: o maior tanque (uma só peça por foguete) */
  function markIdx(defs) { let mi = -1, best = -1; defs.forEach((d, i) => { const sc = d && d.type === 'tank' ? d.w * d.h : d && d.type === 'pod' ? 0.5 : 0; if (sc > best) { best = sc; mi = i; } }); return mi; }
  const lum = h => { const c = hex(h); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; };
  /** texto em metros (flip do eixo y); rot em rad; ls = espaçamento entre letras (m) */
  function txt(c, s, x, y, size, col, rot, ls) {
    c.save(); c.translate(x, y); c.scale(1, -1); if (rot) c.rotate(rot); c.scale(0.01, 0.01);
    c.font = '800 ' + Math.round(size * 100) + 'px system-ui,Arial,sans-serif'; c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle';
    if ('letterSpacing' in c) c.letterSpacing = Math.round((ls || 0) * 100) + 'px'; c.fillText(s, 0, 0); c.restore();
  }
  /** listras de aviso (amarelo/preto) diagonais dentro do retângulo */
  function hazard(c, x, y, w, h, step, a, b) {
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = a; c.fillRect(x, y, w, h); c.fillStyle = b;
    for (let k = -h; k < w + h; k += step * 2) { c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + k + step, y); c.lineTo(x + k + step + h, y + h); c.lineTo(x + k + h, y + h); c.closePath(); c.fill(); }
    c.restore();
  }
  const bolts = (c, xs, y, r) => { for (const x of xs) { c.fillStyle = 'rgba(10,12,22,.55)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(x - r * 0.25, y + r * 0.25, r * 0.4, 0, 7); c.fill(); } };
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath(); };
  /** faixa de cor com friso claro e escuro (visual de "racing stripe") */
  function stripe(c, w, y, hh, col) {
    c.fillStyle = cyl(c, 0, w, col); c.fillRect(0, y, w, hh * 0.7); c.fillRect(0, y + hh * 0.85, w, hh * 0.14);
  }

  /** padrão de pintura do foguete (faixa, setas, xadrez ou pontos) na altura y, espessura hh */
  function livery(c, w, y, hh, P) {
    if (P.pat === 'none') return;
    if (P.pat === 'band') return stripe(c, w, y, hh, P.acc);
    c.save(); c.beginPath(); c.rect(0, y - 0.1, w, hh + 0.2); c.clip();
    if (P.pat === 'chev') { const n = Math.max(2, Math.round(w / 0.62)), cw = w / n; c.fillStyle = P.acc; for (let k = 0; k < n; k++) { const x = k * cw; c.beginPath(); c.moveTo(x, y + hh * 1.3); c.lineTo(x + cw / 2, y); c.lineTo(x + cw, y + hh * 1.3); c.lineTo(x + cw, y + hh * 1.3 + hh * 0.5); c.lineTo(x + cw / 2, y + hh * 0.5); c.lineTo(x, y + hh * 1.3 + hh * 0.5); c.closePath(); c.fill(); } }
    else if (P.pat === 'check') { const q = hh * 0.55, n = Math.ceil(w / q); for (let r = 0; r < 2; r++) for (let k = 0; k < n; k++) { c.fillStyle = (k + r) % 2 ? P.acc : P.acc2; c.fillRect(k * q, y + r * q, q, q); } }
    else { c.fillStyle = P.acc; const n = Math.max(3, Math.round(w / 0.4)); for (let k = 0; k < n; k++) { c.beginPath(); c.arc((k + 0.5) * w / n, y + hh * 0.5, Math.min(hh * 0.42, w / n * 0.4), 0, 7); c.fill(); } }
    c.restore();
  }
  /** emblema do jogador (estrela, raio, anel, bandeira) centrado em (x, y), tamanho r */
  function emblem(c, kind, x, y, r, P) {
    c.save(); c.translate(x, y); c.lineJoin = 'round'; c.fillStyle = P.acc; c.strokeStyle = 'rgba(14,18,34,.7)'; c.lineWidth = r * 0.14;
    if (kind === 'star') { c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.45 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.stroke(); }
    else if (kind === 'bolt') { c.beginPath(); c.moveTo(r * 0.2, -r); c.lineTo(-r * 0.6, r * 0.15); c.lineTo(-r * 0.05, r * 0.15); c.lineTo(-r * 0.25, r); c.lineTo(r * 0.65, -r * 0.2); c.lineTo(r * 0.1, -r * 0.2); c.closePath(); c.fill(); c.stroke(); }
    else if (kind === 'ring') { c.beginPath(); c.arc(0, 0, r * 0.8, 0, 7); c.lineWidth = r * 0.34; c.strokeStyle = P.acc; c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.28, 0, 7); c.fillStyle = P.acc2; c.fill(); }
    else if (kind === 'flag') { c.fillStyle = P.acc; c.fillRect(-r * 0.9, -r * 0.55, r * 1.8, r * 0.7); c.fillStyle = P.hull; c.fillRect(-r * 0.9, r * 0.15, r * 1.8, r * 0.38); c.strokeRect(-r * 0.9, -r * 0.55, r * 1.8, r * 1.08); }
    c.restore();
  }
  /** peças de encaixe lateral (RCS, pernas, motor lateral): suportes que chegam até a borda da célula, sem vão para o tanque */
  function needsMount(def) { return false && (def.type === 'leg' || (def.type === 'rcs' && def.look !== 'ring' && def.look !== 'wheel') || def.id === 'eng_side'); }
  function mounts(c, def, w, h) {
    const t = def.type; let y0 = h * 0.22, y1 = h * 0.78; if (t === 'leg') { y0 = h * 0.14; y1 = h * 0.5; } else if (def.id === 'eng_side') { y0 = h * 0.16; y1 = h * 0.5; }
    const st = '#59627a', hi = '#8e98b4', th = Math.max(0.1, Math.min(w, h) * 0.09);
    c.save(); c.lineWidth = 0.05; c.strokeStyle = '#141a2c';
    for (const sd of [0, 1]) {
      const ex = sd ? w : 0, bx = sd ? w * 0.7 : w * 0.3, dx = sd ? -1 : 1;
      for (const yy of [y0, y1]) { c.fillStyle = st; c.beginPath(); c.rect(Math.min(ex, bx + dx * 0.0) , yy - th / 2, Math.abs(ex - bx), th); c.fill(); c.stroke(); c.fillStyle = hi; c.fillRect(Math.min(ex, bx), yy - th / 2, Math.abs(ex - bx), th * 0.3); }
      c.fillStyle = '#6d7692'; c.beginPath(); c.rect(sd ? w - 0.11 : 0, y0 - th * 0.8, 0.11, y1 - y0 + th * 1.6); c.fill(); c.stroke();
      c.fillStyle = '#e4c36e'; for (const yy of [y0, y1]) { c.beginPath(); c.arc(sd ? w - 0.055 : 0.055, yy, 0.025, 0, 7); c.fill(); }
    }
    c.restore();
  }

  /** metal com gradiente vertical + contorno (coordenadas y para BAIXO dentro de yd) */
  function metal(c, x, y, w, h, base, r) { const g = c.createLinearGradient(x, y, x + w, y); g.addColorStop(0, shade(base, 0.28)); g.addColorStop(0.35, base); g.addColorStop(1, shade(base, -0.45)); c.fillStyle = g; rr(c, x, y, w, h, r == null ? Math.min(w, h) * 0.18 : r); c.fill(); c.stroke(); }
  function rod(c, x0, y0, x1, y1, th, base) { c.lineCap = 'round'; c.strokeStyle = '#0e1322'; c.lineWidth = th + 0.07; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = base; c.lineWidth = th; c.stroke(); c.strokeStyle = shade(base, 0.45); c.lineWidth = th * 0.32; c.beginPath(); c.moveTo(x0 - th * 0.15, y0); c.lineTo(x1 - th * 0.15, y1); c.stroke(); }
  function bolt(c, x, y, r) { c.fillStyle = '#cfd6e6'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = '#0e1322'; c.lineWidth = 0.02; c.stroke(); }
  /** arte nova (perna, motor lateral, RCS, painel solar) desenhada em y para baixo; devolve true se tratou a peça */
  const NEWART = { grid_fin: 1, shield_infl: 1, drill_reg: 1, isru: 1, ant_mirror: 1, winch: 1, rail: 1, harpoon: 1, rotor: 1, scoop: 1 };
  function artNew(c, def, w, h, o) {
    const id = def.id, t = def.type, steel = '#8a93a6', dark = '#4a5266';
    const isRcs = t === 'rcs' && def.look !== 'ring' && def.look !== 'wheel';
    if (!(id === 'charger' || id === 'plug' || id === 'leg' || def.tele || NEWART[id] || id === 'eng_side' || isRcs || def.wheel || (t === 'solar' && !def.alien))) return false;
    c.save(); c.translate(0, h); c.scale(1, -1); c.lineJoin = 'round'; c.strokeStyle = '#0e1322'; c.lineWidth = 0.04;
    if (id === 'charger') { // estação de recarga: caixa de baterias, para-raios e tomada
      metal(c, 0.04, h * 0.1, w - 0.08, h * 0.86, '#6f7a92', 0.05); for (let k = 0; k < 3; k++) { c.fillStyle = '#1f3a2a'; rr(c, w * 0.1, h * (0.2 + k * 0.2), w * 0.8, h * 0.13, 0.03); c.fill(); c.stroke(); c.fillStyle = '#5fe08a'; rr(c, w * 0.13, h * (0.22 + k * 0.2), w * (0.2 + 0.2 * k), h * 0.09, 0.02); c.fill(); }
      c.fillStyle = '#cfd6e6'; c.fillRect(w / 2 - 0.02, 0, 0.04, h * 0.12); c.beginPath(); c.arc(w / 2, 0.02, 0.05, 0, 7); c.fill(); c.fillStyle = '#d4c36a'; c.beginPath(); c.moveTo(w * 0.52, h * 0.62); c.lineTo(w * 0.42, h * 0.78); c.lineTo(w * 0.5, h * 0.78); c.lineTo(w * 0.46, h * 0.92); c.lineTo(w * 0.62, h * 0.7); c.lineTo(w * 0.54, h * 0.7); c.closePath(); c.fill(); c.stroke();
    } else if (id === 'plug') { // tomada: placa com encaixe e cabo curto
      metal(c, w * 0.16, h * 0.18, w * 0.68, h * 0.64, '#7d869a', 0.05); c.fillStyle = '#10141f'; rr(c, w * 0.3, h * 0.34, w * 0.4, h * 0.32, 0.04); c.fill(); c.fillStyle = '#d4c36a'; c.fillRect(w * 0.38, h * 0.42, 0.04, h * 0.16); c.fillRect(w * 0.58, h * 0.42, 0.04, h * 0.16); bolt(c, w * 0.24, h * 0.26, 0.02); bolt(c, w * 0.76, h * 0.74, 0.02); rod(c, w * 0.84, h * 0.5, w, h * 0.5, 0.05, '#2b303d');
    } else if (def.wheel) { // roda de rover / esteira: suporte de eixo no topo, pneu com banda de rodagem e cubo
      const ph = o && o.ext != null ? o.ext : 0, track = def.look === 'track';
      if (track) { const r = h * 0.46, y0 = h * 0.04, belt = c.createLinearGradient(0, y0, 0, h); belt.addColorStop(0, '#2b303d'); belt.addColorStop(1, '#14171f'); c.fillStyle = belt; rr(c, 0.04, y0, w - 0.08, h - y0 - 0.02, r); c.fill(); c.stroke();
        c.strokeStyle = '#6a7388'; c.lineWidth = 0.035; for (let k = 0; k < 14; k++) { const x = 0.12 + ((k + ph * 1) % 14) / 14 * (w - 0.24); line(c, x, y0 + 0.04, x, y0 + 0.14, '#6a7388', 0.035); line(c, x, h - 0.16, x, h - 0.05, '#6a7388', 0.035); } c.strokeStyle = '#0e1322'; c.lineWidth = 0.04;
        for (const cx of [r + 0.08, w - r - 0.08]) { c.fillStyle = '#8a93a6'; c.beginPath(); c.arc(cx, h / 2 + y0 / 2, r * 0.55, 0, 7); c.fill(); c.stroke(); bolt(c, cx, h / 2 + y0 / 2, 0.04); }
        metal(c, w * 0.3, 0, w * 0.4, h * 0.14, '#4a5266', 0.03);
      } else { const r = Math.min(w, h) * 0.46, cx = w / 2, cy = h - r - 0.01;
        metal(c, cx - w * 0.14, 0, w * 0.28, cy - r * 0.2, '#4a5266', 0.04); bolt(c, cx, h * 0.08, 0.025);
        c.fillStyle = '#171a22'; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); c.stroke();
        c.save(); c.translate(cx, cy); c.rotate(ph * Math.PI * 2); c.strokeStyle = '#3a4150'; c.lineWidth = Math.max(0.03, r * 0.07); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86); c.lineTo(Math.cos(a) * r * 0.99, Math.sin(a) * r * 0.99); c.stroke(); }
        c.strokeStyle = '#0e1322'; c.lineWidth = 0.04; c.fillStyle = '#7a8398'; c.beginPath(); c.arc(0, 0, r * 0.6, 0, 7); c.fill(); c.stroke();
        for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5; rod(c, 0, 0, Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52, r * 0.1, '#aab2c4'); }
        c.fillStyle = '#d0d6e4'; c.beginPath(); c.arc(0, 0, r * 0.16, 0, 7); c.fill(); c.stroke(); c.restore(); }
    } else if (id === 'grid_fin') { // aleta de grade: moldura com treliça, eixo de articulação no casco
      metal(c, 0, h * 0.04, w * 0.16, h * 0.34, dark, 0.04); bolt(c, w * 0.08, h * 0.12, 0.022); bolt(c, w * 0.08, h * 0.3, 0.022);
      const fx0 = w * 0.16, fw = w * 0.82, fy0 = h * 0.08, fh = h * 0.86;
      c.fillStyle = '#10151f'; c.fillRect(fx0, fy0, fw, fh);
      c.strokeStyle = '#aeb6c8'; c.lineWidth = 0.05; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(fx0 + fw * k / 4, fy0); c.lineTo(fx0 + fw * k / 4, fy0 + fh); c.stroke(); }
      for (let k = 1; k < 5; k++) { c.beginPath(); c.moveTo(fx0, fy0 + fh * k / 5); c.lineTo(fx0 + fw, fy0 + fh * k / 5); c.stroke(); }
      c.strokeStyle = '#0e1322'; c.lineWidth = 0.04; c.strokeRect(fx0, fy0, fw, fh); c.strokeStyle = '#d9dfec'; c.lineWidth = 0.06; c.strokeRect(fx0 + 0.02, fy0 + 0.02, fw - 0.04, fh - 0.04);
      c.fillStyle = '#d9b23c'; c.fillRect(fx0 + fw * 0.62, fy0 + 0.02, fw * 0.3, 0.07);
    } else if (id === 'shield_infl') { // disco inflável: anel de tecido sobre núcleo rígido; abre ao esquentar
      const ex = o && o.fired ? 1 : 0.55;
      c.fillStyle = '#2a2f3d'; rr(c, w * 0.08, h * 0.45, w * 0.84, h * 0.5, 0.05); c.fill(); c.stroke();
      const lobes = 5, lw = w * 0.84 / lobes;
      for (let k = 0; k < lobes; k++) { const lx = w * 0.08 + k * lw, g2 = c.createLinearGradient(lx, 0, lx + lw, 0); g2.addColorStop(0, '#34394a'); g2.addColorStop(0.5, '#7a8296'); g2.addColorStop(1, '#2f3445');
        c.fillStyle = g2; rr(c, lx + 0.01, h * (0.12 + 0.2 * (1 - ex)), lw - 0.02, h * (0.8 - 0.2 * (1 - ex)), lw * 0.4); c.fill(); c.stroke(); }
      c.fillStyle = '#d9b23c'; c.fillRect(w * 0.08, h * 0.5, w * 0.84, h * 0.07); c.fillStyle = '#c6cde0'; c.beginPath(); c.arc(w * 0.5, h * 0.78, h * 0.09, 0, 7); c.fill(); c.stroke();
    } else if (id === 'drill_reg') { // torre de perfuração: mastro de treliça, cabeçote e broca helicoidal
      metal(c, w * 0.08, 0, w * 0.84, h * 0.12, dark, 0.04);
      for (const sx of [0.22, 0.78]) { rod(c, w * sx, h * 0.12, w * sx, h * 0.95, w * 0.06, '#aab2c4'); metal(c, w * (sx - 0.1), h * 0.93, w * 0.2, h * 0.07, dark, 0.03); } // mastro vai até o chão com sapatas: a torre se apoia nelas e a broca entra no solo
      c.strokeStyle = '#7e879b'; c.lineWidth = 0.035; for (let k = 0; k < 4; k++) { const y0 = h * (0.12 + k * 0.125), y1 = y0 + h * 0.125; c.beginPath(); c.moveTo(w * 0.22, k % 2 ? y1 : y0); c.lineTo(w * 0.78, k % 2 ? y0 : y1); c.stroke(); }
      const ph = o && o.t != null ? o.t : 0; metal(c, w * 0.3, h * 0.3, w * 0.4, h * 0.2, '#c9a24a', 0.04); metal(c, w * 0.38, h * 0.5, w * 0.24, h * 0.1, steel, 0.04);
      const bx = w * 0.5, bw = w * 0.1; c.fillStyle = '#6a7388'; c.beginPath(); c.moveTo(bx - bw, h * 0.6); c.lineTo(bx + bw, h * 0.6); c.lineTo(bx, h * 0.97); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = '#d6dbe6'; c.lineWidth = 0.035; for (let k = 0; k < 5; k++) { const y = h * (0.64 + k * 0.065); c.beginPath(); c.moveTo(bx - bw * (1 - k * 0.19), y + (k % 2) * 0.02); c.lineTo(bx + bw * (1 - k * 0.19), y + 0.04 - (k % 2) * 0.02); c.stroke(); }
      hazard(c, w * 0.1, h * 0.015, w * 0.8, h * 0.07, 0.12, '#d9b23c', '#1a1f2e');
    } else if (id === 'isru') { // refinaria: tanque cilíndrico, funil de entrada de rocha, serpentina e chaminé
      metal(c, w * 0.06, 0, w * 0.88, h * 0.1, dark, 0.04);
      const g2 = c.createLinearGradient(w * 0.12, 0, w * 0.62, 0); g2.addColorStop(0, '#9c917c'); g2.addColorStop(0.4, '#e6dcc4'); g2.addColorStop(1, '#8c826d');
      c.fillStyle = g2; rr(c, w * 0.12, h * 0.16, w * 0.5, h * 0.7, w * 0.12); c.fill(); c.stroke();
      c.strokeStyle = '#6a604e'; c.lineWidth = 0.04; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(w * 0.12, h * (0.16 + 0.7 * k / 4)); c.lineTo(w * 0.62, h * (0.16 + 0.7 * k / 4)); c.stroke(); }
      c.fillStyle = '#4a5266'; c.beginPath(); c.moveTo(w * 0.66, h * 0.12); c.lineTo(w * 0.96, h * 0.12); c.lineTo(w * 0.86, h * 0.34); c.lineTo(w * 0.76, h * 0.34); c.closePath(); c.fill(); c.stroke();
      rod(c, w * 0.81, h * 0.34, w * 0.81, h * 0.5, w * 0.05, '#aab2c4'); rod(c, w * 0.81, h * 0.5, w * 0.62, h * 0.55, w * 0.04, '#aab2c4');
      c.fillStyle = '#3aa86b'; c.beginPath(); c.arc(w * 0.74, h * 0.72, h * 0.04, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#d9b23c'; c.fillRect(w * 0.68, h * 0.8, w * 0.26, h * 0.06);
      for (const sx of [0.2, 0.56]) rod(c, w * sx, h * 0.84, w * sx, h * 0.94, w * 0.05, '#aab2c4'); metal(c, w * 0.06, h * 0.93, w * 0.88, h * 0.07, dark, 0.03); // berço com esqui: a refinaria assenta reta no chão
      rod(c, w * 0.5, h * 0.86, w * 0.5, h * 0.95, w * 0.07, '#c9bba0');
    } else if (id === 'winch') { // tambor com cabo, braço articulado e gancho
      metal(c, 0, h * 0.5, w, h * 0.5, dark, 0.04); bolt(c, w * 0.1, h * 0.9, 0.022); bolt(c, w * 0.9, h * 0.9, 0.022);
      c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(w * 0.34, h * 0.55, h * 0.26, 0, 7); c.fill(); c.stroke();
      c.strokeStyle = '#6a5a2a'; c.lineWidth = 0.035; for (let k = 1; k < 4; k++) { c.beginPath(); c.arc(w * 0.34, h * 0.55, h * 0.26 * k / 4, 0, 7); c.stroke(); }
      c.fillStyle = '#2b3347'; c.beginPath(); c.arc(w * 0.34, h * 0.55, h * 0.05, 0, 7); c.fill(); c.strokeStyle = '#0e1322'; c.lineWidth = 0.04; c.stroke();
      rod(c, w * 0.52, h * 0.5, w * 0.9, h * 0.2, w * 0.07, '#aab2c4'); rod(c, w * 0.9, h * 0.2, w * 0.9, h * 0.04, w * 0.025, '#e8ecf6');
      c.strokeStyle = '#0e1322'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(w * 0.86, h * 0.04); c.quadraticCurveTo(w * 0.98, h * 0.1, w * 0.9, h * 0.1); c.stroke();
    } else if (id === 'rail') { // trilho: duas barras paralelas com bobinas e carro
      metal(c, 0, 0, w, h * 0.06, dark, 0.04);
      for (const sx of [0.16, 0.74]) { c.fillStyle = '#8f98ab'; c.fillRect(w * sx, h * 0.06, w * 0.1, h * 0.92); c.strokeRect(w * sx, h * 0.06, w * 0.1, h * 0.92); }
      for (let k = 0; k < 7; k++) { const y = h * (0.12 + k * 0.125); c.fillStyle = k % 2 ? '#3d78c9' : '#5b93df'; rr(c, w * 0.04, y, w * 0.92, h * 0.07, 0.04); c.fill(); c.stroke(); }
      metal(c, w * 0.3, h * 0.82, w * 0.4, h * 0.12, '#d9b23c', 0.04); c.fillStyle = '#3aa86b'; c.beginPath(); c.arc(w * 0.5, h * 0.88, h * 0.02, 0, 7); c.fill();
    } else if (id === 'harpoon') { // tubo lançador com ponta farpada e cabo
      metal(c, w * 0.2, 0, w * 0.6, h * 0.5, dark, 0.04); rod(c, w * 0.5, h * 0.5, w * 0.5, h * 0.82, w * 0.12, '#cfd6e6');
      c.fillStyle = '#e8ecf6'; c.beginPath(); c.moveTo(w * 0.5, h); c.lineTo(w * 0.15, h * 0.76); c.lineTo(w * 0.42, h * 0.8); c.lineTo(w * 0.42, h * 0.72); c.lineTo(w * 0.58, h * 0.72); c.lineTo(w * 0.58, h * 0.8); c.lineTo(w * 0.85, h * 0.76); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = '#d9b23c'; c.lineWidth = 0.04; c.setLineDash([0.08, 0.06]); c.beginPath(); c.moveTo(w * 0.5, h * 0.2); c.lineTo(w * 0.5, h * 0.72); c.stroke(); c.setLineDash([]);
    } else if (id === 'rotor') { // cubo central com quatro pás e proteção
      metal(c, w * 0.38, h * 0.3, w * 0.24, h * 0.7, dark, 0.04);
      const sp = o && o.t != null ? o.t : 0;
      for (const s of [-1, 1]) { c.fillStyle = 'rgba(140,150,175,.35)'; c.beginPath(); c.ellipse(w * 0.5 + s * w * 0.27, h * 0.14, w * 0.22, h * 0.07, 0, 0, 7); c.fill(); c.strokeStyle = '#0e1322'; c.lineWidth = 0.03; c.stroke();
        rod(c, w * 0.5 + s * w * 0.06, h * 0.2, w * 0.5 + s * w * 0.46, h * 0.14, w * 0.07, '#cfd6e6'); }
      c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(w * 0.5, h * 0.24, h * 0.1, 0, 7); c.fill(); c.strokeStyle = '#0e1322'; c.lineWidth = 0.04; c.stroke(); bolt(c, w * 0.5, h * 0.24, 0.03);
    } else if (id === 'scoop') { // boca de captação cônica com grade e tubo de coleta
      c.fillStyle = '#3d5878'; c.beginPath(); c.moveTo(w * 0.04, 0); c.lineTo(w * 0.96, 0); c.lineTo(w * 0.7, h * 0.62); c.lineTo(w * 0.3, h * 0.62); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#0c1422'; c.beginPath(); c.ellipse(w * 0.5, h * 0.04, w * 0.42, h * 0.05, 0, 0, 7); c.fill(); c.stroke();
      c.strokeStyle = '#9fb4cc'; c.lineWidth = 0.035; for (let k = 1; k < 5; k++) { c.beginPath(); c.moveTo(w * (0.04 + 0.92 * k / 5), h * 0.04); c.lineTo(w * (0.3 + 0.4 * k / 5), h * 0.6); c.stroke(); }
      metal(c, w * 0.4, h * 0.62, w * 0.2, h * 0.38, dark, 0.04); rod(c, w * 0.5, h * 0.8, w * 0.9, h * 0.8, w * 0.05, '#aab2c4');
    } else if (id === 'ant_mirror') { // prato segmentado: bojo prateado, interior côncavo com nervuras, alimentador no foco
      metal(c, w * 0.4, h * 0.72, w * 0.2, h * 0.28, dark, 0.04); rod(c, w * 0.5, h * 0.74, w * 0.5, h * 0.62, w * 0.06, '#aab2c4');
      const cx = w * 0.5, rx = w * 0.47, ry = h * 0.13, ty = h * 0.34, g2 = c.createLinearGradient(0, ty, 0, h * 0.74); g2.addColorStop(0, '#e9edf5'); g2.addColorStop(1, '#7f889c');
      c.fillStyle = g2; c.beginPath(); c.moveTo(cx - rx, ty); c.quadraticCurveTo(cx, h * 0.98, cx + rx, ty); c.ellipse(cx, ty, rx, ry, 0, 0, Math.PI, true); c.closePath(); c.fill(); c.stroke();
      const g3 = c.createRadialGradient(cx, ty, 0.02, cx, ty, rx); g3.addColorStop(0, '#f6f8fc'); g3.addColorStop(1, '#9aa3b8'); c.fillStyle = g3; c.beginPath(); c.ellipse(cx, ty, rx, ry, 0, 0, 7); c.fill(); c.stroke();
      c.strokeStyle = '#6a7388'; c.lineWidth = 0.03; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 8 * 2; c.beginPath(); c.moveTo(cx, ty); c.lineTo(cx + Math.cos(a) * rx * 0.96, ty + Math.sin(a) * ry * 0.96); c.stroke(); }
      rod(c, cx, ty, cx, h * 0.06, w * 0.035, '#cfd6e6'); c.fillStyle = '#d9b23c'; c.beginPath(); c.arc(cx, h * 0.06, w * 0.06, 0, 7); c.fill(); c.strokeStyle = '#0e1322'; c.lineWidth = 0.03; c.stroke();
    } else if (def.legDrop) { // perna de pistão: dobrada para cima junto ao casco; ao abrir a articulação gira para baixo e o pistão estica na diagonal (geometria em Sim.legGeom)
      const G = window.OFSim.legGeom(def), e = o && o.ext != null ? clamp(o.ext, 0, 1) : 0; if (o && o.anch === 'R') { c.translate(w, 0); c.scale(-1, 1); }
      const phi = e * (Math.PI - G.th), L = G.Lc + (G.Lo - G.Lc) * e, dx = Math.sin(phi), dy = -Math.cos(phi), fx = G.hx + L * dx, fy = G.hy + L * dy, tele = !!def.tele;
      metal(c, 0, G.my0, G.mx1, G.my1 - G.my0, dark, 0.04); bolt(c, 0.07, G.my0 + 0.1, 0.022); bolt(c, 0.07, G.hy - 0.1, 0.022); // placa de fixação no casco
      const K = G.k, segs = (tele ? [[0, 0.36, 0.22], [0.34, 0.68, 0.17], [0.66, 1, 0.12]] : [[0, 0.55, 0.2], [0.52, 1, 0.13]]).map(([a, b, t]) => [a, b, t * K]);
      for (const [a, b, th] of segs) { const bb = b < 1 ? b : 1 - 0.09 / L; rod(c, G.hx + L * dx * a, G.hy + L * dy * a, G.hx + L * dx * bb, G.hy + L * dy * bb, th, a === 0 ? '#aab2c4' : steel); /* a ponta do último tubo fica sob a sapata */ if (b < 1) { const cx = G.hx + L * dx * b, cy = G.hy + L * dy * b; c.save(); c.translate(cx, cy); c.rotate(Math.atan2(dy, dx)); c.fillStyle = tele ? '#c9a24a' : '#9a8a5a'; c.fillRect(-0.04, -th * 0.62, 0.08, th * 1.24); c.strokeRect(-0.04, -th * 0.62, 0.08, th * 1.24); c.restore(); } }
      c.fillStyle = '#2b3347'; c.beginPath(); c.arc(G.hx, G.hy, 0.13 * G.k, 0, 7); c.fill(); c.stroke(); bolt(c, G.hx, G.hy, 0.035); // articulação
      c.save(); c.translate(fx, fy); c.rotate((Math.atan2(dy, dx) + Math.PI / 2) * (1 - e)); metal(c, -G.fw, -0.03 * G.k, G.fw * 2, 0.07 * G.k, '#5b6479', 0.03); if (tele) hazard(c, -G.fw * 0.8, -0.01, G.fw * 1.6, 0.04, 0.08, '#d9b23c', '#1a1f2e'); c.restore();
    } else if (id === 'eng_side') { // nacele com placa de fixação e bocal em sino
      metal(c, 0, h * 0.04, w * 0.14, h * 0.52, dark, 0.03); metal(c, w * 0.86, h * 0.04, w * 0.14, h * 0.52, dark, 0.03);
      for (const yy of [0.1, 0.5]) { bolt(c, w * 0.07, h * yy, 0.022); bolt(c, w * 0.93, h * yy, 0.022); }
      c.fillStyle = steel; c.fillRect(w * 0.12, h * 0.18, w * 0.76, h * 0.07); c.fillRect(w * 0.12, h * 0.4, w * 0.76, h * 0.07); c.strokeRect(w * 0.12, h * 0.18, w * 0.76, h * 0.07); c.strokeRect(w * 0.12, h * 0.4, w * 0.76, h * 0.07);
      metal(c, w * 0.24, h * 0.06, w * 0.52, h * 0.5, '#9aa3b6', 0.06); c.strokeStyle = 'rgba(255,255,255,.35)'; line(c, w * 0.3, h * 0.12, w * 0.3, h * 0.5, 'rgba(255,255,255,.3)', 0.03);
      c.strokeStyle = '#0e1322'; c.lineWidth = 0.04; const g = c.createLinearGradient(w * 0.1, 0, w * 0.9, 0); g.addColorStop(0, '#3a3e45'); g.addColorStop(0.3, '#8d939b'); g.addColorStop(0.45, '#6a7078'); g.addColorStop(1, '#2b2f35'); c.fillStyle = g;
      c.beginPath(); c.moveTo(w * 0.32, h * 0.56); c.lineTo(w * 0.68, h * 0.56); c.lineTo(w * 0.9, h * 0.98); c.lineTo(w * 0.1, h * 0.98); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 0.03; for (const yy of [0.7, 0.84]) { const k = (yy - 0.56) / 0.42; line(c, w * (0.32 - 0.22 * k), h * yy, w * (0.68 + 0.22 * k), h * yy, 'rgba(255,255,255,.18)', 0.03); }
      c.fillStyle = '#120c08'; c.beginPath(); c.ellipse(w / 2, h * 0.97, w * 0.38, h * 0.025, 0, 0, 7); c.fill();
    } else if (isRcs) { // bloco de RCS: caixa central, quatro bicos e orelhas de fixação até a borda
      const mini = def.look === 'mini', bw = w * (mini ? 0.34 : 0.44), bx = (w - bw) / 2, by = h * (mini ? 0.3 : 0.24), bh = h * (mini ? 0.4 : 0.52);
      metal(c, 0, h * 0.3, bx + 0.02, h * 0.4, dark, 0.03); metal(c, bx + bw - 0.02, h * 0.3, w - bx - bw + 0.02, h * 0.4, dark, 0.03);
      bolt(c, w * 0.07, h * 0.38, 0.02); bolt(c, w * 0.07, h * 0.62, 0.02); bolt(c, w * 0.93, h * 0.38, 0.02); bolt(c, w * 0.93, h * 0.62, 0.02);
      const nz = (x, y, dx, dy) => { const l = mini ? 0.12 : 0.17, s = mini ? 0.07 : 0.1; c.fillStyle = '#b77438'; c.beginPath(); c.moveTo(x - dy * s * 0.6, y + dx * s * 0.6); c.lineTo(x + dx * l - dy * s, y + dy * l + dx * s); c.lineTo(x + dx * l + dy * s, y + dy * l - dx * s); c.lineTo(x + dy * s * 0.6, y - dx * s * 0.6); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#140d08'; c.beginPath(); c.arc(x + dx * l, y + dy * l, s * 0.8, 0, 7); c.fill(); };
      nz(bx, h / 2, -1, 0); nz(bx + bw, h / 2, 1, 0); nz(w / 2, by, 0, -1); nz(w / 2, by + bh, 0, 1);
      metal(c, bx, by, bw, bh, '#aab2c4', 0.06); c.fillStyle = '#7d8699'; c.fillRect(bx + 0.02, h * 0.46, bw - 0.04, h * 0.06); bolt(c, bx + 0.05, by + 0.05, 0.018); bolt(c, bx + bw - 0.05, by + 0.05, 0.018);
    } else if (t === 'solar') { // painel em gomos: moldura metálica, células azuis com barramentos, dobradiças
      const ex = o && o.ext != null ? clamp(o.ext, 0, 1) : 1, fromR = o && o.anch === 'R', n = Math.max(2, Math.round(w)), pwFull = w / n, e2 = 0.07 + 0.93 * ex, pw = pwFull * e2, tot = pw * n;
      c.save(); if (fromR) { c.translate(w, 0); c.scale(-1, 1); }
      metal(c, 0, h * 0.3, 0.16, h * 0.4, dark, 0.03); bolt(c, 0.08, h * 0.4, 0.02); bolt(c, 0.08, h * 0.6, 0.02);
      rod(c, 0.12, h / 2, Math.max(tot, 0.3), h / 2, 0.05, '#7d869a');
      for (let k = 0; k < n; k++) { const x = 0.12 + k * (tot - 0.12) / n, sw = Math.max(0.04, (tot - 0.12) / n);
        const m = Math.min(0.05, sw * 0.25); c.fillStyle = '#9aa3b4'; c.fillRect(x, 0.02, sw, h - 0.04); c.strokeRect(x, 0.02, sw, h - 0.04);
        const g = c.createLinearGradient(x, 0, x + sw, h); g.addColorStop(0, '#2d58b5'); g.addColorStop(0.5, '#173d86'); g.addColorStop(1, '#0d2559'); c.fillStyle = g; c.fillRect(x + m, 0.02 + m, Math.max(0.01, sw - 2 * m), h - 0.04 - 2 * m);
        if (sw > 0.35) { c.strokeStyle = 'rgba(170,200,245,.45)'; c.lineWidth = 0.012; const cols = Math.max(2, Math.round(sw / 0.2)), rows = Math.max(2, Math.round(h / 0.2)); for (let i = 1; i < cols; i++) line(c, x + m + (sw - 2 * m) * i / cols, 0.02 + m, x + m + (sw - 2 * m) * i / cols, h - 0.02 - m, 'rgba(170,200,245,.45)', 0.012); for (let j = 1; j < rows; j++) line(c, x + m, 0.02 + m + (h - 0.04 - 2 * m) * j / rows, x + sw - m, 0.02 + m + (h - 0.04 - 2 * m) * j / rows, 'rgba(170,200,245,.45)', 0.012); c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.moveTo(x + m, 0.02 + m); c.lineTo(x + sw * 0.55, 0.02 + m); c.lineTo(x + m, h * 0.6); c.closePath(); c.fill(); c.strokeStyle = '#0e1322'; c.lineWidth = 0.04; }
        if (k) { c.fillStyle = '#6d768a'; c.fillRect(x - 0.025, h * 0.4, 0.05, h * 0.2); c.strokeRect(x - 0.025, h * 0.4, 0.05, h * 0.2); } }
      c.restore();
    }
    c.restore(); return true;
  }
  function drawArt(c, def, w, h, o) { drawArt0(c, def, w, h, o); if (needsMount(def)) mounts(c, def, w, h); }
  function drawArt0(c, def, w, h, o) {
    o = o || {}; const P = resolvePaint(o.paint), col = def.color || '#aab', OL = 'rgba(22,26,34,.5)', t = def.type, sh = def.shape || 'rect', acc = P.acc, ink = lum(P.hull) > 0.5 ? 'rgba(20,26,44,.7)' : 'rgba(250,244,228,.85)';
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = 0.03; c.strokeStyle = OL;
    if (artNew(c, def, w, h, o)) {
    } else if (t === 'engine') {
      const hb = h * 0.62, tw = w * 0.66, bx0 = (w - tw) / 2, big = w > 3, bell = mix(col, '#5b6068', 0.8);
      // pernas do injetor + bocal
      c.beginPath(); c.moveTo(bx0, hb); c.lineTo(bx0 + tw, hb); c.lineTo(w * 0.98, 0); c.lineTo(w * 0.02, 0); c.closePath();
      c.fillStyle = cyl(c, 0, w, bell); c.fill(); c.fillStyle = cylOver(c, 0, w); c.fill();
      c.save(); c.clip();
      // tubos de resfriamento e anéis de reforço
      for (let k = 1; k < (big ? 15 : 9); k++) { const f = k / (big ? 15 : 9); line(c, bx0 + tw * f, hb, w * (0.02 + 0.96 * f), 0, 'rgba(10,12,16,.16)', 0.015); }
      for (const f of [0.28, 0.6]) { const y = hb * f, xl = w * 0.02 + (bx0 - w * 0.02) * f; c.fillStyle = shade(bell, -0.3); c.fillRect(xl, y - 0.03, w - 2 * xl, 0.06); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(xl, y + 0.035, w - 2 * xl, 0.02); }
      { const ht = c.createLinearGradient(0, hb, 0, hb * 0.35); ht.addColorStop(0, 'rgba(120,90,190,.32)'); ht.addColorStop(0.45, 'rgba(200,150,70,.22)'); ht.addColorStop(1, 'rgba(200,150,70,0)'); c.fillStyle = ht; c.fillRect(0, hb * 0.35, w, hb * 0.65); } // marca de calor
      const sg = c.createLinearGradient(0, 0, 0, hb); sg.addColorStop(0, 'rgba(8,9,12,.55)'); sg.addColorStop(0.5, 'rgba(20,22,28,.18)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sg; c.fillRect(0, 0, w, hb);
      c.restore(); c.strokeStyle = OL; c.lineWidth = 0.06; c.beginPath(); c.moveTo(bx0, hb); c.lineTo(bx0 + tw, hb); c.lineTo(w * 0.98, 0); c.lineTo(w * 0.02, 0); c.closePath(); c.stroke();
      // boca do bocal: brilho laranja
      const g = c.createRadialGradient(w / 2, 0.02, 0.05, w / 2, 0.02, w * 0.46); g.addColorStop(0, '#5a2a12'); g.addColorStop(0.6, '#1c1010'); g.addColorStop(1, '#07080b');
      c.fillStyle = g; c.beginPath(); c.ellipse(w / 2, 0.035, w * 0.46, h * 0.07, 0, 0, 7); c.fill(); c.strokeStyle = '#8b9098'; c.lineWidth = 0.03; c.stroke();
      // cabeça do injetor + turbobombas
      c.strokeStyle = OL; c.lineWidth = 0.06; c.fillStyle = cyl(c, 0, w, '#40454d'); c.fillRect(w * 0.06, hb - 0.02, w * 0.88, h - hb + 0.02); c.strokeRect(w * 0.06, hb - 0.02, w * 0.88, h - hb + 0.02);
      for (const sd of [0, 1]) { const px = sd ? w * 0.78 : w * 0.1, pw = w * 0.14; c.fillStyle = cyl(c, px, px + pw, '#9aa0a8'); rr(c, px, hb + (h - hb) * 0.1, pw, (h - hb) * 0.78, 0.05); c.fill(); c.stroke(); }
      line(c, w * 0.26, hb + (h - hb) * 0.5, w * 0.74, hb + (h - hb) * 0.5, 'rgba(255,255,255,.28)', 0.03);
      bolts(c, [w * 0.3, w * 0.42, w * 0.58, w * 0.7], h - 0.1, 0.03);
    } else if (t === 'srb') {
      const rt = 'rgba(12,16,30,.55)';
      c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, h * 0.82); c.quadraticCurveTo(w, h * 0.985, w / 2, h); c.quadraticCurveTo(0, h * 0.985, 0, h * 0.82); c.closePath();
      c.fillStyle = cyl(c, 0, w, '#e7e8eb'); c.fill(); c.save(); c.clip();
      // chevrons brancos
      c.fillStyle = 'rgba(0,0,0,0)'; const cy0 = h * 0.4, ch = h * 0.12; c.beginPath(); c.moveTo(0, cy0); c.lineTo(w / 2, cy0 - ch); c.lineTo(w, cy0); c.lineTo(w, cy0 + ch * 0.55); c.lineTo(w / 2, cy0 - ch * 0.45); c.lineTo(0, cy0 + ch * 0.55); c.closePath(); c.fill();
      c.fillStyle = 'rgba(0,0,0,0)'; c.beginPath(); c.moveTo(0, cy0 - ch * 1.3); c.lineTo(w / 2, cy0 - ch * 2.3); c.lineTo(w, cy0 - ch * 1.3); c.lineTo(w, cy0 - ch * 0.75); c.lineTo(w / 2, cy0 - ch * 1.75); c.lineTo(0, cy0 - ch * 0.75); c.closePath(); c.fill();
      c.fillStyle = rt; c.fillRect(0, h * 0.2, w, 0.07); c.fillRect(0, h * 0.7, w, 0.07);
      c.fillStyle = '#30343b'; c.fillRect(0, 0, w, h * 0.06); c.fillStyle = 'rgba(12,16,30,.35)'; c.fillRect(0, h * 0.45, w, 0.04);
      // ponta escura
      c.fillStyle = 'rgba(14,16,28,.72)'; c.beginPath(); c.moveTo(0, h * 0.9); c.quadraticCurveTo(w / 2, h * 0.84, w, h * 0.9); c.lineTo(w, h); c.lineTo(0, h); c.fill();
      c.fillStyle = cylOver(c, 0, w); c.fillRect(0, 0, w, h); c.restore(); c.stroke();
    } else if (t === 'fin') { // aleta enflechada: raiz aparafusada no casco, bordo de ataque curvo com reforço, painéis e faixa da pintura
      if (o && o.anch === 'R') { c.translate(w, 0); c.scale(-1, 1); } // à esquerda do eixo a raiz fica à direita
      const fc = (def.color === '#8b93a3' || !def.color) ? mix(P.hull, '#8a93a6', 0.25) : def.color, rp = w * 0.16, tipY = h * 0.72;
      const blade = () => { c.beginPath(); c.moveTo(rp * 0.6, 0); c.lineTo(w * 0.97, 0); c.quadraticCurveTo(w, 0, w, h * 0.03); c.lineTo(w, tipY - h * 0.03); c.quadraticCurveTo(w, tipY + h * 0.02, w * 0.9, tipY + h * 0.05); c.quadraticCurveTo(w * 0.42, h * 0.95, rp * 0.6, h); c.closePath(); };
      blade(); let g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, shade(fc, -0.32)); g.addColorStop(0.45, fc); g.addColorStop(1, shade(fc, 0.12)); c.fillStyle = g; c.fill();
      c.save(); blade(); c.clip();
      g = c.createLinearGradient(w * 0.2, h, w, tipY * 0.6); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.75, 'rgba(255,255,255,.10)'); g.addColorStop(1, 'rgba(255,255,255,.26)'); c.fillStyle = g; c.fillRect(0, 0, w, h); // luz no bordo de ataque
      c.fillStyle = acc; c.beginPath(); c.moveTo(w, h * 0.18); c.lineTo(w, h * 0.3); c.lineTo(0, h * 0.62); c.lineTo(0, h * 0.5); c.closePath(); c.fill(); // faixa diagonal na cor do casco
      c.fillStyle = 'rgba(10,12,24,.18)'; c.beginPath(); c.moveTo(w, h * 0.3); c.lineTo(w, h * 0.32); c.lineTo(0, h * 0.64); c.lineTo(0, h * 0.62); c.closePath(); c.fill();
      for (const fx of [0.46, 0.74]) line(c, w * fx, 0.02, w * fx, h, 'rgba(10,12,24,.3)', 0.025); // longarinas
      line(c, rp, h * 0.36, w, h * 0.36 - (w - rp) * 0.35, 'rgba(10,12,24,.22)', 0.02); // nervura
      c.fillStyle = 'rgba(10,12,24,.55)'; c.fillRect(0, 0, w, h * 0.045); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, h * 0.045, w, 0.025); // bordo de fuga (atuador)
      c.restore();
      c.strokeStyle = OL; c.lineWidth = 0.05; blade(); c.stroke();
      c.strokeStyle = 'rgba(236,240,248,.85)'; c.lineWidth = 0.055; c.lineCap = 'round'; c.beginPath(); c.moveTo(w * 0.985, tipY - h * 0.02); c.quadraticCurveTo(w * 0.985, tipY + h * 0.02, w * 0.9, tipY + h * 0.05); c.quadraticCurveTo(w * 0.42, h * 0.94, rp * 0.75, h * 0.985); c.stroke(); c.lineCap = 'butt'; // reforço do bordo de ataque
      metal(c, 0, h * 0.02, rp, h * 0.96, '#5a6378', 0.03); // placa de raiz
      for (let k = 0; k < 4; k++) bolt(c, rp * 0.5, h * (0.12 + k * 0.25), 0.028);
    } else if (t === 'rcs' && def.look === 'wheel') { // roda de reação: caixa com volante visível
      c.fillStyle = cyl(c, 0, w, mix(PAL.navy, '#8a93ad', 0.3)); rr(c, w * 0.1, h * 0.1, w * 0.8, h * 0.8, 0.08); c.fill(); c.stroke();
      c.fillStyle = '#0d1226'; c.beginPath(); c.arc(w / 2, h / 2, Math.min(w, h) * 0.32, 0, 7); c.fill(); c.strokeStyle = PAL.gold; c.lineWidth = 0.04; c.stroke(); c.strokeStyle = OL; c.lineWidth = 0.06;
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; line(c, w / 2, h / 2, w / 2 + Math.cos(a) * w * 0.3, h / 2 + Math.sin(a) * w * 0.3, 'rgba(200,215,255,.8)', 0.04); }
      c.fillStyle = PAL.gold; c.beginPath(); c.arc(w / 2, h / 2, 0.07, 0, 7); c.fill();
    } else if (t === 'rcs' && def.look === 'ring') { // anel com quatro bicos
      c.fillStyle = cyl(c, 0, w, P.hull); rr(c, 0, h * 0.2, w, h * 0.6, 0.06); c.fill(); c.stroke(); stripe(c, w, h * 0.45, h * 0.1, P.acc2);
      for (const fx of [0.08, 0.3, 0.7, 0.92]) { c.fillStyle = mix(PAL.navy, PAL.copper, 0.3); c.beginPath(); c.moveTo(w * fx - 0.12, h * 0.2); c.lineTo(w * fx + 0.12, h * 0.2); c.lineTo(w * fx + 0.07, h * 0.04); c.lineTo(w * fx - 0.07, h * 0.04); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(w * fx - 0.12, h * 0.8); c.lineTo(w * fx + 0.12, h * 0.8); c.lineTo(w * fx + 0.07, h * 0.96); c.lineTo(w * fx - 0.07, h * 0.96); c.closePath(); c.fill(); c.stroke(); }
    } else if (t === 'rcs' && def.look === 'mini') { // bico compacto
      c.fillStyle = cyl(c, 0, w, P.hull); rr(c, w * 0.28, h * 0.3, w * 0.44, h * 0.4, 0.05); c.fill(); c.stroke();
      for (const sd of [0, 1]) { const x0 = sd ? w * 0.72 : w * 0.28, dx = sd ? 1 : -1; c.beginPath(); c.moveTo(x0, h * 0.4); c.lineTo(x0 + dx * w * 0.16, h * 0.32); c.lineTo(x0 + dx * w * 0.16, h * 0.68); c.lineTo(x0, h * 0.6); c.closePath(); c.fillStyle = mix(PAL.navy, PAL.copper, 0.25); c.fill(); c.stroke(); }
    } else if (t === 'rcs') {
      c.fillStyle = cyl(c, 0, w, P.hull); rr(c, w * 0.18, h * 0.16, w * 0.64, h * 0.68, 0.06); c.fill(); c.stroke();
      stripe(c, w, h * 0.46, h * 0.12, P.acc2); c.save(); rr(c, w * 0.18, h * 0.16, w * 0.64, h * 0.68, 0.06); c.clip(); c.fillStyle = cylOver(c, w * 0.18, w * 0.82); c.fillRect(0, 0, w, h); c.restore();
      for (const sd of [0, 1]) { const x0 = sd ? w * 0.82 : w * 0.18, dx = sd ? 1 : -1; c.beginPath(); c.moveTo(x0, h * 0.3); c.lineTo(x0 + dx * w * 0.2, h * 0.16); c.lineTo(x0 + dx * w * 0.2, h * 0.84); c.lineTo(x0, h * 0.7); c.closePath(); c.fillStyle = mix(PAL.navy, PAL.copper, 0.25); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,200,120,.75)'; c.fillRect(x0 + dx * w * 0.2 - (sd ? 0.025 : -0.0), h * 0.3, 0.03, h * 0.4); }
    } else if (t === 'decoupler' && def.port) {
      c.fillStyle = cyl(c, 0, w, mix(PAL.navy, '#8a93ad', 0.35)); c.fillRect(0, 0, w, h); c.strokeRect(0, 0, w, h);
      c.fillStyle = 'rgba(8,10,20,.85)'; rr(c, w * 0.1, h * 0.26, w * 0.8, h * 0.48, 0.08); c.fill(); c.strokeStyle = PAL.gold; c.lineWidth = 0.035; c.stroke(); c.strokeStyle = OL; c.lineWidth = 0.06;
      for (let k = 0; k < 6; k++) { c.fillStyle = k % 3 === 1 ? '#7fe08b' : 'rgba(255,214,120,.9)'; c.beginPath(); c.arc(w * (0.2 + k * 0.12), h * 0.5, 0.04, 0, 7); c.fill(); }
      c.fillStyle = PAL.gold; c.beginPath(); c.moveTo(w * 0.03, h * 0.9); c.lineTo(w * 0.1, h * 0.9); c.lineTo(w * 0.065, h * 0.78); c.fill(); c.beginPath(); c.moveTo(w * 0.97, h * 0.9); c.lineTo(w * 0.9, h * 0.9); c.lineTo(w * 0.935, h * 0.78); c.fill();
      line(c, 0, h * 0.1, w, h * 0.1, 'rgba(255,255,255,.35)', 0.03); c.fillStyle = cylOver(c, 0, w); c.fillRect(0, 0, w, h);
    } else if (t === 'decoupler') {
      c.fillStyle = cyl(c, 0, w, '#3b3f46'); c.fillRect(0, 0, w, h);
      for (let k = 1, n = Math.max(6, Math.round(w / 0.14)); k < n; k++) { const x = w * k / n; line(c, x, h * 0.18, x, h * 0.82, 'rgba(0,0,0,.28)', 0.02); line(c, x + 0.02, h * 0.18, x + 0.02, h * 0.82, 'rgba(255,255,255,.07)', 0.012); }
      line(c, 0, h * 0.5, w, h * 0.5, 'rgba(10,12,16,.6)', 0.025); c.fillStyle = '#d9b23c'; for (const fx of def.radial ? [0.5] : [0.12, 0.88]) c.fillRect(w * fx - 0.03, h * 0.38, 0.06, h * 0.24); // marcas de alinhamento
      bolts(c, def.radial ? [w * 0.5, w * 0.5, w * 0.5] : [w * 0.1, w * 0.26, w * 0.42, w * 0.58, w * 0.74, w * 0.9], def.radial ? 0 : h * 0.15, 0.035);
      if (!def.radial) bolts(c, [w * 0.1, w * 0.26, w * 0.42, w * 0.58, w * 0.74, w * 0.9], h * 0.85, 0.035);
      c.fillStyle = cylOver(c, 0, w); c.fillRect(0, 0, w, h); c.strokeRect(0, 0, w, h);
    } else if (t === 'pod' && def.flat) { // cápsula de topo plano: casco cilíndrico, janela, anéis de encaixe em cima e embaixo
      const hc = P.hull;
      c.fillStyle = cyl(c, 0, w, hc); rr(c, 0, 0, w, h, 0.08); c.fill(); c.save(); c.clip();
      c.fillStyle = '#2a2623'; c.fillRect(0, 0, w, h * 0.1); c.fillStyle = cyl(c, 0, w, '#353a42'); c.fillRect(0, h * 0.86, w, h * 0.14); stripe(c, w, h * 0.2, h * 0.07, P.acc2);
      c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, h * 0.93, w, h * 0.07); line(c, 0, h * 0.93, w, h * 0.93, 'rgba(255,255,255,.4)', 0.025);
      c.fillStyle = cylOver(c, 0, w); c.fillRect(0, 0, w, h); c.restore(); c.stroke();
      const cx = w / 2, cy = h * 0.5, r = Math.min(w, h) * 0.17;
      c.fillStyle = '#3b4048'; c.beginPath(); c.arc(cx, cy, r * 1.3, 0, 7); c.fill(); c.stroke();
      const g = c.createLinearGradient(cx - r, cy + r, cx + r, cy - r); g.addColorStop(0, '#07101c'); g.addColorStop(0.55, '#1b3a5c'); g.addColorStop(1, '#6aa0cf'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); c.stroke();
    } else if (t === 'pod') {
      const hc = P.hull, ctip = !!def.chuteTip; c.save(); if (ctip) { c.beginPath(); c.moveTo(-0.1, -0.1); c.lineTo(w + 0.1, -0.1); c.lineTo(w + 0.1, h * 0.86); c.quadraticCurveTo(w * 0.5, h * 0.8, -0.1, h * 0.86); c.closePath(); c.clip(); } // cápsula com paraquedas: casco até onde começa a ponta
      c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, h * 0.38); c.quadraticCurveTo(w * 0.98, h * 0.72, w * 0.7, h * 0.92); c.quadraticCurveTo(w * 0.5, h * 1.02, w * 0.3, h * 0.92); c.quadraticCurveTo(w * 0.02, h * 0.72, 0, h * 0.38); c.closePath();
      c.fillStyle = cyl(c, 0, w, hc); c.fill(); c.save(); c.clip();
      // calota do nariz em cor de sinal
      c.fillStyle = cyl(c, 0, w, '#353a42'); c.beginPath(); c.moveTo(0, h * 0.86); c.quadraticCurveTo(w * 0.5, h * 0.8, w, h * 0.86); c.lineTo(w, h * 1.1); c.lineTo(0, h * 1.1); c.fill();
      // escudo térmico: ladrilhos escuros
      c.fillStyle = '#2a2623'; c.fillRect(0, 0, w, h * 0.12); c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 0.02; for (let x = 0.2; x < w; x += 0.34) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h * 0.12); c.stroke(); } line(c, 0, h * 0.06, w, h * 0.06, 'rgba(255,255,255,.12)', 0.02);
      stripe(c, w, h * 0.2, h * 0.07, P.acc2);
      // emblema + painel
      c.fillStyle = 'rgba(40,44,52,.5)'; c.beginPath(); c.arc(w * 0.2, h * 0.38, w * 0.035, 0, 7); c.fill();
      c.fillStyle = cylOver(c, 0, w); c.fillRect(0, 0, w, h); c.restore(); c.stroke();
      const cx = w / 2, cy = h * 0.55, r = Math.min(w, h) * 0.15;
      c.fillStyle = '#3b4048'; c.beginPath(); c.arc(cx, cy, r * 1.32, 0, 7); c.fill(); c.stroke();
      const g = c.createLinearGradient(cx - r, cy + r, cx + r, cy - r); g.addColorStop(0, '#07101c'); g.addColorStop(0.55, '#1b3a5c'); g.addColorStop(1, '#6aa0cf'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.03; c.beginPath(); c.arc(cx, cy, r * 0.66, 3.5, 4.6); c.stroke();
      c.restore(); if (ctip) { // ponta com a textura do paraquedas (gomos creme e laranja fixos: não seguem a pintura do foguete)
      c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, h * 0.38); c.quadraticCurveTo(w * 0.98, h * 0.72, w * 0.7, h * 0.92); c.quadraticCurveTo(w * 0.5, h * 1.02, w * 0.3, h * 0.92); c.quadraticCurveTo(w * 0.02, h * 0.72, 0, h * 0.38); c.closePath(); c.clip(); c.beginPath(); c.moveTo(-0.1, h * 1.2); c.lineTo(w + 0.1, h * 1.2); c.lineTo(w + 0.1, h * 0.86); c.quadraticCurveTo(w * 0.5, h * 0.8, -0.1, h * 0.86); c.closePath(); c.clip(); c.fillStyle = cyl(c, 0, w, PAL.cream); c.fillRect(0, 0, w, h * 1.2); for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? PAL.cream : PAL.orange; c.fillRect(w * k / 8, 0, w / 8 + 0.01, h * 1.2); } c.fillStyle = cylOver(c, 0, w); c.fillRect(0, 0, w, h * 1.2); c.restore();
      c.strokeStyle = OL; c.lineWidth = 0.06; c.save(); c.beginPath(); c.moveTo(-0.1, h * 1.2); c.lineTo(w + 0.1, h * 1.2); c.lineTo(w + 0.1, h * 0.86); c.quadraticCurveTo(w * 0.5, h * 0.8, -0.1, h * 0.86); c.closePath(); c.clip(); c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, h * 0.38); c.quadraticCurveTo(w * 0.98, h * 0.72, w * 0.7, h * 0.92); c.quadraticCurveTo(w * 0.5, h * 1.02, w * 0.3, h * 0.92); c.quadraticCurveTo(w * 0.02, h * 0.72, 0, h * 0.38); c.closePath(); c.stroke(); c.restore(); c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, h * 0.38); c.quadraticCurveTo(w * 0.98, h * 0.72, w * 0.7, h * 0.92); c.quadraticCurveTo(w * 0.5, h * 1.02, w * 0.3, h * 0.92); c.quadraticCurveTo(w * 0.02, h * 0.72, 0, h * 0.38); c.closePath(); c.clip(); c.beginPath(); c.moveTo(0, h * 0.86); c.quadraticCurveTo(w * 0.5, h * 0.8, w, h * 0.86); c.stroke(); c.restore(); } // contorno só da ponta (o do casco já foi feito; contorno duplo engrossa a borda)
    } else if (t === 'aero' && sh === 'truss') { // treliça de aço vazada: banzos de tubo quadrado, montantes, diagonais na frente e no plano de trás, chapas de nó rebitadas e placas de fixação aparafusadas nas pontas
      const vert = h > w, L = vert ? h : w, T = vert ? w : h, n = Math.max(L >= 2 ? 2 : 1, Math.round(L / Math.min(T, 1.6))), seg = L / n, ch = Math.max(0.07, Math.min(T >= 2 ? 0.17 : 0.13, T * 0.13)), fl = Math.min(0.11, L * 0.07);
      const A = (u, v) => vert ? [v, u] : [u, v], steel = '#a3adc0', back = '#58627a', v0 = ch / 2, v1 = T - ch / 2;
      const tube = (u0, a0, u1, a1, th, base, cap) => { // tubo com contorno, corpo, brilho do lado da luz (em cima/à esquerda) e sombra do outro lado
        const du = u1 - u0, dv = a1 - a0, l = Math.hypot(du, dv) || 1; let nu = -dv / l, nv = du / l; if (nv > 1e-3 || (Math.abs(nv) <= 1e-3 && nu > 0)) { nu = -nu; nv = -nv; }
        const seg2 = (o, lw, col) => { const [x0, y0] = A(u0 + nu * o, a0 + nv * o), [x1, y1] = A(u1 + nu * o, a1 + nv * o); c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
        c.lineCap = cap || 'butt'; seg2(0, th + 0.045, '#0e1322'); seg2(0, th, base); seg2(th * 0.24, th * 0.3, shade(base, -0.38)); seg2(-th * 0.22, th * 0.26, shade(base, 0.5)); };
      const box = (u, a, du, dv) => { const [x, y] = A(u, a), [ww, hh] = vert ? [dv, du] : [du, dv]; return [x, y, ww, hh]; };
      c.save();
      // plano de trás: diagonais no sentido oposto, finas e escuras (dá profundidade à treliça)
      for (let i = 0; i < n; i++) { const up = i % 2 === 1; tube(i * seg + fl * (i === 0), up ? v0 : v1, (i + 1) * seg - fl * (i === n - 1), up ? v1 : v0, ch * 0.5, back); }
      // montantes nos nós internos
      for (let i = 1; i < n; i++) tube(i * seg, v0, i * seg, v1, ch * 0.6, shade(steel, -0.08));
      // diagonais da frente (Warren)
      for (let i = 0; i < n; i++) { const up = i % 2 === 0; tube(i * seg + fl * (i === 0), up ? v0 : v1, (i + 1) * seg - fl * (i === n - 1), up ? v1 : v0, ch * 0.72, steel); }
      // banzos
      for (const e of [v0, v1]) tube(0, e, L, e, ch, steel);
      // chapas de nó (cor da pintura) com rebite
      const gs = ch * 1.55; for (let i = 1; i < n; i++) for (const e of [v0, v1]) { const [x, y, ww, hh] = box(i * seg - gs / 2, e - gs / 2, gs, gs); c.fillStyle = shade(P.acc, -0.12); rr(c, x, y, ww, hh, gs * 0.22); c.fill(); c.strokeStyle = '#0e1322'; c.lineWidth = 0.02; c.stroke(); const [bx, by] = A(i * seg, e); bolt(c, bx, by, ch * 0.2); }
      // placas de fixação nas duas pontas, com faixa da pintura e dois parafusos
      for (const u of [0, L - fl]) { const [x, y, ww, hh] = box(u, 0, fl, T); c.strokeStyle = '#0e1322'; c.lineWidth = 0.025; metal(c, x, y, ww, hh, '#4f586e', 0.02);
        const [sx, sy, sw, sh2] = box(u + fl * 0.3, T * 0.3, fl * 0.4, T * 0.4); c.fillStyle = P.acc; c.fillRect(sx, sy, sw, sh2);
        for (const e of [v0, v1]) { const [bx, by] = A(u + fl / 2, e); bolt(c, bx, by, Math.min(fl, ch) * 0.26); } }
      c.restore();
    } else if (t === 'antenna') { // antena: base com travas + mastro; 'dish' = prato parabólico com alimentador; 'whip' = haste com ponta luminosa
      const hc = P.hull, cx = w / 2;
      c.fillStyle = '#2c3347'; c.fillRect(w * 0.08, h * 0.74, w * 0.84, h * 0.26); c.strokeRect(w * 0.08, h * 0.74, w * 0.84, h * 0.26);
      c.fillStyle = hc; c.fillRect(w * 0.18, h * 0.66, w * 0.64, h * 0.1); c.strokeRect(w * 0.18, h * 0.66, w * 0.64, h * 0.1);
      if (sh === 'dish') {
        const R = Math.min(w * 0.46, h * 0.62), oy = h * 0.66;
        c.fillStyle = '#d6dbe6'; c.beginPath(); c.moveTo(cx - R, oy - R * 0.55); c.quadraticCurveTo(cx, oy + R * 0.25, cx + R, oy - R * 0.55); c.quadraticCurveTo(cx, oy - R * 0.05, cx - R, oy - R * 0.55); c.closePath(); c.fill(); c.stroke();
        c.strokeStyle = 'rgba(40,50,80,.55)'; c.lineWidth = 0.025; for (const f of [-0.5, 0, 0.5]) { c.beginPath(); c.moveTo(cx + f * R, oy - R * 0.42); c.lineTo(cx + f * R * 0.3, oy + R * 0.04); c.stroke(); }
        c.strokeStyle = '#9aa4b8'; c.lineWidth = 0.04; c.beginPath(); c.moveTo(cx, oy + R * 0.02); c.lineTo(cx, oy - R * 1.05); c.stroke();
        c.fillStyle = PAL.gold; c.beginPath(); c.arc(cx, oy - R * 1.08, 0.07, 0, 7); c.fill();
      } else {
        c.strokeStyle = '#9aa4b8'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(cx, h * 0.66); c.lineTo(cx, h * 0.08); c.stroke();
        c.beginPath(); c.moveTo(cx - 0.2, h * 0.34); c.lineTo(cx + 0.2, h * 0.34); c.moveTo(cx - 0.14, h * 0.2); c.lineTo(cx + 0.14, h * 0.2); c.stroke();
        c.fillStyle = PAL.gold; c.beginPath(); c.arc(cx, h * 0.08, 0.06, 0, 7); c.fill();
      }
    } else if (def.look === 'collar') { // anel de junção: faixa metálica com flanges e parafusos
      c.fillStyle = cyl(c, 0, w, mix(col, '#aab4c6', 0.2)); c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, 0, w, h * 0.16); c.fillRect(0, h * 0.84, w, h * 0.16);
      line(c, 0, h * 0.16, w, h * 0.16, 'rgba(255,255,255,.45)', 0.025); line(c, 0, h * 0.84, w, h * 0.84, 'rgba(255,255,255,.3)', 0.025);
      const nb = Math.max(2, Math.round(w * 2.2)); for (let i = 0; i < nb; i++) { c.fillStyle = 'rgba(20,24,36,.7)'; c.beginPath(); c.arc(w * (i + 0.5) / nb, h * 0.5, 0.045, 0, 7); c.fill(); }
      c.fillStyle = cylOver(c, 0, w); c.fillRect(0, 0, w, h); c.strokeRect(0, 0, w, h);
    } else if (t === 'tank' || (t === 'aero' && sh === 'rect')) {
      const hc = P.hull, cap = Math.min(0.17, h * 0.08);
      c.fillStyle = cyl(c, 0, w, hc); c.fillRect(0, 0, w, h);
      // domos escuros e soldas
      c.fillStyle = 'rgba(30,34,40,.12)'; c.fillRect(0, 0, w, cap * 0.5); c.fillRect(0, h - cap * 0.5, w, cap * 0.5);
      line(c, 0, cap * 0.5, w, cap * 0.5, 'rgba(20,24,30,.25)', 0.015); line(c, 0, h - cap * 0.5, w, h - cap * 0.5, 'rgba(20,24,30,.25)', 0.015);
      for (let y = 2; y < h - 0.05; y += 2) { line(c, 0, y, w, y, 'rgba(20,24,30,.18)', 0.015); line(c, 0, y + 0.025, w, y + 0.025, 'rgba(255,255,255,.22)', 0.012); }
      // faixa de cor (livery)
      const by = h >= 3 ? h * 0.58 : h * 0.4; livery(c, w, by, h >= 3 ? 0.3 : 0.2, P);
      if (h >= 3 && P.pat !== 'none') { c.fillStyle = cyl(c, 0, w, PAL.ink); c.fillRect(0, by + 0.5, w, 0.05); }
      // letreiro e emblema: escolha do jogador, uma única vez por foguete (no tanque principal)
      if (o.mark) {
        const em = P.emb !== 'none', len = h * 0.46;
        if (P.text) txt(c, P.text, w * 0.46, h * (em ? 0.3 : 0.3), Math.max(0.14, Math.min(0.34, w * 0.17, len / (P.text.length * 0.66))), ink, -Math.PI / 2, 0.02);
        if (em) emblem(c, P.emb, w / 2, h * 0.84, Math.min(w * 0.22, 0.46), P);
      }
      // escotilha e conduíte
      const px = w * 0.86; c.fillStyle = 'rgba(120,128,138,.3)'; c.fillRect(px - 0.035, cap, 0.07, h - 2 * cap); line(c, px - 0.035, cap, px - 0.035, h - cap, 'rgba(255,255,255,.35)', 0.012); // canaleta de cabos, discreta
      for (let y = 1; y < h - 0.3; y += 1.5) line(c, px - 0.05, y, px + 0.05, y, 'rgba(40,44,52,.3)', 0.02);
      if (def.look === 'foam') { c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.fillStyle = 'rgba(224,150,70,.62)'; c.fillRect(0, 0, w, h); for (let i = 0; i < w * h * 9; i++) { const sx = (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1, sy = (Math.sin(i * 78.233) * 24634.6345 % 1 + 1) % 1; c.fillStyle = i % 2 ? 'rgba(120,60,20,.28)' : 'rgba(255,214,150,.3)'; c.fillRect(sx * w, sy * h, 0.045, 0.045); } c.restore(); }
      if (def.look === 'mono') { c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.fillStyle = 'rgba(214,170,70,.55)'; c.fillRect(0, 0, w, h); c.fillStyle = '#6b4a10'; c.fillRect(0, h * 0.42, w, h * 0.16); c.strokeStyle = 'rgba(255,240,200,.7)'; c.lineWidth = 0.04; c.beginPath(); c.arc(w / 2, h * 0.5, Math.min(w, h) * 0.18, 0, 7); c.stroke(); c.restore(); }
      if (def.look === 'steel') { c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.fillStyle = 'rgba(70,80,96,.55)'; c.fillRect(0, 0, w, h); for (let x = 0.25; x < w; x += 0.5) { line(c, x, 0, x, h, 'rgba(255,255,255,.1)', 0.02); } for (let y = 0.3; y < h; y += 0.5) rivets(c, [0.12, w - 0.12], y, 0.025); c.restore(); }
      c.fillStyle = cylOver(c, 0, w); c.fillRect(0, 0, w, h); c.strokeRect(0, 0, w, h);
    } else if (t === 'solar') {
      // painel dobrável: gomos de painel ligados por dobradiças, abrindo a partir do ponto de fixação (ext 0 = dobrado, 1 = aberto)
      const ex = o.ext == null ? 1 : clamp(o.ext, 0, 1), fromR = o.anch === 'R', n = Math.max(2, Math.round(w / 1.0)), pwFull = w / n, e2 = 0.1 + 0.9 * ex, pw = pwFull * e2, tot = pw * n, m = Math.min(0.06, h * 0.12);
      c.save(); if (fromR) { c.translate(w, 0); c.scale(-1, 1); }
      // braço de fixação
      c.fillStyle = '#6b7280'; c.fillRect(0, h / 2 - 0.05, Math.max(tot, 0.25), 0.1); c.strokeStyle = OL; c.lineWidth = 0.025; c.strokeRect(0, h / 2 - 0.05, Math.max(tot, 0.25), 0.1);
      for (let k = 0; k < n; k++) {
        const x = k * pw, tilt = ex < 0.98 ? (1 - ex) * 0.3 * (k % 2 ? 1 : -1) : 0, hh = h - 2 * m;
        c.save(); c.translate(x + pw / 2, h / 2); c.transform(1, tilt, 0, 1, 0, 0); c.translate(-(x + pw / 2), -h / 2);
        c.fillStyle = PAL.gold; c.fillRect(x, 0, pw, h); c.strokeStyle = OL; c.lineWidth = 0.03; c.strokeRect(x, 0, pw, h);
        const g = c.createLinearGradient(x, 0, x + pw, h); g.addColorStop(0, '#1a3f8c'); g.addColorStop(0.5, '#10285e'); g.addColorStop(1, '#0a1a40'); c.fillStyle = g; c.fillRect(x + Math.min(0.02, pw * 0.15), m, Math.max(0.01, pw - Math.min(0.04, pw * 0.3)), hh);
        if (pw > 0.5) { c.strokeStyle = 'rgba(150,185,235,.34)'; for (let j = 1; j < 4; j++) line(c, x + pw * j / 4, m, x + pw * j / 4, h - m, 'rgba(150,185,235,.34)', 0.016); line(c, x + 0.02, h / 2, x + pw - 0.02, h / 2, 'rgba(150,185,235,.34)', 0.016); c.fillStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.moveTo(x + 0.02, m); c.lineTo(x + pw * 0.6, m); c.lineTo(x + 0.02, h - m); c.fill(); }
        c.restore();
      }
      c.restore();
    } else if (t === 'battery' && def.genW) {
      c.fillStyle = cyl(c, 0, w, mix(col, PAL.cream, 0.15)); rr(c, w * 0.16, h * 0.1, w * 0.68, h * 0.8, 0.05); c.fill(); c.stroke();
      for (let k = 0; k < 4; k++) { const y = h * (0.18 + k * 0.17); c.fillStyle = 'rgba(30,32,12,.78)'; c.fillRect(0, y, w, h * 0.075); c.strokeRect(0, y, w, h * 0.075); }
      hazard(c, w * 0.16, h * 0.1, w * 0.68, h * 0.06, 0.1, PAL.gold, PAL.ink);
      c.fillStyle = PAL.gold; c.beginPath(); c.arc(w / 2, h * 0.52, Math.min(w, h) * 0.17, 0, 7); c.fill(); c.fillStyle = PAL.ink; c.beginPath(); c.arc(w / 2, h * 0.52, Math.min(w, h) * 0.04, 0, 7); c.fill();
      for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(w / 2, h * 0.52); c.arc(w / 2, h * 0.52, Math.min(w, h) * 0.15, k * 2.094 - 1.2, k * 2.094 - 0.35); c.closePath(); c.fillStyle = PAL.ink; c.fill(); }
    } else if (t === 'battery') {
      c.fillStyle = cyl(c, 0, w, mix(col, PAL.cream, 0.15)); c.fillRect(0, 0, w, h); stripe(c, w, h * 0.5, h * 0.14, PAL.navy);
      c.fillStyle = 'rgba(12,16,30,.85)'; rr(c, w * 0.16, h * 0.16, w * 0.44, h * 0.26, 0.04); c.fill(); for (let k = 0; k < 4; k++) { c.fillStyle = k < 3 ? '#7fe08b' : 'rgba(255,255,255,.2)'; c.fillRect(w * 0.2 + k * w * 0.1, h * 0.22, w * 0.07, h * 0.14); }
      c.fillStyle = PAL.gold; c.beginPath(); c.moveTo(w * 0.78, h * 0.12); c.lineTo(w * 0.7, h * 0.36); c.lineTo(w * 0.77, h * 0.36); c.lineTo(w * 0.72, h * 0.58); c.lineTo(w * 0.86, h * 0.3); c.lineTo(w * 0.79, h * 0.3); c.lineTo(w * 0.85, h * 0.12); c.fill();
      c.fillStyle = cylOver(c, 0, w); c.fillRect(0, 0, w, h); c.strokeRect(0, 0, w, h);
    } else if (t === 'chute') {
      c.beginPath(); c.moveTo(0.05, 0); c.lineTo(w - 0.05, 0); c.lineTo(w, h * 0.7); c.quadraticCurveTo(w * 0.5, h * 1.15, 0, h * 0.7); c.closePath();
      c.fillStyle = cyl(c, 0, w, PAL.cream); c.fill(); c.save(); c.clip(); for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? PAL.cream : PAL.orange; c.fillRect(w * k / 8, 0, w / 8 + 0.01, h * 1.2); } c.fillStyle = cylOver(c, 0, w); c.fillRect(0, 0, w, h * 1.2); c.restore(); c.stroke();
      c.fillStyle = PAL.navy; c.fillRect(0, h * 0.28, w, h * 0.1); bolts(c, [w * 0.2, w * 0.5, w * 0.8], h * 0.33, 0.028);
    } else if (t === 'leg') {
      c.fillStyle = cyl(c, 0, w, PAL.navy); rr(c, 0, h * 0.84, w, h * 0.16, 0.05); c.fill(); c.stroke(); hazard(c, w * 0.05, h * 0.87, w * 0.9, h * 0.07, 0.12, PAL.gold, PAL.ink);
      c.fillStyle = cyl(c, w * 0.3, w * 0.7, mix(col, PAL.cream, 0.3)); c.fillRect(w * 0.3, h * 0.12, w * 0.4, h * 0.74); c.strokeRect(w * 0.3, h * 0.12, w * 0.4, h * 0.74);
      c.fillStyle = cyl(c, w * 0.38, w * 0.62, PAL.gold); c.fillRect(w * 0.38, h * 0.12, w * 0.24, h * 0.34); c.strokeRect(w * 0.38, h * 0.12, w * 0.24, h * 0.34);
      c.fillStyle = cyl(c, 0, w, PAL.ink); c.beginPath(); c.moveTo(w * 0.05, 0); c.lineTo(w * 0.95, 0); c.lineTo(w * 0.8, h * 0.13); c.lineTo(w * 0.2, h * 0.13); c.closePath(); c.fill(); c.stroke();
    } else if (t === 'shield') { /* escudo térmico: só o meio círculo ablativo (colmeia marrom), reto em cima e curvo embaixo */
      const q = Math.min(0.025, h * 0.1), dish = () => { c.beginPath(); c.moveTo(q, h - q); c.lineTo(w - q, h - q); c.ellipse(w / 2, h - q, w / 2 - q, h - 2 * q, 0, 0, Math.PI, true); c.closePath(); }; /* recuado meia linha: o contorno não sai da peça fina */
      dish(); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, shade(col, -0.55)); g.addColorStop(0.5, shade(col, -0.22)); g.addColorStop(1, shade(col, 0.1)); c.fillStyle = g; c.fill();
      c.save(); c.clip(); const R = 0.085, dxh = R * 1.732; c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 0.016;
      for (let r = 0, y = 0; y < h + R; r++, y += R * 1.5) { c.beginPath(); for (let x = (r % 2) * dxh / 2 - dxh; x < w + dxh; x += dxh) for (let k = 0; k < 6; k++) { const an = Math.PI / 6 + k * Math.PI / 3, px = x + R * Math.cos(an), py = y + R * Math.sin(an); k ? c.lineTo(px, py) : c.moveTo(px, py); if (k === 5) c.closePath(); } c.stroke(); }
      c.fillStyle = 'rgba(255,190,120,.07)'; c.fillRect(0, 0, w, h); c.fillStyle = cylOver(c, 0, w); c.fillRect(0, 0, w, h); c.restore(); dish(); c.save(); c.lineWidth = Math.min(c.lineWidth, 2 * q); c.stroke(); c.restore();
    } else if (t === 'claw') {
      const sg = '#8d8478', sd = shade(sg, -0.3);
      c.fillStyle = cyl(c, 0, w, sg); rr(c, w * 0.15, 0, w * 0.7, h * 0.32, 0.08); c.fill(); c.stroke();
      for (const sd2 of [0, 1]) {
        c.beginPath(); const x0 = sd2 ? w * 0.78 : w * 0.22, dir = sd2 ? -1 : 1;
        c.moveTo(x0 - dir * w * 0.1, h * 0.3); c.lineTo(x0 + dir * w * 0.1, h * 0.3); c.quadraticCurveTo(x0 + dir * w * 0.2, h * 0.7, x0 + dir * w * 0.05 + dir * w * 0.2, h * 0.98); c.lineTo(x0 + dir * w * 0.2, h); c.quadraticCurveTo(x0 - dir * w * 0.16, h * 0.7, x0 - dir * w * 0.1, h * 0.3);
        c.closePath(); c.fillStyle = cyl(c, 0, w, sd2 ? sd : sg); c.fill(); c.stroke();
        c.fillStyle = '#b69bff'; c.beginPath(); c.moveTo(x0 + dir * w * 0.12, h * 0.8); c.lineTo(x0 + dir * w * 0.2, h * 0.96); c.lineTo(x0 + dir * w * 0.26, h * 0.78); c.closePath(); c.fill();
      }
      c.fillStyle = '#b69bff'; c.beginPath(); c.arc(w / 2, h * 0.16, 0.08, 0, 7); c.fill();
    } else {
      // cones, ogivas e formatos livres: casco creme com a ponta em cor de sinal
      c.beginPath();
      if (sh === 'cone') { c.moveTo(0, 0); c.lineTo(w, 0); c.quadraticCurveTo(w * 0.93, h * 0.55, w * 0.58, h); c.lineTo(w * 0.42, h); c.quadraticCurveTo(w * 0.07, h * 0.55, 0, 0); }
      else if (sh === 'ogive') { c.moveTo(0, 0); c.lineTo(w, 0); c.bezierCurveTo(w, h * 0.45, w * 0.78, h * 0.8, w * 0.5, h); c.bezierCurveTo(w * 0.22, h * 0.8, 0, h * 0.45, 0, 0); }
      else if (sh === 'taper') { c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w * 0.75, h); c.lineTo(w * 0.25, h); }
      else if (sh === 'trap') { c.moveTo(0, h); c.lineTo(w, h); c.lineTo(w * 0.8, 0); c.lineTo(w * 0.2, 0); }
      else if (sh === 'poly' && Array.isArray(def.poly) && def.poly.length > 2) def.poly.forEach((p, i) => (i ? c.lineTo(p[0] * w, p[1] * h) : c.moveTo(p[0] * w, p[1] * h)));
      else c.rect(0, 0, w, h);
      c.closePath(); c.fillStyle = cyl(c, 0, w, P.hull); c.fill(); c.save(); c.clip();
      if (sh !== 'rect' && sh !== 'trap') { line(c, 0, h * 0.32, w, h * 0.32, 'rgba(20,24,30,.22)', 0.015); c.fillStyle = cyl(c, 0, w, '#353a42'); c.fillRect(0, h * 0.9, w, h * 0.2); }
      else livery(c, w, h * 0.45, Math.min(0.2, h * 0.12), P);
      c.fillStyle = cylOver(c, 0, w); c.fillRect(0, 0, w, h); c.restore(); c.stroke();
      if (sh === 'cone') { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(w / 2, h - 0.04, w * 0.1, 0, 7); c.fill(); }
      if (sh === 'rect') for (let y = 2; y < h - 0.05; y += 2) line(c, 0, y, w, y, 'rgba(0,0,0,.3)', 0.03);
    }
    if (def.alien && t !== 'claw') { // marca alienígena: cristais violeta e runas gravadas
      c.save(); c.fillStyle = '#b69bff'; c.strokeStyle = 'rgba(30,20,60,.7)'; c.lineWidth = 0.03;
      const cx = Math.min(0.28, w * 0.18), cy = Math.min(0.3, h * 0.2);
      for (const [dx, hh] of [[0, 1], [0.13, 0.7], [-0.11, 0.55]]) { c.beginPath(); c.moveTo(w * 0.5 + dx - 0.06, cy * 0.3); c.lineTo(w * 0.5 + dx, cy * 0.3 + hh * cy); c.lineTo(w * 0.5 + dx + 0.06, cy * 0.3); c.closePath(); c.fill(); c.stroke(); }
      c.restore();
    }
    c.restore();
  }

  // arte pré-renderizada por peça (cada peça é desenhada uma vez; o resto do tempo é só drawImage)
  const ART = new Map();
  let LIGHT = false; // luz 3D nas peças (interface nova); ligada pela ui
  function artFor(def, w, h, o) {
    const P = resolvePaint(o && o.paint), key = [P.hull, P.acc, P.pat, P.emb, P.text, o && o.mark ? 1 : 0, def.id, def.type, def.shape, def.color, def.band, def.radial ? 1 : 0, def.port ? 1 : 0, def.genW ? 1 : 0, def.look || '', def.flat ? 1 : 0, o && o.ext != null ? Math.round(o.ext * 12) : 'u', o && o.anch || '', w, h, def.poly ? JSON.stringify(def.poly) : ''].join('|');
    const key2 = key + (LIGHT ? 'L' : ''); let cv = ART.get(key2); if (cv) return cv;
    const S = Math.max(24, Math.min(96, Math.floor(1100 / Math.max(w, h)))); // px por metro
    cv = typeof document !== 'undefined' ? document.createElement('canvas') : null; if (!cv) return null;
    cv.width = Math.max(2, Math.ceil(w * S)); cv.height = Math.max(2, Math.ceil(h * S));
    const k = cv.getContext('2d'); k.translate(0, cv.height); k.scale(S, -S); drawArt(k, def, w, h, o);
    if (LIGHT && !def.wheel && def.type !== 'solar' && !def.legDrop) { // luz 3D (teste 0.35): degradê de cilindro com brilho à esquerda, só sobre os pixels da arte
      k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-atop'; const g = k.createLinearGradient(0, 0, cv.width, 0);
      g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(0.1, 'rgba(0,0,0,.14)'); g.addColorStop(0.28, 'rgba(255,255,255,.26)'); g.addColorStop(0.42, 'rgba(255,255,255,.06)'); g.addColorStop(0.7, 'rgba(0,0,0,.1)'); g.addColorStop(1, 'rgba(0,0,0,.5)');
      k.fillStyle = g; k.fillRect(0, 0, cv.width, cv.height);
      const v = k.createLinearGradient(0, 0, 0, cv.height); v.addColorStop(0, 'rgba(255,255,255,.08)'); v.addColorStop(0.08, 'rgba(0,0,0,0)'); v.addColorStop(0.92, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.25)'); // emendas: base mais escura
      k.fillStyle = v; k.fillRect(0, 0, cv.width, cv.height); k.globalCompositeOperation = 'source-over'; }
    if (ART.size > 120) ART.clear(); ART.set(key2, cv); return cv;
  }
  /** desenha a peça em metros, origem no canto inferior esquerdo, y para cima */
  function drawPart(c, def, w, h, o) {
    o = o || {}; if (def.id === 'fin' && o.anch && o.fx) o = Object.assign({}, o, { fx: 0 }); // aleta: o lado vem do casco (anch); a inversão antiga não vira de novo
    if (o.fx || o.fy) { // inversão da arte (no sistema da peça, antes de girar)
      c.save(); if (o.fx) { c.translate(w, 0); c.scale(-1, 1); } if (o.fy) { c.translate(0, h); c.scale(1, -1); }
      drawPart(c, def, w, h, Object.assign({}, o, { fx: 0, fy: 0 })); c.restore(); return;
    }
    if (o.img) { c.save(); c.scale(1, -1); c.drawImage(o.img, 0, -h, w, h); c.restore(); return; }
    if (def.legDrop && !o.h0) { // perna: o desenho passa da caixa da peça (para baixo e para fora do casco); a fixação fica no lugar
      const G = window.OFSim.legGeom(def), o2 = Object.assign({}, o, { h0: h, w0: w }), cv2 = artFor(def, G.W2, G.H2, o2);
      c.save(); c.translate(o.anch === 'R' ? -G.ox : 0, -G.dr); if (cv2) { c.scale(1, -1); c.drawImage(cv2, 0, -G.H2, G.W2, G.H2); } else drawArt(c, def, G.W2, G.H2, o2); c.restore(); return; }
    const cv = artFor(def, w, h, o);
    if (cv) { c.save(); c.scale(1, -1); c.drawImage(cv, 0, -h, w, h); c.restore(); } else drawArt(c, def, w, h, o);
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
  // ───────────── partículas ─────────────
  // sprites suaves pré-desenhados (um por cor/variante), carimbados com drawImage: borda macia e bem mais barato que um gradiente por partícula
  const SPR = {}, FXCAP = 620;
  const reduceMotion = () => { try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
  function sprCanvas(n) { const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null; if (cv) { cv.width = cv.height = n; } return cv; }
  /** nuvem irregular (3 variantes): vários lóbulos macios sobrepostos, para a fumaça não parecer um disco */
  function puffSpr(col, vi) {
    const key = 'p' + col + vi; if (SPR[key] !== undefined) return SPR[key];
    const cv = sprCanvas(64); if (!cv) return (SPR[key] = null); const c = cv.getContext('2d'), rgb = hex(col);
    const lobes = 6; for (let i = 0; i < lobes; i++) {
      const a = hash(vi * 17.3 + i * 3.1) * 6.283, r = i ? 6 + hash(vi * 5.7 + i) * 8 : 0, x = 32 + Math.cos(a) * r, y = 32 + Math.sin(a) * r, rr = (i ? 12 + hash(vi * 9.1 + i * 2.3) * 8 : 20);
      const g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${i ? 0.55 : 0.75})`); g.addColorStop(0.6, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${i ? 0.22 : 0.3})`); g.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
      c.fillStyle = g; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill();
    }
    return (SPR[key] = cv);
  }
  /** fogo em 3 temperaturas: quente (branco-amarelo), médio (laranja), frio (vermelho escuro) */
  const FIRE = [['255,250,225', '255,200,90', '255,120,30'], ['255,215,120', '255,130,35', '200,50,10'], ['240,120,40', '170,45,12', '90,15,5']];
  function fireSpr(k) {
    const key = 'f' + k; if (SPR[key] !== undefined) return SPR[key];
    const cv = sprCanvas(64); if (!cv) return (SPR[key] = null); const c = cv.getContext('2d'), C = FIRE[k], g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, `rgba(${C[0]},1)`); g.addColorStop(0.35, `rgba(${C[1]},.65)`); g.addColorStop(0.7, `rgba(${C[2]},.22)`); g.addColorStop(1, `rgba(${C[2]},0)`);
    c.fillStyle = g; c.fillRect(0, 0, 64, 64); return (SPR[key] = cv);
  }
  const GK = [], grayKey = g => { const q = Math.round(clamp(g, 0.3, 1) * 8); if (GK[q]) return GK[q]; const v = q / 8, n = Math.round(178 * v), b = Math.round(184 * v); return (GK[q] = '#' + [n, n, b].map(x => x.toString(16).padStart(2, '0')).join('')); };
  const DK = {}, dustKey = (col, day) => { const q = Math.round(day * 8), k = col + q; return DK[k] || (DK[k] = shade(col, 0.1 * q / 8 - 0.1)); }; // cores memorizadas: nada de montar strings por partícula a cada quadro
  function ensureFx(X) { const F = X.F, v = X.v; if (F.fxBody !== v.body || !F.fx) { F.fx = []; F.fxBody = v.body; } }
  /** tremor de câmera por "trauma": o maior evento vence (max), decai sozinho; o tremor sentido é trauma² */
  function kick(F, k) { if (k > 0) F.trauma = Math.min(1, Math.max(F.trauma || 0, k)); }
  function emit(X, dt, warp) {
    const { F, w, v, Sim } = X; ensureFx(X);
    if (warp > 1.5) { F.fx.length = 0; F.trauma = 0; return; }
    const Bd = w.bodies[v.body], alt = Math.hypot(v.x, v.y) - Bd.radius, rho = Sim.densityAt(Bd, alt), air = clamp(rho / 1.2, 0, 1);
    const ring = [v]; for (const o of w.vessels) if (o !== v && !o.dead && o.body === v.body && o.parts.length && Math.abs(o.x - v.x) < 3000 && Math.abs(o.y - v.y) < 3000) ring.push(o); // propulsão de qualquer nave por perto solta fumaça
    for (const u of ring) {
      if (u.dead || !(u.thrustN > 0)) continue;
      const ualt = Sim.groundAlt ? Sim.groundAlt(w, u) : Math.hypot(u.x, u.y) - Bd.radius, rU = Math.hypot(u.x, u.y) || 1, upx = u.x / rU, upy = u.y / rU;
      for (const p of u.parts) {
        if (!(p.active && (p.def.type === 'engine' || p.def.type === 'srb') && (p.fuel > 0 || p.def.type === 'engine'))) continue;
        const thr = p.def.type === 'srb' ? 1 : u.throttle; if (!(thr > 0.02)) continue;
        const rk = p.rotK || 0, ex = rk === 1 ? 1 : rk === 3 ? -1 : 0, ey = rk === 0 ? -1 : rk === 2 ? 1 : 0, hh = (rk % 2 ? p.w : p.h) / 2 + 0.1, o = Sim.rot(p.lx + ex * hh, p.ly + ey * hh, u.ang), dir = Sim.rot(ex, ey, u.ang);
        const n = Math.floor(dt * 90 * thr + Math.random());
        for (let i = 0; i < n && F.fx.length < 460; i++) {
          const sp = 40 + Math.random() * 60, sd = (Math.random() - 0.5) * 0.35 * (1 + (1 - air) * 2);
          const cs = Math.cos(sd), sn = Math.sin(sd), dx = dir[0] * cs - dir[1] * sn, dy = dir[0] * sn + dir[1] * cs;
          F.fx.push({ k: 'smoke', x: u.x + o[0], y: u.y + o[1], vx: u.vx + dx * sp, vy: u.vy + dy * sp, life: 0, max: air > 0.02 ? 2.2 + Math.random() * 3 : 0.9, s0: p.def.w * 0.5, s1: p.def.w * (2.6 + 3 * (1 - air)), a: 0.05 + 0.15 * air, hot: air > 0.02 ? 1 : 0, vi: (Math.random() * 3) | 0 });
        }
        // poeira levantada pelo jato perto do chão: sai rente à superfície, para os lados, com a cor do solo
        if (ualt < 28 && ualt > -2 && dir[0] * upx + dir[1] * upy < -0.5) {
          const k = 1 - Math.max(0, ualt) / 28, nd = Math.floor(dt * 140 * thr * k + Math.random()), gx = u.x + o[0], gy = u.y + o[1], gr = Math.hypot(gx, gy) || 1, gh = Sim.groundR ? Sim.groundR(w, Bd, Math.atan2(gy, gx)) : Bd.radius, tx = -gy / gr, ty = gx / gr;
          for (let i = 0; i < nd && F.fx.length < 460; i++) { const sg = Math.random() < 0.5 ? -1 : 1, sp = (8 + Math.random() * 38) * (0.4 + k), up = 1 + Math.random() * 7;
            F.fx.push({ k: 'dust', x: gx / gr * (gh + 0.2), y: gy / gr * (gh + 0.2), vx: -Bd.omega * gy + tx * sg * sp + gx / gr * up, vy: Bd.omega * gx + ty * sg * sp + gy / gr * up, life: 0, max: 1.6 + Math.random() * 2.2, s0: 0.6, s1: 3 + 5 * k + Math.random() * 3, a: (0.18 + 0.3 * k) * (air > 0.02 ? 1 : 0.55), col: Bd.colors.ground || '#8a8478', vi: (Math.random() * 3) | 0 }); }
          if (u === v) kick(F, 0.12 * thr * k); // ronco do motor perto do chão
        }
      }
    }
    events(X, Bd, air);
    for (const q of w.vessels) if (q.dead && !q._boom && q.body === v.body) { q._boom = true; boom(F, q, v, Bd); }
    if (!F.fx) F.fx = []; debrisTrail(F, w, dt);
  }
  /** separação de estágio (sopro dos pirotécnicos) e toque no chão (anel de poeira): detectados por transição, sem mexer na física */
  function events(X, Bd, air) {
    const { F, w, v, Sim } = X, seen = F.sepSeen || (F.sepSeen = new WeakSet()), land = F.landSeen || (F.landSeen = new WeakMap()), prime = !F.fxPrimed; F.fxPrimed = true;
    for (const u of w.vessels) {
      if (u.dead || u.body !== v.body || Math.abs(u.x - v.x) > 3000 || Math.abs(u.y - v.y) > 3000) continue;
      for (const p of u.parts) if (p.fired && (p.def.type === 'decoupler' || p.def.type === 'claw') && !seen.has(p)) {
        seen.add(p); if (prime) continue;
        const o = Sim.rot(p.lx, p.ly, u.ang), x = u.x + o[0], y = u.y + o[1], n = 14;
        for (let i = 0; i < n && F.fx.length < FXCAP; i++) { const a = i / n * 6.283 + Math.random() * 0.4, s = 6 + Math.random() * 14; F.fx.push({ k: 'smoke', x, y, vx: u.vx + Math.cos(a) * s, vy: u.vy + Math.sin(a) * s, life: 0, max: 0.9 + Math.random() * (air > 0.02 ? 1.6 : 0.4), s0: p.w * 0.3, s1: p.w * (1.2 + Math.random()), a: 0.35 + 0.25 * air, vi: i % 3, cool: 1 }); }
        for (let i = 0; i < 8; i++) { const a = Math.random() * 6.283, s = 20 + Math.random() * 40; F.fx.push({ k: 'spark', x, y, vx: u.vx + Math.cos(a) * s, vy: u.vy + Math.sin(a) * s, life: 0, max: 0.25 + Math.random() * 0.25, s0: 0.3, s1: 0.2, a: 1 }); }
        if (Math.hypot(x - v.x, y - v.y) < 60) kick(F, 0.28);
      }
      const was = land.get(u);
      if (was && !was.landed && u.landed && !prime) {
        const sp = was.sp, k = clamp(sp / 8, 0.15, 1), r = Math.hypot(u.x, u.y) || 1, ux = u.x / r, uy = u.y / r, tx = -uy, ty = ux, bh = u.b ? (u.b.x1 - u.b.x0) * 0.5 : 2, gh = Sim.groundR ? Sim.groundR(w, Bd, Math.atan2(u.y, u.x)) : Bd.radius, n = Math.round(10 + 26 * k);
        for (let i = 0; i < n && F.fx.length < FXCAP; i++) { const sg = i % 2 ? 1 : -1, s = (6 + Math.random() * 22) * (0.5 + k), off = bh * (0.3 + Math.random() * 0.7) * sg, bx = ux * (gh + 0.2) + tx * off, by = uy * (gh + 0.2) + ty * off;
          F.fx.push({ k: 'dust', x: bx, y: by, vx: -(Bd.omega || 0) * by + tx * sg * s + ux * (1 + Math.random() * 3), vy: (Bd.omega || 0) * bx + ty * sg * s + uy * (1 + Math.random() * 3), life: 0, max: 1.2 + Math.random() * 1.8, s0: 0.5, s1: 2 + 4 * k + Math.random() * 2, a: (0.2 + 0.3 * k) * (air > 0.02 ? 1 : 0.6), col: Bd.colors.ground || '#8a8478', vi: i % 3 }); }
        if (u === v) kick(F, clamp(sp / 14, 0.1, 0.55));
      }
      const rv = Sim.relVel ? Sim.relVel(w, Bd, u.x, u.y, u.vx, u.vy) : [u.vx, u.vy];
      land.set(u, { landed: !!u.landed, sp: Math.hypot(rv[0], rv[1]) });
    }
  }
  function boom(F, q, v, Bd) {
    if (!F.fx) F.fx = [];
    const B = q.blasts || [];
    // velocidade herdada relativa ao ar local (o ar gira com o planeta): parado no chão, o fogo não sai voando a 70 m/s para o lado
    const om = Bd && Bd.atmo && Bd.atmo.height && Math.hypot(q.x, q.y) < Bd.radius + Bd.atmo.height ? (Bd.omega || 0) : 0, ax = -om * q.y, ay = om * q.x, ivx = k => ax + (q.vx - ax) * k, ivy = k => ay + (q.vy - ay) * k;
    // clarão inicial pequeno no ponto de impacto; as explosões de verdade vêm dos tanques/motores, escalonadas no tempo
    for (let i = 0; i < 10; i++) { const a = Math.random() * 7, s = 8 + Math.random() * 50; F.fx.push({ k: 'fire', x: q.x, y: q.y, vx: q.vx + Math.cos(a) * s * 0.3, vy: q.vy + Math.sin(a) * s * 0.3, life: 0, max: 0.5 + Math.random() * 0.5, s0: 1.5, s1: 6 + Math.random() * 4, a: 0.9 }); }
    for (let i = 0; i < 30; i++) { const a = Math.random() * 7, s = 15 + Math.random() * 90; F.fx.push({ k: 'spark', x: q.x, y: q.y, vx: q.vx + Math.cos(a) * s, vy: q.vy + Math.sin(a) * s, life: 0, max: 0.5 + Math.random() * 0.6, s0: 0.3, s1: 0.2, a: 1 }); }
    let big0 = B.length ? 0 : 0.4;
    for (const b of B) {
      const big = Math.min(3, Math.sqrt(b.m / 800)), sz = 3 + b.s * 1.2 * (0.6 + 0.4 * big), n = Math.round(8 + 10 * big); big0 = Math.max(big0, big);
      F.fx.push({ k: 'flash', x: b.x, y: b.y, vx: ivx(0.6), vy: ivy(0.6), life: -b.d, max: 0.16 + 0.04 * big, s0: sz * 1.2, s1: sz * (2 + 0.6 * big), a: 0.4 });
      F.fx.push({ k: 'ring', x: b.x, y: b.y, vx: ivx(0.6), vy: ivy(0.6), life: -b.d, max: 0.4 + 0.08 * big, s0: sz * 0.4, s1: sz * (3.2 + 1.4 * big), a: 0.75 });
      for (let i = 0; i < n; i++) { const a = Math.random() * 7, s = 6 + Math.random() * 40 * (0.6 + 0.4 * big); F.fx.push({ k: 'fire', x: b.x, y: b.y, vx: ivx(0.6) + Math.cos(a) * s * 0.4, vy: ivy(0.6) + Math.sin(a) * s * 0.4, life: -b.d, max: 0.7 + Math.random() * 0.9, s0: sz * 0.3, s1: sz * (1.4 + Math.random()), a: 0.9 }); }
      for (let i = 0; i < n * 2; i++) { const a = Math.random() * 7, s = 12 + Math.random() * 110; F.fx.push({ k: 'spark', x: b.x, y: b.y, vx: ivx(0.6) + Math.cos(a) * s, vy: ivy(0.6) + Math.sin(a) * s, life: -b.d, max: 0.6 + Math.random() * 0.9, s0: 0.3, s1: 0.2, a: 1 }); }
      for (let i = 0; i < Math.round(3 + 3 * big); i++) { const a = Math.random() * 7, s = 10 + Math.random() * 45; F.fx.push({ k: 'chip', x: b.x, y: b.y, vx: ivx(0.6) + Math.cos(a) * s, vy: ivy(0.6) + Math.sin(a) * s + 8, life: -b.d, max: 2.2 + Math.random() * 1.8, s0: 0.25 + Math.random() * 0.35, s1: 0.25, a: 1, spin: 6 + Math.random() * 14 }); }
      for (let i = 0; i < 4 + big * 3; i++) { const a = Math.random() * 7, s = 4 + Math.random() * 25; F.fx.push({ k: 'smoke', x: b.x, y: b.y, vx: ivx(0.4) + Math.cos(a) * s * 0.5, vy: ivy(0.4) + Math.sin(a) * s * 0.5, life: -b.d - 0.15, max: 5 + Math.random() * 5, s0: sz * 0.4, s1: sz * (2.5 + big), a: 0.34, vi: i % 3, cool: 1 }); }
    }
    if (!B.length) for (let i = 0; i < 12; i++) { const a = Math.random() * 7, s = 10 + Math.random() * 60; F.fx.push({ k: 'smoke', x: q.x, y: q.y, vx: q.vx + Math.cos(a) * s * 0.4, vy: q.vy + Math.sin(a) * s * 0.4, life: 0, max: 4 + Math.random() * 4, s0: 3, s1: 12, a: 0.5, vi: i % 3, cool: 1 }); }
    if (v) { const dist = Math.hypot(q.x - v.x, q.y - v.y), reach = 250 + 120 * big0; kick(F, clamp(1 - dist / reach, 0, 1) * (0.45 + 0.18 * big0)); }
  }
  /** destroços em chamas deixam rastro de fogo e fumaça enquanto queimam */
  function debrisTrail(F, w, dt) {
    for (const q of w.vessels) {
      if (!q.debris || q.dead || !(q.burnUntil > w.t) || F.fx.length > 380) continue;
      const n = Math.floor(dt * 40 + Math.random());
      for (let i = 0; i < n; i++) { const a = Math.random() * 7;
        F.fx.push({ k: Math.random() < 0.4 ? 'fire' : 'smoke', x: q.x, y: q.y, vx: q.vx + Math.cos(a) * 3, vy: q.vy + Math.sin(a) * 3, life: 0, max: 1 + Math.random() * 1.5, s0: 1, s1: 5, a: 0.6, vi: i % 3, cool: 1 }); }
    }
  }
  function fxUpdate(X, dt, frozen) {
    const { F, w, v, Sim } = X; if (!F.fx) return; const Bd = w.bodies[v.body], R = Bd.radius, terr = Sim.hasTerrain && Sim.hasTerrain(Bd), fvx = frozen ? v.vx : 0, fvy = frozen ? v.vy : 0; // mundo parado (fim de voo): partículas andam relativas à nave congelada
    if (F.trauma) F.trauma = Math.max(0, F.trauma - dt * 1.6);
    const A = F.fx; let j = 0;
    for (let i = 0; i < A.length; i++) {
      const p = A[i];
      if (p.life < 0) { p.life += dt; if (p.life < 0) { A[j++] = p; continue; } } else p.life += dt; p.x += (p.vx - fvx) * dt; p.y += (p.vy - fvy) * dt;
      const rr0 = Math.hypot(p.x, p.y), inAir = Bd.atmo && Bd.atmo.height && rr0 < R + Bd.atmo.height, wx = inAir ? -Bd.omega * p.y : 0, wy = inAir ? Bd.omega * p.x : 0; // o ar gira junto com o planeta
      if (p.k === 'smoke' && !inAir) { const g = Bd.mu / (rr0 * rr0 || 1); p.vx -= p.x / rr0 * g * dt; p.vy -= p.y / rr0 * g * dt; } /* vácuo: sem arrasto (antes a fumaça freava até zero no referencial inercial e ficava km para trás da nave a 7,8 km/s); só a gravidade, como a nave */
      if ((p.k === 'smoke' && inAir) || p.k === 'dust') { const k = Math.exp(-dt * (p.k === 'dust' ? 0.9 : 1.1)); p.vx = wx + (p.vx - wx) * k; p.vy = wy + (p.vy - wy) * k; if (inAir && p.k === 'smoke' && p.life > 0.4) { const ux = p.x / rr0, uy = p.y / rr0; p.vx += ux * 1.2 * dt; p.vy += uy * 1.2 * dt; } } // fumaça quente sobe devagar
      if (p.k === 'spark' || p.k === 'dust' || p.k === 'chip') { const g = Bd.mu / (rr0 * rr0 || 1) * (p.k === 'dust' ? 0.35 : 1); p.vx -= p.x / rr0 * g * dt; p.vy -= p.y / rr0 * g * dt; if (p.k === 'chip' && inAir) { const k = Math.exp(-dt * 0.25); p.vx = wx + (p.vx - wx) * k; p.vy = wy + (p.vy - wy) * k; } } // faíscas, poeira e estilhaços caem
      const r = Math.hypot(p.x, p.y), gr = terr && r - R < 1500 ? Sim.groundR(w, Bd, Math.atan2(p.y, p.x)) : R; // chão com relevo, não a esfera lisa
      if (r < gr) { const ux = p.x / r, uy = p.y / r, vr = p.vx * ux + p.vy * uy; p.x = ux * gr; p.y = uy * gr; if (vr < 0) { p.vx -= vr * ux * (p.k === 'chip' ? 1.5 : 1); p.vy -= vr * uy * (p.k === 'chip' ? 1.5 : 1); } if (Bd.omega) { p.vx = p.vx * 0.5 - Bd.omega * p.y * 0.5; p.vy = p.vy * 0.5 + Bd.omega * p.x * 0.5; } if (p.k === 'spark') { p.vx *= 0.6; p.vy *= 0.6; } if (p.k === 'chip') { p.vx *= 0.7; p.vy *= 0.7; p.spin *= 0.6; } if (p.k === 'fire') p.life += p.max * 0.25 * dt * 10; }
      if (p.life < p.max) A[j++] = p;
    }
    A.length = j; if (A.length > FXCAP) A.splice(0, A.length - FXCAP); // remove no lugar (sem lixo por quadro); acima do teto, saem as mais velhas
  }
  /** tremor de câmera atual em pixels (0 com "reduzir movimento") */
  function shakePx(F, d) { const t = F.trauma || 0; return t > 0.01 && !reduceMotion() ? t * t * 16 * d : 0; }
  /** camadas de baixa resolução (~40%) para fumaça e fogo: são macios, então a perda de nitidez não aparece, e o preenchimento cai ~6× (o gargalo em celular com DPR 3) */
  const FXB = [null, null];
  function fxBuf(i, cw, ch) {
    const k = 0.4, w = Math.max(1, Math.ceil(cw * k)), h = Math.max(1, Math.ceil(ch * k));
    let b = FXB[i]; if (!b) { try { const cv = document.createElement('canvas'); b = FXB[i] = { cv, c: cv.getContext('2d') }; } catch (e) { return null; } if (!b.c) return (FXB[i] = null); }
    if (b.cv.width !== w || b.cv.height !== h) { b.cv.width = w; b.cv.height = h; } b.c.setTransform(1, 0, 0, 1, 0, 0); b.c.clearRect(0, 0, w, h); b.c.setTransform(w / cw, 0, 0, h / ch, 0, 0); b.used = false; return b;
  }
  function fxDraw(c, X, toS, z, d, day) {
    const F = X.F, v = X.v; if (!F.fx || !F.fx.length) return; let chips = false; const cw = c.canvas.width, ch = c.canvas.height, gK = grayKey(0.55 + 0.4 * day), ease = t => 1 - (1 - t) * (1 - t);
    const RMX = 0.34 * Math.min(cw, ch), cap = r => r > RMX ? RMX : r; /* limita o raio na tela: com zoom muito próximo um puff do tamanho da tela inteira custava ~100 telas de preenchimento por quadro */
    const SA = cw * ch, cv0 = F.fxCov || [0, 0], cov = [0, 0]; // cobertura (em telas) do quadro anterior: só vale a camada reduzida quando há muita sobreposição
    const B1 = cv0[0] > 2.5 ? fxBuf(0, cw, ch) : null, b1 = B1 ? B1.c : c, B2 = cv0[1] > 2.5 ? fxBuf(1, cw, ch) : null, b2 = B2 ? B2.c : c; if (B2) b2.globalCompositeOperation = 'lighter';
    const off = (s, px) => s[0] < -px - 20 || s[0] > cw + px + 20 || s[1] < -px - 20 || s[1] > ch + px + 20;
    // fumaça, poeira e estilhaços (mistura normal)
    for (const p of F.fx) {
      if (p.life < 0) continue;
      if (p.k === 'fire' || p.k === 'glow') { const t = p.life / p.max; if (t < 0.28) continue; const s = toS(p.x, p.y), r = cap(Math.max((p.s0 + (p.s1 - p.s0) * Math.sqrt(t)) / z, 2) * 1.25); if (off(s, r)) continue; const spr = fireSpr(t < 0.62 ? 1 : 2); if (spr) { b1.globalAlpha = Math.min(1, p.a * 0.5 * (1 - t)); b1.drawImage(spr, s[0] - r, s[1] - r, r * 2, r * 2); cov[0] += 4 * r * r / SA; } continue; } // corpo da bola de fogo: laranja → vermelho
      if (!(p.k === 'smoke' || p.k === 'dust' || p.k === 'chip')) continue;
      const t = p.life / p.max, s = toS(p.x, p.y);
      if (p.k === 'chip') { chips = true; continue; } // desenhados depois da composição
      const px = (p.s0 + (p.s1 - p.s0) * ease(t)) / z; if (px < 0.4 || off(s, px)) continue;
      const al = p.a * Math.pow(1 - t, p.k === 'dust' ? 1.3 : 1.5) * (p.k === 'dust' ? 0.5 + 0.5 * day : 1), R2 = cap(Math.max(px, 1.2 * d) * 1.5); if (al < 0.005) continue;
      const spr = p.k === 'dust' ? puffSpr(dustKey(p.col || '#8a8478', day), p.vi | 0) : puffSpr(p.cool ? grayKey((0.42 + 0.4 * day) * (0.8 + 0.2 * t)) : gK, p.vi | 0);
      if (spr) { b1.globalAlpha = Math.min(1, al * 2.1); b1.drawImage(spr, s[0] - R2, s[1] - R2, R2 * 2, R2 * 2); cov[0] += 4 * R2 * R2 / SA; }
      else { b1.globalAlpha = 1; b1.fillStyle = `rgba(178,178,184,${al})`; b1.beginPath(); b1.arc(s[0], s[1], R2 / 1.5, 0, 7); b1.fill(); }
    }
    if (B1) { b1.globalAlpha = 1; c.globalAlpha = 1; c.drawImage(B1.cv, 0, 0, cw, ch); }
    if (chips) for (const p of F.fx) { // estilhaços nítidos, em resolução cheia, por cima da fumaça
      if (p.k !== 'chip' || p.life < 0) continue; const t = p.life / p.max, s = toS(p.x, p.y), px = Math.max(1.2 * d, p.s0 / z * 2.2); if (off(s, px)) continue;
      const sp = Math.abs(Math.cos(p.life * p.spin)), wv = px * (0.35 + 0.65 * sp), hv = px * (1 - 0.6 * sp); c.globalAlpha = t > 0.7 ? (1 - t) / 0.3 : 1; c.fillStyle = '#2d3038'; c.fillRect(s[0] - wv / 2, s[1] - hv / 2, wv, hv); c.fillStyle = '#6b6f78'; c.fillRect(s[0] - wv / 2, s[1] - hv / 2, wv, Math.max(0.6 * d, hv * 0.35)); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'lighter';
    // luz: fumaça recém-saída do bocal iluminada pela chama, fogo, clarão, onda de choque e faíscas com rastro
    for (const p of F.fx) {
      if (p.life < 0) continue;
      const t = p.life / p.max, s = toS(p.x, p.y);
      if (p.k === 'smoke') { if (!p.hot || p.life > 0.15) continue; const px = (p.s0 + (p.s1 - p.s0) * ease(t)) / z; if (px < 0.6 || off(s, px)) continue; const spr = fireSpr(1); if (spr) { b2.globalAlpha = 0.09 * (1 - p.life / 0.15); b2.drawImage(spr, s[0] - px, s[1] - px, px * 2, px * 2); cov[1] += 4 * px * px / SA; } continue; }
      if (p.k === 'dust' || p.k === 'chip') continue;
      if (p.k === 'spark') { const rel = 0.045, e = toS(p.x - (p.vx - v.vx) * rel, p.y - (p.vy - v.vy) * rel); let dx = e[0] - s[0], dy = e[1] - s[1]; const L = Math.hypot(dx, dy), mx = 26 * d; if (L > mx) { dx *= mx / L; dy *= mx / L; } if (off(s, 30 * d)) continue;
        c.globalAlpha = 1 - t; c.strokeStyle = `rgb(255,${225 - 150 * t | 0},${120 - 90 * t | 0})`; c.lineWidth = Math.max(1, 1.6 * d * (1 - 0.5 * t)); c.beginPath(); c.moveTo(s[0], s[1]); c.lineTo(s[0] + (L < 1 ? 1 : dx), s[1] + dy); c.stroke(); continue; }
      const px = (p.s0 + (p.s1 - p.s0) * (p.k === 'ring' ? ease(t) : Math.sqrt(t))) / z; if (off(s, px)) continue;
      if (p.k === 'ring') { c.globalAlpha = p.a * (1 - t) * (1 - t); c.strokeStyle = 'rgb(255,226,180)'; c.lineWidth = Math.max(1, (2.6 - 2 * t) * d); c.beginPath(); c.arc(s[0], s[1], Math.max(2, px), 0, 7); c.stroke(); continue; }
      if (p.k === 'flash') { const spr = fireSpr(0), q = cap(px); if (spr) { b2.globalAlpha = p.a * Math.pow(1 - t, 2); b2.drawImage(spr, s[0] - q, s[1] - q, q * 2, q * 2); cov[1] += 4 * q * q / SA; } continue; }
      if (p.k === 'fire' || p.k === 'glow') { const r = cap(Math.max(px, 2) * 1.25), spr = fireSpr(0); if (!spr || t >= 0.4) continue; b2.globalAlpha = Math.min(1, p.a * 0.28 * (1 - t / 0.4)); b2.drawImage(spr, s[0] - r, s[1] - r, r * 2, r * 2); cov[1] += 4 * r * r / SA; } // núcleo quente aditivo só no começo
    }
    c.globalAlpha = 1; if (B2) { b2.globalAlpha = 1; c.drawImage(B2.cv, 0, 0, cw, ch); } c.globalCompositeOperation = 'source-over'; F.fxCov = cov;
  }

  // ───────────── nave ─────────────
  /** aparência da chama por tipo de motor: líquido (laranja), vácuo (azul-branco longo), pesado (amarelo com diamantes), sólido (vermelho com fagulhas), íon (feixe violeta fino) */
  function flameKind(d) {
    if (d.ispVac > 1000) return { c0: '#f0f6ff', c1: '#8ab8ff', c2: '#6d5cff', c3: '#4a2cff', core: '#c8dcff', glow: '#7a8cff', wk: 0.4, lk: 1.7 };
    if (d.type === 'srb') return { c0: '#fff0d0', c1: '#ff9a3a', c2: '#d84a1c', c3: '#6a1a0a', core: '#ffc890', glow: '#ff6a2a', wk: 1.15, lk: 1.05, sparks: true };
    if (d.ispSL && d.ispVac / d.ispSL > 2.2) return { c0: '#ffffff', c1: '#bcdcff', c2: '#7fa8ff', c3: '#3c58d8', core: '#d8ecff', glow: '#8ab4ff', wk: 0.95, lk: 1.35 };
    if (d.thrust > 400000) return { c0: '#fffbe8', c1: '#ffd36a', c2: '#f08a2c', c3: '#b8441a', core: '#ffe9a8', glow: '#ffb050', wk: 1.1, lk: 1.25, diamonds: true };
    return { c0: '#fff6de', c1: '#ffc670', c2: '#e87834', c3: '#be4618', core: '#b4dcff', glow: '#ffcd82', wk: 1, lk: 1 };
  }
  /** carenagem de junção: quando duas peças empilhadas têm larguras diferentes (ex.: motor estreito sob tanque largo) cobre o vão com uma saia cônica da cor do casco.
   *  js = Sim.joints(partes); coordenadas em metros, y para cima (mesmo referencial em que as peças são desenhadas). */
  /** casco da carenagem: cilindro com painéis e uma costura vertical, entre a base e a ponta (translúcido no editor com a visão interior ligada) */
  function fairings(c, list, opt) {
    const xr = opt && opt.xray;
    for (const s of list) {
      const x0 = s.x0, x1 = s.x1, y0 = s.y0, hh = s.y1 - s.y0; if (hh <= 0.05) continue;
      c.save(); c.globalAlpha = xr ? 0.42 : 1;
      const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, '#9aa3b4'); g.addColorStop(0.3, '#eef1f6'); g.addColorStop(0.55, '#ffffff'); g.addColorStop(1, '#7f8899');
      c.fillStyle = xr ? '#bfe0ff' : g; c.fillRect(x0, y0, x1 - x0, hh);
      c.strokeStyle = 'rgba(14,18,34,.5)'; c.lineWidth = 0.035; line(c, (x0 + x1) / 2, y0, (x0 + x1) / 2, y0 + hh, 'rgba(14,18,34,.45)', 0.035);
      for (let y = y0 + 2; y < y0 + hh - 0.1; y += 2) line(c, x0, y, x1, y, 'rgba(14,18,34,.28)', 0.03);
      c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(x0 + 0.08, y0, 0.12, hh);
      c.strokeStyle = 'rgba(14,18,34,.8)'; c.lineWidth = 0.05; c.strokeRect(x0, y0, x1 - x0, hh); c.restore();
    }
  }
  /** carenagem em cunha só entre dois trechos de casco (tanque, booster, bateria de pilha, desacoplador, colarinho), em pé e centrados.
      Motor, cone, adaptador (já é cônico), cápsula, paraquedas, perna, antena, treliça, peça deitada ou fora de eixo: nada de cunha. */
  const SKIRT_ID = new Set(['battery', 'battery_l', 'dec', 'collar_2', 'collar_4', 'fair_base_2', 'fair_base_4']);
  function skirtBody(p) { const d = p.def; if ((p.rotK || 0) % 2) return false; if (d.type === 'tank') return !d.radial && !d.depotRate; return d.type === 'srb' || SKIRT_ID.has(d.id); }
  function skirtPair(j) { if (!skirtBody(j.up) || !skirtBody(j.down)) return false; const ca = (j.a[0] + j.a[1]) / 2, cb = (j.b[0] + j.b[1]) / 2; return Math.abs(ca - cb) < 0.15; }
  function skirts(c, js, opt) {
    js = js.filter(j => j.up.def.shape !== 'truss' && j.down.def.shape !== 'truss'); // treliça não leva carenagem (é estrutura vazada, não casco)
    // conector de estágios (desacoplador axial): anel que acompanha a largura dos tanques. Se há um motor logo acima dele, vira uma carenagem oca
    // que envolve o motor e liga o combustível de cima ao estágio de baixo (visão interior = translúcida, só no editor).
    const isConn = p => p.def.type === 'decoupler' && !p.def.radial && !p.def.port, cn = new Map(), hide = new Set(), xr = opt && opt.xray;
    for (const j of js) { if (isConn(j.down)) { const r = cn.get(j.down) || {}; r.top = j.a; r.yT = j.y; r.upj = j; cn.set(j.down, r); } if (isConn(j.up)) { const r = cn.get(j.up) || {}; r.bot = j.b; r.yB = j.y; cn.set(j.up, r); } }
    const drawn = new Set();
    for (const [p, r] of cn) {
      let sh = null; // carenagem sobre o motor acima do conector
      if (r.upj && r.upj.up.def.type === 'engine') { const eng = r.upj.up, j0 = js.find(q => q.down === eng); if (j0) { sh = { eng, y0: j0.y, y1: r.upj.y, iv: [Math.min(j0.a[0], j0.b[0], r.upj.a[0]), Math.max(j0.a[1], j0.b[1], r.upj.a[1])] }; } }
      if (sh) { r.top = sh.iv; r.yT = sh.y1; if (!r.bot) r.bot = sh.iv; if (r.yB == null) r.yB = r.yT - p.h; }
      // escudo térmico logo acima, alinhado (mesma largura e posição): o conector sobe como carenagem até o topo do escudo, onde começa a peça presa nele (0.35.1)
      let sd = null; if (!sh && r.upj && r.upj.up.def.type === 'shield' && !((r.upj.up.rotK || 0) % 2)) { const s = r.upj.up; if (Math.abs(s.gx - p.gx) < 1e-6 && Math.abs(s.w - p.w) < 1e-6) sd = { s, y1: r.upj.y, y0: r.upj.y + s.h, iv: r.upj.b }; }
      if (sd) { r.top = sd.iv; drawn.add(p); const [x0, x1] = sd.iv, hh = sd.y0 - sd.y1, Pn = resolvePaint(p.paint);
        c.save(); c.globalAlpha = xr ? 0.34 : 1; const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, shade(Pn.hull, -0.3)); g.addColorStop(0.3, Pn.hull); g.addColorStop(0.55, shade(Pn.hull, 0.16)); g.addColorStop(1, shade(Pn.hull, -0.36));
        c.fillStyle = xr ? '#9fd0ff' : g; c.fillRect(x0, sd.y1 - 0.01, x1 - x0, hh + 0.01); c.strokeStyle = xr ? 'rgba(235,245,255,.7)' : 'rgba(14,18,34,.4)'; c.lineWidth = 0.03; c.strokeRect(x0, sd.y1, x1 - x0, hh);
        line(c, x0, sd.y0 - hh * 0.35, x1, sd.y0 - hh * 0.35, xr ? 'rgba(235,245,255,.5)' : 'rgba(255,255,255,.14)', 0.015); c.restore(); }
      if (!r.top || !r.bot) continue; const wt = r.top[1] - r.top[0], wb = r.bot[1] - r.bot[0]; if (!sh && Math.abs(wt - p.w) < 0.3 && Math.abs(wb - p.w) < 0.3) continue;
      drawn.add(p); if (sh) { hide.add(sh.eng); drawn.add(sh.eng); }
      if (sh) { // casco oco com nervuras entre o fundo do tanque e o conector
        const [x0, x1] = sh.iv, hh = sh.y0 - sh.y1, a = xr ? 0.34 : 1, Pn = resolvePaint(p.paint);
        c.save(); c.globalAlpha = a; const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, shade(Pn.hull, -0.3)); g.addColorStop(0.3, Pn.hull); g.addColorStop(0.55, shade(Pn.hull, 0.16)); g.addColorStop(1, shade(Pn.hull, -0.36));
        c.fillStyle = xr ? '#9fd0ff' : g; c.fillRect(x0, sh.y1, x1 - x0, hh); c.strokeStyle = xr ? 'rgba(235,245,255,.7)' : 'rgba(14,18,34,.35)'; c.lineWidth = 0.045;
        const n = Math.max(5, Math.round((x1 - x0) * 2.4)); for (let k = 1; k < n; k++) { const x = x0 + (x1 - x0) * k / n; c.beginPath(); c.moveTo(x, sh.y1); c.lineTo(x, sh.y0); c.stroke(); }
        c.strokeStyle = 'rgba(22,26,34,.5)'; c.lineWidth = 0.03; c.strokeRect(x0, sh.y1, x1 - x0, hh); c.restore();
      }
      const P = resolvePaint(p.paint), yT = r.yT, yB = r.yB, h = yT - yB, wide = Math.max(wt, wb), x0 = Math.min(r.top[0], r.bot[0]), x1 = Math.max(r.top[1], r.bot[1]);
      c.save(); c.beginPath(); c.moveTo(r.top[0], yT); c.lineTo(r.top[1], yT); c.lineTo(r.bot[1], yB); c.lineTo(r.bot[0], yB); c.closePath();
      const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, '#1f2227'); g.addColorStop(0.3, '#4a4f57'); g.addColorStop(0.36, '#5a5f67'); g.addColorStop(0.6, '#3b3f46'); g.addColorStop(1, '#1c1f24'); c.fillStyle = g; c.fill(); c.clip();
      const n = Math.max(8, Math.round(wide * 7)); for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n; line(c, x, yB + h * 0.1, x, yT - h * 0.1, 'rgba(0,0,0,.3)', 0.02); line(c, x + 0.02, yB + h * 0.1, x + 0.02, yT - h * 0.1, 'rgba(255,255,255,.06)', 0.012); } // nervuras
      line(c, x0, yB + h * 0.5, x1, yB + h * 0.5, 'rgba(8,10,14,.6)', 0.025); // linha de separação
      c.fillStyle = '#d9b23c'; for (const f of [0.1, 0.9]) c.fillRect(x0 + (x1 - x0) * f - 0.03, yB + h * 0.38, 0.06, h * 0.24); // marcas de alinhamento
      c.restore(); c.strokeStyle = 'rgba(22,26,34,.5)'; c.lineWidth = 0.03; c.lineJoin = 'round'; c.beginPath(); c.moveTo(r.top[0], yT); c.lineTo(r.top[1], yT); c.lineTo(r.bot[1], yB); c.lineTo(r.bot[0], yB); c.closePath(); c.stroke();
    }
    for (const j of js) {
      if (drawn.has(j.up) || drawn.has(j.down) || hide.has(j.up) || hide.has(j.down) || !skirtPair(j)) continue;
      const d = Math.abs(j.wA - j.wB); if (d < 0.3) continue;
      const wideTop = j.wA > j.wB, wide = wideTop ? j.a : j.b, nar = wideTop ? j.b : j.a, host = wideTop ? j.up : j.down, tgt = wideTop ? j.down : j.up;
      const hs = Math.min(clamp(d * 0.5, 0.25, 0.9), tgt.h * 0.5), ys = j.y + (wideTop ? -hs : hs), P = resolvePaint(host.paint);
      const g = c.createLinearGradient(wide[0], 0, wide[1], 0); g.addColorStop(0, shade(P.hull, -0.28)); g.addColorStop(0.3, P.hull); g.addColorStop(0.55, shade(P.hull, 0.14)); g.addColorStop(1, shade(P.hull, -0.34));
      c.beginPath(); c.moveTo(wide[0], j.y); c.lineTo(wide[1], j.y); c.lineTo(nar[1], ys); c.lineTo(nar[0], ys); c.closePath();
      c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(22,26,34,.5)'; c.lineWidth = 0.03; c.lineJoin = 'round'; c.stroke();
      c.strokeStyle = 'rgba(20,24,30,.35)'; c.lineWidth = 0.025; c.beginPath(); c.moveTo(wide[0] + 0.03, j.y); c.lineTo(wide[1] - 0.03, j.y); c.stroke(); // costura na junção
      c.strokeStyle = 'rgba(14,18,34,.55)'; c.lineWidth = 0.04; c.beginPath(); c.moveTo(nar[0], ys); c.lineTo(nar[1], ys); c.stroke();
    }
  }
  /** pernas de pouso abrem perto do solo (ou pousadas) e recolhem ao subir; animação suave */
  function legExt(p, v, alt, now) { const tg = v.legsWant ? 1 : 0; /* só abre pelo botão: a colisão segue o mesmo estado (recolhida, a nave apoia no motor) */ const dt = p._lt ? Math.min(0.1, (now - p._lt) / 1000) : 0; p._lt = now; p._lx = p._lx == null ? tg : (p._lx < tg ? Math.min(tg, p._lx + dt / 0.9) : Math.max(tg, p._lx - dt / 0.9)); return Math.round(p._lx * 12) / 12; }
  function vessel(c, v, toS, z, camAng, active, d, X) {
    const { Sim, w, now } = X, Bd = w.bodies[v.body], alt = Math.hypot(v.x, v.y) - Bd.radius, air = clamp(Sim.densityAt(Bd, alt) / 1.2, 0, 1);
    const s = toS(v.x, v.y); c.save(); c.translate(s[0], s[1]); c.rotate(-(v.ang - camAng)); c.scale(1 / z, -1 / z);
    c.globalCompositeOperation = 'lighter';
    for (const p of v.parts) {
      if (!((p.def.type === 'engine' || p.def.type === 'srb') && p.active && v.thrustN > 0 && (p.fuel > 0 || p.def.type === 'engine'))) continue;
      c.save(); c.translate(p.lx, p.ly); c.rotate((p.rotK || 0) * Math.PI / 2);
      const thr = p.def.type === 'srb' ? 1 : v.throttle, y0 = -p.def.h / 2, wide = 1 + (1 - air) * 0.9, K = flameKind(p.def);
      const len = (1.4 + 4.2 * thr) * K.lk * (0.85 + 0.3 * Math.random()) * (1 + (1 - air) * 0.8), wv = p.def.w * 0.36 * K.wk * wide, x = 0;
      let g = c.createLinearGradient(0, y0, 0, y0 - len); g.addColorStop(0, rgba(K.c0, 0.9)); g.addColorStop(0.25, rgba(K.c1, 0.75)); g.addColorStop(0.6, rgba(K.c2, 0.34)); g.addColorStop(1, rgba(K.c3, 0));
      c.fillStyle = g; c.beginPath(); c.moveTo(x - wv, y0); c.quadraticCurveTo(x - wv * 0.9, y0 - len * 0.55, x, y0 - len); c.quadraticCurveTo(x + wv * 0.9, y0 - len * 0.55, x + wv, y0); c.closePath(); c.fill();
      g = c.createLinearGradient(0, y0, 0, y0 - len * 0.6); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, rgba(K.core, 0)); c.fillStyle = g;
      c.beginPath(); c.moveTo(x - wv * 0.4, y0); c.quadraticCurveTo(x - wv * 0.35, y0 - len * 0.3, x, y0 - len * 0.6); c.quadraticCurveTo(x + wv * 0.35, y0 - len * 0.3, x + wv * 0.4, y0); c.fill();
      if (K.diamonds && air < 0.6) { c.fillStyle = 'rgba(255,255,255,.55)'; for (let k = 1; k <= 4; k++) { const yy = y0 - len * 0.16 * k, rw = wv * 0.42 * (1 - k * 0.17); c.beginPath(); c.ellipse(x, yy, Math.max(0.02, rw), len * 0.045, 0, 0, 7); c.fill(); } }
      if (K.sparks) { c.fillStyle = rgba(K.c1, 0.8); for (let k = 0; k < 5; k++) { const sx = (Math.random() - 0.5) * wv * 2.2, sy = y0 - Math.random() * len * 1.1; c.beginPath(); c.arc(sx, sy, 0.05 + Math.random() * 0.07, 0, 7); c.fill(); } }
      g = c.createRadialGradient(x, y0, 0, x, y0, wv * 2.6); g.addColorStop(0, rgba(K.glow, 0.28)); g.addColorStop(1, rgba(K.glow, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y0, wv * 2.6, 0, 7); c.fill();
      c.restore();
    }
    if (v.rcsRot || v.rcsTx || v.rcsTy) { // nuvens de gás dos bicos RCS: giro e translação
      for (const p of v.parts) {
        if (p.def.type !== 'rcs' || !(p.def.rcsTorque || p.def.rcsThrust)) continue; const hw = p.def.w / 2, hh = p.def.h / 2, ring = p.def.look === 'ring';
        const puff = (x, y, dx, dy, k) => { const L = (0.7 + 1.1 * k) * (0.7 + 0.5 * Math.random()), ww = 0.16 + 0.1 * Math.random(); const g2 = c.createLinearGradient(x, y, x + dx * L, y + dy * L); g2.addColorStop(0, 'rgba(235,245,255,.95)'); g2.addColorStop(1, 'rgba(160,200,255,0)'); c.fillStyle = g2; c.beginPath(); c.moveTo(x - dy * ww, y + dx * ww); c.lineTo(x + dx * L, y + dy * L); c.lineTo(x + dy * ww, y - dx * ww); c.closePath(); c.fill(); };
        const rk0 = (p.rotK || 0) * Math.PI / 2, cr = Math.cos(rk0), sr = Math.sin(rk0), pf = (x, y, dx, dy, k) => { const ox = x - p.lx, oy = y - p.ly; puff(p.lx + ox * cr - oy * sr, p.ly + ox * sr + oy * cr, dx * cr - dy * sr, dx * sr + dy * cr, k); }; // bicos acompanham o giro da peça
        const r = v.rcsRot || 0; if (r) { const k = Math.abs(r), sg = r > 0 ? 1 : -1; // giro anti-horário: bico direito expele para baixo, o esquerdo para cima
          pf(p.lx + hw, p.ly, 0, -sg, k); pf(p.lx - hw, p.ly, 0, sg, k); if (ring) { pf(p.lx + hw * 0.4, p.ly, 0, -sg, k); pf(p.lx - hw * 0.4, p.ly, 0, sg, k); } }
        if (v.rcsTx) pf(p.lx - Math.sign(v.rcsTx) * hw, p.ly, -Math.sign(v.rcsTx), 0, Math.abs(v.rcsTx));
        if (v.rcsTy) pf(p.lx, p.ly - Math.sign(v.rcsTy) * hh, 0, -Math.sign(v.rcsTy), Math.abs(v.rcsTy));
      }
    }
    c.globalCompositeOperation = 'source-over';
    const MR = mergedOf(v, X);
    for (const [pi, p] of v.parts.entries()) {
      if (p.deployed && (p.def.type === 'chute' || p.def.chuteTip)) drawCanopy(c, p, v, now, z);
      if (MR.hide.has(pi)) continue; { const m = MR.lead.get(pi); if (m) { c.save(); c.translate(m.x, m.y); drawPartR(c, m.def, m.rotK, { fx: m.fx, fy: m.fy, paint: p.paint, mark: m.mark }); c.restore(); continue; } } // fileira de tanques/vigas: um desenho só
      c.save(); c.translate(p.lx - p.w / 2, p.ly - p.h / 2); drawPartR(c, p.def, p.rotK, { fired: p.fired, fx: p.fx, fy: p.fy, img: X.imgFor ? X.imgFor(p.def) : null, paint: p.paint, mark: p.mark, ext: p.def.type === 'solar' ? (p.ext == null ? 1 : p.ext) : (p.def.id === 'leg' || p.def.tele) ? legExt(p, v, alt, now) : p.def.wheel ? (((v.odo && v.odo[v.body]) || 0) / (Math.PI * Math.min(p.def.w, p.def.h) * 0.92) % 1 + 1) % 1 : undefined, anch: (p.def.type === 'solar' || p.def.id === 'fin' || p.def.id === 'leg' || p.def.tele) ? (((p.rotK || 0) === 0 ? p.gx + p.w / 2 >= 0 : (p.rotK === 2 ? p.gx + p.w / 2 < 0 : true)) !== !!p.fa ? 'L' : 'R') : undefined }); c.restore();
    }
    if (v.jts) skirts(c, v.jts);
    if (v.fairFx && v.fairFx.length) { // carenagem aberta: as duas metades giram para fora e caem, depois somem
      v.fairFx = v.fairFx.filter(f => Date.now() - f.t0 < 3200);
      for (const f of v.fairFx) { const age = (Date.now() - f.t0) / 1000, op = Math.min(1, age / 0.9), op2 = op * op * (3 - 2 * op), al = 1 - Math.max(0, Math.min(1, (age - 1.8) / 1.3));
        for (const r of f.rects) { const mid = (r.x0 + r.x1) / 2, fall = 0.5 * 2.2 * age * age * age * 0.35;
          for (const sd of [-1, 1]) { const hx = sd < 0 ? r.x0 : r.x1; c.save(); c.globalAlpha = al; c.translate(hx + sd * 0.6 * age * age, r.y0 - fall); c.rotate(sd * -1.15 * op2 * (1 + 0.3 * age)); c.translate(-hx, -r.y0);
            fairings(c, [sd < 0 ? { x0: r.x0, x1: mid, y0: r.y0, y1: r.y1 } : { x0: mid, x1: r.x1, y0: r.y0, y1: r.y1 }]); c.restore(); } } }
    }
    if (X.Sim && X.Sim.fairingShells) { const sh = X.Sim.fairingShells(v.parts); if (sh.length) fairings(c, sh.map(s => { const off = s.base.lx - (s.base.gx + s.base.w / 2); return { x0: s.x0 + off, x1: s.x1 + off, y0: s.y0 + (s.base.ly - (s.base.gy + s.base.h / 2)), y1: s.y1 + (s.base.ly - (s.base.gy + s.base.h / 2)) }; })); }
    c.restore();
    if (!active && z > 0.5) { c.fillStyle = '#fff'; c.beginPath(); c.arc(s[0], s[1], 3 * d, 0, 7); c.fill(); }
  }

  // ───────────── trajetória prevista (órbita kepleriana, sem arrasto) ─────────────
  // Elementos orbitais do estado REAL (a vista interpolada move só a posição; elementos com posição interpolada + velocidade real fazem a linha da órbita tremer, mais visível com zoom)
  function elReal(Sim, w, v) { return Sim.elements(w, v._rv ? Object.assign({}, v, v._rv) : v); }
  function pathLine(c, X, toS, d, diag, R, th) {
    const { w, v, Sim } = X, el = elReal(Sim, w, v), rx = v._rv ? v._rv.x : v.x, ry = v._rv ? v._rv.y : v.y;
    if (!isFinite(el.a) || !isFinite(el.e) || Math.abs(el.e - 1) < 1e-4) return;
    const s = el.ccw ? 1 : -1, p0 = el.a * (1 - el.e * el.e); if (!(p0 > 0)) return;
    let nu0 = s * (Math.atan2(ry, rx) - el.argPe); nu0 = Math.atan2(Math.sin(nu0), Math.cos(nu0));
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
    const alt = Math.hypot(v.x, v.y) - R, phi = Math.atan2(v.y, v.x), rotA = (Bd.omega || 0) * w.t, camAng = phi - Math.PI / 2, sa = Sim.sunAngleAt(w, v.body, w.t);
    const day = sstep(-0.2, 0.3, Math.cos(phi - sa)), cy0 = H * (0.5 + ((window.OFAstro && OFAstro.on && OFAstro.camDy) || 0)), cx0 = W / 2 - ((window.OFAstro && OFAstro.on && OFAstro.camSx) || 0) / z, diag = Math.hypot(W, H) * z;
    const toS = (x, y) => { const r = Sim.rot(x - v.x, y - v.y, -camAng); return [cx0 + r[0] / z, cy0 - r[1] / z]; };
    const shk = Math.max(reduceMotion() ? 0 : Math.min(1, Math.max(0, ((v.aeroG || 0) - 0.5) / 5)) * 5 * d, shakePx(F, d)); // tremor: desaceleração do ar ou trauma de eventos (explosão, separação, pouso), o maior vence
    c.save(); if (shk > 0.05) { c.translate(W / 2 + (Math.random() - 0.5) * 2 * shk, H / 2 + (Math.random() - 0.5) * 2 * shk); c.scale(1.02, 1.02); c.translate(-W / 2, -H / 2); }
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
    if (starA > 0.25) { c.globalCompositeOperation = 'lighter'; for (const [nx, ny, nr, nc] of [[0.2 - camAng * 0.05, 0.25, 0.8, 'rgba(110,60,170,.09)'], [0.85 - camAng * 0.03, 0.75, 0.7, 'rgba(30,130,150,.08)']]) { const ng = c.createRadialGradient(W * nx, H * ny, 0, W * nx, H * ny, Math.max(W, H) * nr); ng.addColorStop(0, nc.replace(/[\d.]+\)$/, m => (parseFloat(m) * starA).toFixed(3) + ')')); ng.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = ng; c.fillRect(0, 0, W, H); } c.globalCompositeOperation = 'source-over'; }
    // sol
    const sdx = Math.cos(sa - camAng), sdy = -Math.sin(sa - camAng), sx = W / 2 + sdx * W * 0.5, sy = H * 0.5 + sdy * H * 0.8, vis = (ah ? clamp(0.25 + day, 0, 1) : 1) * (ah ? 1 - f * 0.3 : 1);
    c.globalCompositeOperation = 'lighter'; g = c.createRadialGradient(sx, sy, 0, sx, sy, H * 0.8); g.addColorStop(0, `rgba(255,225,170,${0.3 * vis})`); g.addColorStop(0.15, `rgba(255,200,130,${0.1 * vis})`); g.addColorStop(1, 'rgba(255,160,80,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(sx, sy, 0, sx, sy, H * 0.045); g.addColorStop(0, `rgba(255,255,240,${vis})`); g.addColorStop(0.7, `rgba(255,240,190,${0.9 * vis})`); g.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = g; c.beginPath(); c.arc(sx, sy, H * 0.045, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over';
    // luas: na direção real de cada uma, com a fase certa (iluminada pelo Sol); perto do Sol ficam "novas" e quase invisíveis
    for (const Cb of w.list) if (Cb.parent === Bd.id && Cb.orbit && Sim.bodyRel) {
      const s = Sim.bodyRel(w, Cb, w.t), mx = s.x - v.x, my = s.y - v.y, dist = Math.hypot(mx, my); if (!(dist > Cb.radius)) continue;
      const psi = Math.atan2(my, mx), ux = Math.cos(psi - camAng), uy = -Math.sin(psi - camAng), mxs = W / 2 + ux * W * 0.5, mys = H * 0.5 + uy * H * 0.8;
      const rpx = clamp(Cb.radius / dist * H * 2.6, 6 * d, H * 0.085), k = (1 + (Math.cos(sa) * -mx + Math.sin(sa) * -my) / dist) / 2; // fração iluminada
      if (mxs < -rpx || mxs > W + rpx || mys < -rpx || mys > H + rpx) continue;
      const al = (ah ? 0.5 + 0.5 * (1 - day) * (1 - f * 0.0) : 1), gc = Cb.colors && Cb.colors.ground || '#b9bcc4';
      c.save(); c.translate(mxs, mys); c.globalAlpha = al;
      c.fillStyle = 'rgba(30,36,52,.55)'; c.beginPath(); c.arc(0, 0, rpx, 0, 7); c.fill(); // lado escuro (luz cinérea)
      c.rotate(Math.atan2(sdy, sdx)); c.fillStyle = mix(gc, '#ffffff', 0.35);
      c.beginPath(); c.arc(0, 0, rpx, -Math.PI / 2, Math.PI / 2); const rxe = rpx * Math.abs(1 - 2 * k); if (k < 0.5) c.ellipse(0, 0, rxe, rpx, 0, Math.PI / 2, -Math.PI / 2, true); else c.ellipse(0, 0, rxe, rpx, 0, Math.PI / 2, Math.PI * 1.5, false); c.closePath(); c.fill();
      c.restore();
    }
    // trajetos de polígono (terreno)
    const dl = Math.min(Math.PI, 1.7 * diag / R + 0.002), thf = Sim.hasTerrain && Sim.hasTerrain(Bd) ? (() => { const lodM = 2 * dl * R / 170; return a => Sim.terrainH(Bd, a - rotA, lodM); })() : null;
    const polyPath = (Rr, hf) => { c.beginPath(); const n = hf ? 170 : 110; for (let i = 0; i <= n; i++) { const a = phi - dl + 2 * dl * i / n, rr = Rr + (hf ? hf(a) : 0), p = toS(rr * Math.cos(a), rr * Math.sin(a)); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } if (dl >= Math.PI) c.closePath(); else { const ri = Math.max(0, Math.min(R, Math.hypot(v.x, v.y)) - 3 * diag); for (const a of [phi + dl, phi - dl]) { const p = toS(ri * Math.cos(a), ri * Math.sin(a)); c.lineTo(p[0], p[1]); } c.closePath(); } };
    // halo atmosférico visto do espaço
    if (ah && alt > ah * 0.2) {
      const k = clamp((alt - ah * 0.2) / (ah * 0.5), 0, 1) * (0.35 + 0.65 * day), ac = Bd.colors.atmo || '#7ec8ff';
      for (const s of [1, 0.65, 0.35]) { polyPath(R + ah * s); c.fillStyle = rgba(ac, 0.11 * k); c.fill(); }
    }
    // colinas ao fundo
    const hl = alt < (ah ? 7000 : 3500) ? clamp(1 - alt / (ah ? 7000 : 3500), 0, 1) : 0;
    if (hl > 0.01) {
      const base = ah ? Hc : '#15151a', lamMin = W * z * 0.9, L = [{ amp: Math.min(1100, R * 0.0018, H * z * 0.16), fq: 2 * Math.PI / Math.max(16000, lamMin * 1.4), col: mix(base, g2, 0.4), ph: 0 }, { amp: Math.min(520, R * 0.0009, H * z * 0.09), fq: 2 * Math.PI / Math.max(6000, lamMin * 0.7), col: mix(base, g2, 0.68), ph: 5 }, { amp: Math.min(240, R * 0.0004, H * z * 0.05), fq: 2 * Math.PI / Math.max(2600, lamMin * 0.35), col: mix(base, gcol, 0.82), ph: 11 }];
      for (const l of L) { polyPath(R, a => l.amp * (0.5 + 0.5 * ridge((a - rotA) * R * l.fq + l.ph))); c.globalAlpha = hl; c.fillStyle = l.col; c.fill(); c.strokeStyle = rgba(shade(l.col, 0.3), 0.55 * (0.3 + 0.7 * day)); c.lineWidth = 2 * d; c.stroke(); }
      c.globalAlpha = 1;
    }
    // nuvens (camadas finas e suaves)
    if (ah && alt < ah * 0.6) {
      const sp = Math.max(1400, diag / 26), k0 = Math.floor(((phi - rotA) * R - diag * 1.3) / sp), k1 = Math.ceil(((phi - rotA) * R + diag * 1.3) / sp), vis2 = clamp(1 - alt / (ah * 0.6), 0, 1) * (0.2 + 0.8 * day) * (0.55 + 0.45 * WX.cloud);
      for (let k = k0; k <= k1; k++) {
        if (hash(k) < 0.78 - 0.55 * Math.min(1, WX.cloud)) continue;
        const cAlt = (1500 + hash(k * 1.7) * 6500) * (ah / 45000), cw = 900 + hash(k * 2.3) * 2600, ang = (k * sp + (hash(k * 3.1) - 0.5) * sp * 0.8) / R + rotA, p = toS((R + cAlt) * Math.cos(ang), (R + cAlt) * Math.sin(ang)), px = cw / z;
        if (px < 3 || px > 80000 || p[0] < -px || p[0] > W + px) continue;
        for (let j = 0; j < 7; j++) {
          const ox = (j - 3) * cw * 0.15 / z + (hash(k + j * 0.7) - 0.5) * cw * 0.1 / z, oy = -(hash(k + j) * 0.3) * cw * 0.05 / z, rx = cw * (0.16 + 0.1 * hash(k + j * 1.3)) / z, ry = rx * (0.2 + 0.1 * hash(k + j));
          const tint = mix('#9fb4d2', '#ffffff', 0.25 + 0.4 * day);
          c.fillStyle = rgba(tint, 0.42 * vis2); c.beginPath(); c.ellipse(p[0] + ox, p[1] + oy + ry * 0.75, rx * 1.05, ry * 1.05, 0, 0, 7); c.fill();
          c.fillStyle = rgba(mix('#c9d3e6', '#fffaf0', day), 0.8 * vis2); c.beginPath(); c.ellipse(p[0] + ox, p[1] + oy + ry * 0.2, rx, ry, 0, 0, 7); c.fill();
          c.fillStyle = rgba('#ffffff', 0.45 * vis2 * day); c.beginPath(); c.ellipse(p[0] + ox - rx * 0.12, p[1] + oy - ry * 0.25, rx * 0.62, ry * 0.55, 0, 0, 7); c.fill();
        }
      }
    }
    // chão
    polyPath(R, thf); const sp0 = toS(R * Math.cos(phi), R * Math.sin(phi)), lit = 0.25 + 0.75 * day;
    g = c.createLinearGradient(sp0[0], sp0[1], sp0[0], sp0[1] + Math.min(H * 0.8, 9000 / z)); g.addColorStop(0, mix('#05070a', shade(gcol, 0.1), lit)); g.addColorStop(1, mix('#05070a', g2, lit)); c.fillStyle = g; c.fill();
    if (Rpx < Math.max(W, H) * 4) { // vista afastada: continentes, crateras e gelo em vez de uma bola lisa
      const fade = clamp(1 - (Rpx - Math.max(W, H) * 1.2) / (Math.max(W, H) * 2.8), 0, 1);
      if (fade > 0.01) { c.save(); c.globalAlpha = fade; planetFeatures(c, Bd, pc[0], pc[1], Rpx, d, sdx, sdy, camAng - (Bd.omega || 0) * w.t); c.restore(); }
      if (fade > 0.01 && !Bd.star) { // terminador: o lado oposto ao Sol fica escuro (antes o globo inteiro aparecia iluminado)
        c.save(); c.beginPath(); c.arc(pc[0], pc[1], Rpx, 0, 7); c.clip(); c.globalAlpha = fade;
        const ng = c.createLinearGradient(pc[0] + sdx * Rpx, pc[1] + sdy * Rpx, pc[0] - sdx * Rpx, pc[1] - sdy * Rpx);
        ng.addColorStop(0, 'rgba(2,4,12,0)'); ng.addColorStop(0.43, 'rgba(2,4,12,0)'); ng.addColorStop(0.52, 'rgba(2,4,12,.5)'); ng.addColorStop(0.64, 'rgba(2,4,12,.86)'); ng.addColorStop(1, 'rgba(2,4,12,.92)');
        c.fillStyle = ng; c.fillRect(pc[0] - Rpx, pc[1] - Rpx, 2 * Rpx, 2 * Rpx); c.restore(); }
    }
    if (z < 3) {
      c.save(); polyPath(R, thf); c.clip();
      const cs = Math.pow(2, Math.round(Math.log2(Math.max(1.5, z * 16)))), k0 = Math.floor(((phi - rotA) * R - diag * 0.9) / cs), k1 = Math.ceil(((phi - rotA) * R + diag * 0.9) / cs);
      if (k1 - k0 < 300) for (let k = k0; k <= k1; k++) for (let j = 0; j < 3; j++) {
        const hh = hash(k * 3.1 + j * 17.7); if (hh < 0.35) continue;
        const dep = cs * (0.25 + j * 1.1 + hash(k + j) * 0.8), a = (k + hash(k * 5 + j)) * cs / R + rotA, p = toS((R - dep) * Math.cos(a), (R - dep) * Math.sin(a)), len = cs * (0.5 + hash(k + 9 + j) * 1.2) / z;
        c.strokeStyle = hh > 0.72 ? `rgba(255,255,255,${0.06 * lit})` : 'rgba(0,0,0,.14)'; c.lineWidth = Math.max(1, cs * 0.12 / z); c.beginPath(); c.moveTo(p[0] - len / 2, p[1]); c.lineTo(p[0] + len / 2, p[1]); c.stroke();
      }
      c.restore();
    }
    // linha do horizonte
    c.beginPath(); for (let i = 0; i <= 170; i++) { const a = phi - dl + 2 * dl * i / 170, rr = R + (thf ? thf(a) : 0), p = toS(rr * Math.cos(a), rr * Math.sin(a)); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }
    if (ah) { c.strokeStyle = rgba(Bd.colors.atmo || '#9cf', 0.22 * (0.3 + day)); c.lineWidth = 7 * d; c.stroke(); }
    c.strokeStyle = mix(gcol, '#ffffff', 0.35 * lit); c.lineWidth = 1.6 * d; c.stroke();
    // plataforma e vegetação (só perto do ponto de lançamento do corpo raiz)
    const a0 = Math.PI / 2 + (Bd.omega || 0) * w.t;
    if (Bd.id === w.rootId && Math.abs(Math.atan2(Math.sin(phi - a0), Math.cos(phi - a0))) * R < 5000) {
      const p = toS(R * Math.cos(a0), R * Math.sin(a0)); c.save(); c.translate(p[0], p[1]); c.rotate(camAng - (a0 - Math.PI / 2)); c.scale(1 / z, -1 / z); const dm = 0.55 + 0.45 * day;
      if (z < 1.5) {
        const half = W * z * 0.6; for (let i = -Math.ceil(half / 3.7); i <= Math.ceil(half / 3.7); i++) { const x = i * 3.7 + (hash(i) - 0.5) * 2.5; if (Math.abs(x) < 17 || (x > 17 && x < 54)) continue; const hh = 0.5 + hash(i + 7) * 1.1, gg = hash(i * 1.3); c.fillStyle = mix('#2b3220', '#667150', gg * dm); c.beginPath(); c.moveTo(x - 0.25, 0); c.lineTo(x - 0.1, hh); c.lineTo(x, 0); c.moveTo(x, 0); c.lineTo(x + 0.12, hh * 1.2); c.lineTo(x + 0.3, 0); c.fill(); if (hash(i + 3) > 0.93) { c.fillStyle = mix('#3d4147', '#868b93', dm); c.beginPath(); c.ellipse(x, 0.25, 0.7 + hash(i) * 0.6, 0.45, 0, 0, 7); c.fill(); } }
      }
      const dim = k => mix('#05070a', k, dm), ng = 1 - day;
      // base de concreto com friso de aviso e letreiro
      const pg = c.createLinearGradient(0, -2.2, 0, 0); pg.addColorStop(0, dim('#9a9aa2')); pg.addColorStop(1, dim('#5b5e6b')); c.fillStyle = pg; c.fillRect(-14, -2.2, 28, 2.2);
      hazard(c, -14, -0.42, 28, 0.42, 0.7, dim('#e4aa3c'), dim('#1a1d2b')); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(-14, 0, 28, 0.08);
      c.fillStyle = dim('#3d4152'); c.fillRect(-2.6, -1.25, 5.2, 1.25); hazard(c, -2.6, -0.2, 5.2, 0.2, 0.3, dim('#e4aa3c'), dim('#1a1d2b'));
      const tx = -9.5, th2 = 44, tcol = dim('#e8602c'), tw = dim('#f1e6cf');
      for (const dx of [-0.9, 0.9]) line(c, tx + dx, 0, tx + dx, th2, tcol, 0.24);
      for (let y = 0; y < th2; y += 3) { line(c, tx - 0.9, y, tx + 0.9, y + 3, tw, 0.1); line(c, tx + 0.9, y, tx - 0.9, y + 3, tw, 0.1); line(c, tx - 0.9, y, tx + 0.9, y, tcol, 0.14); }
      for (const ay of [18, 31]) { c.fillStyle = dim('#27345a'); c.fillRect(tx + 0.9, ay - 0.4, 6.6 + (ay > 20 ? 0 : 0.2), 0.8); hazard(c, tx + 0.9, ay + 0.4, 6.6, 0.22, 0.4, dim('#e4aa3c'), dim('#1a1d2b')); }
      line(c, tx, th2, tx, th2 + 6, dim('#d8d2c2'), 0.14); c.fillStyle = Math.sin(now / 400) > 0 ? '#ff3d3d' : '#661a1a'; c.beginPath(); c.arc(tx, th2 + 6.2, 0.42, 0, 7); c.fill();
      // prédio de controle, esferas de propelente e biruta
      c.fillStyle = dim('#efe4cb'); c.fillRect(20, 0, 13, 6.2); c.fillStyle = dim('#27345a'); c.fillRect(19.4, 6.2, 14.2, 0.9); c.fillStyle = dim('#e8602c'); c.fillRect(20, 3.1, 13, 0.55);
      for (let k = 0; k < 4; k++) { c.fillStyle = ng > 0.35 ? '#ffd27a' : dim('#6aa0cf'); c.fillRect(21.2 + k * 2.9, 4.1, 1.7, 1.5); }
      c.fillStyle = dim('#27345a'); c.fillRect(25.6, 0, 2.2, 2.5);
      for (const sx of [40, 48]) { for (const lx of [-2.2, 2.2]) line(c, sx + lx, 0, sx + lx * 0.45, 3.6, dim('#4a5064'), 0.3); const sg = c.createRadialGradient(sx - 1.4, 8.2, 0.4, sx, 7, 4.6); sg.addColorStop(0, dim('#fbf3df')); sg.addColorStop(1, dim('#a79f8a')); c.fillStyle = sg; c.beginPath(); c.arc(sx, 7, 4.2, 0, 7); c.fill(); c.strokeStyle = dim('#27345a'); c.lineWidth = 0.14; c.stroke(); c.fillStyle = dim('#e8602c'); c.fillRect(sx - 4.2, 6.7, 8.4, 0.6); }
      line(c, 15.5, 0, 15.5, 7, dim('#d8d2c2'), 0.14); for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? dim('#f1e6cf') : dim('#e8602c'); c.beginPath(); c.moveTo(15.5 + k * 0.85, 6.9 - Math.sin(now / 600 + k) * 0.15 * k); c.lineTo(16.35 + k * 0.85, 6.9 - Math.sin(now / 600 + k + 1) * 0.15 * k); c.lineTo(16.35 + k * 0.85, 6.15 - Math.sin(now / 600 + k + 1) * 0.1 * k); c.lineTo(15.5 + k * 0.85, 6.3); c.fill(); }
      c.restore();
    }
    if (Bd.colony) colonyScene(c, w, Bd, R, phi, toS, camAng, z, now, day);
    if (F.showPath !== false && !v.landed && !v.dead && Sim.hasSignal(w, v)) pathLine(c, X, toS, d, diag, R, th);
    // partículas atrás da nave
    fxDraw(c, X, toS, z, d, day);
    // naves
    X.day = day; if (window.OFAstro && OFAstro.decor) OFAstro.decor(c, X, toS, z); // bandeiras e caixas de oxigênio deixadas no chão
    for (const q of w.vessels) if (q.body === v.body && !q.dead) vessel(c, q, toS, z, camAng, q === v, d, X);
    if (window.OFAstro && window.OFAstro.on) window.OFAstro.world(c, X, toS, z); // astronauta fora da nave (só com OFAstro.on)
    for (const q of w.vessels) if (q.chargeTo != null && q.body === v.body && !q.dead) { const o = w.vessels.find(x => x.id === q.chargeTo); if (!o) continue; const a = toS(q.x, q.y), e = toS(o.x, o.y); c.save(); c.strokeStyle = 'rgba(120,255,170,.85)'; c.lineWidth = Math.max(1.5, 0.09 / z); c.setLineDash([8 * d, 6 * d]); c.lineDashOffset = -(now / 40) % 28; c.beginPath(); c.moveTo(a[0], a[1] - 0.6 / z); c.quadraticCurveTo((a[0] + e[0]) / 2, Math.max(a[1], e[1]) + 1.2 / z, e[0], e[1] - 0.6 / z); c.stroke(); c.restore(); }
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
      // reentrada: línguas de fogo nascem da BORDA da nave que enfrenta o ar e seguem o contorno dela
      const rvx = v.vx + (Bd.omega || 0) * v.y, rvy = v.vy - (Bd.omega || 0) * v.x, rsp = Math.hypot(rvx, rvy), uwx = (rsp > 50 ? rvx : v.vx) / (rsp > 50 ? rsp : sp), uwy = (rsp > 50 ? rvy : v.vy) / (rsp > 50 ? rsp : sp), nwx = -uwy, nwy = uwx;
      const sz = Math.max(3, v.b ? Math.max(v.b.x1 - v.b.x0, v.b.y1 - v.b.y0) : 6), pr = []; // pontos do contorno: [ao longo do fluxo, lateral]
      for (const pt of v.parts) { let q = pt.pts; if (!q || q.length < 3 || pt.def.type === 'chute' && !pt.deployed) continue;
        if (pt.def.type === 'solar') { const e2 = 0.07 + 0.93 * clamp(pt.ext == null ? 1 : pt.ext, 0, 1); if (e2 < 0.999 && (pt.rotK || 0) % 2 === 0) { const rk = pt.rotK || 0, fromR = !((rk === 0 ? pt.gx + pt.w / 2 >= 0 : rk === 2 ? pt.gx + pt.w / 2 < 0 : true)), x0 = fromR ? pt.lx + pt.w / 2 : pt.lx - pt.w / 2; q = q.map(([qx, qy]) => [x0 + (qx - x0) * e2, qy]); } } // painel recolhido só expõe o feixe dobrado (o fogo acompanha a abertura)
        for (let k = 0; k < q.length; k++) { const a = Sim.rot(q[k][0], q[k][1], v.ang), b2 = Sim.rot(q[(k + 1) % q.length][0], q[(k + 1) % q.length][1], v.ang), m = Math.max(1, Math.ceil(Math.hypot(b2[0] - a[0], b2[1] - a[1]) / 0.3)); for (let e = 0; e < m; e++) { const f = e / m, ox = a[0] + (b2[0] - a[0]) * f, oy = a[1] + (b2[1] - a[1]) * f; pr.push([ox * uwx + oy * uwy, ox * nwx + oy * nwy]); } } }
      if (pr.length > 3) {
        let lmin = 1e9, lmax = -1e9; for (const q of pr) { lmin = Math.min(lmin, q[1]); lmax = Math.max(lmax, q[1]); }
        const NB = clamp(Math.round((lmax - lmin) / 0.3), 5, 30), bw = (lmax - lmin) / NB + 1e-6, env = new Array(NB).fill(-1e9);
        for (const q of pr) { const b = Math.min(NB - 1, Math.floor((q[1] - lmin) / bw)); if (q[0] > env[b]) env[b] = q[0]; }
        const pts = []; for (let b = 0; b < NB; b++) if (env[b] > -1e8) pts.push([env[b], lmin + (b + 0.5) * bw]); // borda de ataque
        const S2 = (a, l) => toS(v.x + uwx * a + nwx * l, v.y + uwy * a + nwy * l), lc = (lmin + lmax) / 2, wpx = Math.max(1.2 * d, bw / z);
        c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
        // capa de plasma contínua (não mais fios soltos): a borda de ataque vira uma lâmina de fogo que escorre para trás,
        // com comprimento variando suavemente ao longo da borda (ondas lentas) e duas camadas: externa laranja-avermelhada e núcleo claro
        const half = Math.max(0.5, (lmax - lmin) / 2), Lb = sz * (0.25 + 1.25 * glow), sn = Sim.rot(nwx, nwy, -camAng), nsx = sn[0], nsy = -sn[1];
        const layer = (kL, al, cols) => {
          const F2 = [], B2 = [];
          for (let i = 0; i < pts.length; i++) {
            const [a, l] = pts[i], u = (l - lc) / half, wav = 0.78 + 0.16 * Math.sin(now / 140 + i * 0.55) + 0.1 * Math.sin(now / 67 + i * 1.3), side = 1 - 0.45 * u * u, L = Lb * kL * wav * side;
            F2.push(S2(a + 0.04, l)); B2.push(S2(a - L, l + u * L * 0.22));
          }
          const f0 = F2[F2.length >> 1], b0 = B2[B2.length >> 1], gr = c.createLinearGradient(f0[0], f0[1], b0[0], b0[1]);
          gr.addColorStop(0, `rgba(${cols[0]},${al})`); gr.addColorStop(0.25, `rgba(${cols[1]},${0.8 * al})`); gr.addColorStop(0.6, `rgba(${cols[2]},${0.4 * al})`); gr.addColorStop(1, `rgba(${cols[2]},0)`);
          c.fillStyle = gr; c.beginPath(); F2.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]));
          // pontas laterais arredondadas: a lâmina se abre um pouco para fora nas bordas
          const e1 = F2[F2.length - 1], e2 = B2[B2.length - 1]; c.quadraticCurveTo(e1[0] + nsx * 3 * d * kL, e1[1] + nsy * 3 * d * kL, e2[0], e2[1]);
          for (let i = B2.length - 2; i >= 0; i--) { const q0 = B2[i + 1], q1 = B2[i]; c.quadraticCurveTo(q0[0], q0[1], (q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2); }
          const s1 = B2[0], s0 = F2[0]; c.quadraticCurveTo(s1[0] - nsx * 3 * d * kL, s1[1] - nsy * 3 * d * kL, s0[0], s0[1]); c.closePath(); c.fill();
        };
        const al = clamp(Math.sqrt(glow) * 1.05, 0, 1); // aparece cedo e cresce suave (raiz), sem estourar no auge
        layer(1.55, 0.42 * al, ['255,190,110', '255,110,30', '170,25,5']);
        layer(0.85, 0.6 * al, ['255,250,232', '255,205,100', '255,110,25']);
        layer(0.38, 0.75 * al, ['255,255,248', '255,240,200', '255,170,70']);
        // poucas brasas soltando da lâmina (faíscas com rastro, partículas de verdade)
        if (F.fx && glow > 0.25 && F.fx.length < 420) { const nE = Math.floor(0.016 * 40 * glow + Math.random()); for (let k = 0; k < nE; k++) { const q = pts[(Math.random() * pts.length) | 0], o = { x: v.x + uwx * q[0] + nwx * q[1], y: v.y + uwy * q[0] + nwy * q[1] }, back = 60 + Math.random() * 120; F.fx.push({ k: 'spark', x: o.x, y: o.y, vx: v.vx - uwx * back + nwx * (Math.random() - 0.5) * 30, vy: v.vy - uwy * back + nwy * (Math.random() - 0.5) * 30, life: 0, max: 0.25 + Math.random() * 0.3, s0: 0.3, s1: 0.2, a: 1 }); } }
        // linha de choque: contorno intenso exatamente na borda de ataque
        const edge = () => { c.beginPath(); pts.forEach((q, i) => { const e = S2(q[0] + 0.05, q[1]); i ? c.lineTo(e[0], e[1]) : c.moveTo(e[0], e[1]); }); };
        edge(); c.strokeStyle = `rgba(255,120,30,${0.45 * glow})`; c.lineWidth = clamp(sz * 0.05 / z, 3 * d, 12 * d); c.stroke();
        edge(); c.strokeStyle = `rgba(255,248,220,${0.95 * clamp(glow * 1.3, 0, 1)})`; c.lineWidth = clamp(sz * 0.018 / z, 1.2 * d, 4 * d); c.stroke();
        const sp0 = S2(pts[Math.floor(pts.length / 2)][0] + sz * 0.1, lc); g = c.createRadialGradient(sp0[0], sp0[1], 0, sp0[0], sp0[1], sz * 1.2 / z); g.addColorStop(0, `rgba(255,170,70,${0.3 * glow})`); g.addColorStop(1, 'rgba(255,60,10,0)'); c.fillStyle = g; c.beginPath(); c.arc(sp0[0], sp0[1], sz * 1.2 / z, 0, 7); c.fill();
        c.globalCompositeOperation = 'source-over'; c.lineCap = 'butt';
      }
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
    c.restore();
  }

  /** relevo ilustrado por corpo: oceanos e continentes, crateras, faixas de poeira, gelo (só desenho, determinístico) */
  function drawRing(c, b, x, y, r, back) { if (!b.ring) return; const R0 = r * b.ring.inner, R1 = r * b.ring.outer; c.save(); c.translate(x, y); c.rotate(-0.28); c.scale(1, 0.28); c.beginPath(); c.arc(0, 0, R1, back ? Math.PI : 0, back ? 2 * Math.PI : Math.PI); c.arc(0, 0, R0, back ? 2 * Math.PI : Math.PI, back ? Math.PI : 0, true); c.closePath(); const g = c.createLinearGradient(-R1, 0, R1, 0); g.addColorStop(0, rgba(b.ring.color, 0.15)); g.addColorStop(0.5, rgba(b.ring.color, 0.75)); g.addColorStop(1, rgba(b.ring.color, 0.15)); c.fillStyle = g; c.fill(); c.restore(); }

  // ───────────── texturas de planeta (ruído 3D numa esfera, pré-renderizadas uma vez por corpo) ─────────────
  const ihash = (x, y, z, s) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) + Math.imul(s, 2147483629)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967295; };
  const noise3 = (x, y, z, s) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    const a = (i, j, k) => ihash(xi + i, yi + j, zi + k, s), l = (p, q, t) => p + (q - p) * t;
    return l(l(l(a(0, 0, 0), a(1, 0, 0), u), l(a(0, 1, 0), a(1, 1, 0), u), v), l(l(a(0, 0, 1), a(1, 0, 1), u), l(a(0, 1, 1), a(1, 1, 1), u), v), w);
  };
  const fbm3 = (x, y, z, s, oct) => { let sum = 0, amp = 0.5, f = 1, nrm = 0; for (let o = 0; o < oct; o++) { sum += amp * noise3(x * f, y * f, z * f, s + o * 17); nrm += amp; amp *= 0.5; f *= 2.03; } return sum / nrm; };
  const hexRgb = h => { h = String(h || '#888').replace('#', ''); if (h.length === 3) h = h.split('').map(q => q + q).join(''); const n = parseInt(h, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const lerpC = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const sstp = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const TEXC = new Map();
  const TEXKIND = { terra: 'terra', rusta: 'dust', nix: 'dust', luna: 'rock', mira: 'rock', foba: 'rock', dimo: 'rock', cinza: 'volc', vulc: 'lava', jovo: 'gas', glacia: 'gas', gelo: 'ice', nevo: 'ice', eos: 'ice', titan: 'haze', sol: 'star' };
  /** textura quadrada (disco inteiro, projeção ortográfica de uma esfera) para cada corpo; null onde não há canvas ou o corpo é desconhecido */
  function planetTex(b) {
    const id = b.id; if (!TEXKIND[id]) return null;
    if (TEXC.has(id)) return TEXC.get(id); if (typeof document === 'undefined') return null;
    const j = texJob(b, 288); j.step(1e9); TEXC.set(id, j.cv); return j.cv;
  }
  /** textura do planeta em S×S, feita linha a linha: step(ms) trabalha até ms milissegundos e diz se acabou (versão grande sem travar a tela) */
  function texJob(b, S, opt) {
    const id = b.id, kind = TEXKIND[id]; if (!kind || typeof document === 'undefined') return null;
    const cv = document.createElement('canvas'); cv.width = cv.height = S; const k = cv.getContext('2d'), im = k.createImageData(S, S), D = im.data;
    const ex = S > 400 ? 2 : 0; // textura grande: mais oitavas de detalhe no relevo e nas nuvens (a de 288 px fica idêntica)
    const sd = [...String(id)].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) % 997, G = hexRgb(b.colors.ground || '#999'), G2 = hexRgb(b.colors.ground2 || '#666'), dk = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
    const cr = (px, py, pz, sc) => { // crateras: ruído celular barato (distância ao ponto de grade mais próximo, em raios)
      const X = px * sc, Y = py * sc, Z = pz * sc, xi = Math.floor(X), yi = Math.floor(Y), zi = Math.floor(Z); let best = 9;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let q = -1; q <= 1; q++) { const hx = xi + i, hy = yi + j, hz = zi + q; if (ihash(hx, hy, hz, sd + 7) > 0.55) continue; const cx = hx + ihash(hx, hy, hz, sd + 3), cy = hy + ihash(hx, hy, hz, sd + 4), cz = hz + ihash(hx, hy, hz, sd + 5), r0 = 0.12 + 0.3 * ihash(hx, hy, hz, sd + 6), dd = Math.hypot(X - cx, Y - cy, Z - cz) / r0; if (dd < best) best = dd; }
      return best; };
    const craterShade = (col, c2) => { if (c2 < 1.15) { const t = c2 < 0.82 ? 1 - c2 / 0.82 : 0; col = lerpC(col, dk(col, 0.7), t * 0.55); if (c2 > 0.82 && c2 < 1.12) col = lerpC(col, [240, 238, 230], (1 - Math.abs(c2 - 0.97) / 0.15) * 0.4); } return col; };
    let row = 0;
    const doRow = py => { for (let px = 0; px < S; px++) {
      const u = (px + 0.5) / S * 2 - 1, v = (py + 0.5) / S * 2 - 1, rr = u * u + v * v; if (rr >= 1) continue;
      const z = Math.sqrt(1 - rr), X = u * 1.6 + sd, Y = v * 1.6, Z = z * 1.6, lat = Math.abs(v); let col, o = (py * S + px) * 4;
      if (kind === 'terra') {
        const n = fbm3(X * 1.25, Y * 1.25, Z * 1.25, sd, 5 + ex), sea = 0.5;
        if (n < sea) { const dp = sstp(0, 0.2, sea - n); col = lerpC([60, 160, 185], [14, 44, 92], Math.pow(dp, 0.7)); col = lerpC(col, [30, 84, 140], 0.25 * dp); }
        else {
          const e = n - sea, m = fbm3(X * 2.4 + 9, Y * 2.4, Z * 2.4, sd + 5, 4), dry = sstp(0.5, 0.35, m) * (1 - sstp(0.55, 0.95, lat));
          col = lerpC([58, 132, 62], [30, 84, 48], sstp(0.38, 0.62, m)); col = lerpC(col, [194, 170, 104], dry * 0.9); col = lerpC(col, [168, 150, 112], sstp(0.06, 0.12, e) * 0.35);
          col = lerpC(col, [112, 104, 96], sstp(0.14, 0.26, e)); col = lerpC(col, [244, 247, 250], sstp(0.22, 0.34, e + (lat - 0.4) * 0.15));
          col = lerpC(col, [226, 214, 160], (1 - sstp(0.0, 0.025, e)) * 0.7);
        }
        const ice = sstp(0.8, 0.93, lat + (fbm3(X * 3, Y * 3, Z * 3, sd + 9, 3) - 0.5) * 0.18); col = lerpC(col, [240, 247, 252], ice);
        if (!(opt && opt.noClouds)) { const cl = fbm3(X * 1.9 + 4, Y * 3.6, Z * 1.9 - 3, sd + 21, 5 + ex); col = lerpC(col, [255, 255, 255], sstp(0.5, 0.74, cl) * 0.92); }
      } else if (kind === 'dust') {
        const n = fbm3(X * 1.4, Y * 1.4, Z * 1.4, sd, 5), d2 = fbm3(X * 7, Y * 2, Z * 7, sd + 5, 3);
        col = lerpC(G2, G, sstp(0.35, 0.65, n)); col = lerpC(col, dk(G2, 0.55), sstp(0.55, 0.3, n) * 0.55); col = lerpC(col, lerpC(G, [255, 220, 170], 0.45), sstp(0.5, 0.75, d2) * 0.35);
        col = craterShade(col, cr(X, Y, Z, 7)); col = lerpC(col, [248, 244, 240], sstp(0.84, 0.95, lat + (n - 0.5) * 0.12) * (id === 'rusta' ? 1 : 0.5));
        if (id === 'nix') col = lerpC(col, G, 0.25 * (0.5 + 0.5 * Math.sin(v * 22 + n * 9)));
      } else if (kind === 'rock') {
        const n = fbm3(X * 0.9, Y * 0.9, Z * 0.9, sd, 4), gr = fbm3(X * 16, Y * 16, Z * 16, sd + 2, 3), mare = sstp(0.5, 0.62, n);
        col = lerpC(lerpC(G, [232, 230, 222], 0.22), lerpC(G2, [58, 60, 66], 0.5), mare); col = lerpC(col, dk(col, 0.78), sstp(0.45, 0.7, gr) * 0.5);
        col = craterShade(col, cr(X, Y, Z, id === 'foba' || id === 'dimo' ? 4.5 : 7));
      } else if (kind === 'lava') {
        const n = fbm3(X * 2.2, Y * 2.2, Z * 2.2, sd, 5), rg = Math.abs(fbm3(X * 2.2, Y * 2.2, Z * 2.2, sd + 4, 3) - 0.5);
        col = lerpC(dk(G, 0.55), dk(G2, 0.3), sstp(0.4, 0.65, n)); const crack = 1 - sstp(0.0, 0.05, rg); col = lerpC(col, [255, 140, 40], crack); col = lerpC(col, [255, 230, 120], crack * crack * 0.7);
        col = lerpC(col, [255, 110, 30], sstp(0.62, 0.78, fbm3(X * 1.4 + 5, Y * 1.4, Z * 1.4, sd + 8, 3)) * 0.45);
      } else if (kind === 'volc') {
        const n = fbm3(X * 1.6, Y * 1.6, Z * 1.6, sd, 5), c2 = cr(X, Y, Z, 6);
        col = lerpC(dk(G2, 0.8), G, sstp(0.35, 0.65, n)); col = lerpC(col, [150, 60, 30], sstp(0.62, 0.78, fbm3(X * 3, Y * 3, Z * 3, sd + 2, 3)) * 0.5);
        if (c2 < 0.7) col = lerpC(col, [24, 16, 14], 0.85 * (1 - c2 / 0.7)); if (c2 < 0.3) col = lerpC(col, [255, 150, 50], (1 - c2 / 0.3) * 0.9);
      } else if (kind === 'gas') {
        const tb = fbm3(X * 0.7, Y * 5, Z * 0.7, sd, 4), t = v * (id === 'jovo' ? 7 : 4.5) + (tb - 0.5) * 2.6, s1 = 0.5 + 0.5 * Math.sin(t * 2.4), s2 = 0.5 + 0.5 * Math.sin(t * 5.1 + 1.7);
        col = lerpC(G2, G, s1); col = lerpC(col, lerpC(G, [255, 244, 225], 0.5), s2 * 0.35); col = lerpC(col, dk(G2, 0.7), sstp(0.55, 0.9, fbm3(X * 4, Y * 14, Z * 4, sd + 3, 3)) * 0.25);
        if (id === 'jovo') { const sx = (u - 0.28) / 0.24, sy = (v - 0.32) / 0.11, ds = sx * sx + sy * sy; if (ds < 1) { const sw = 0.5 + 0.5 * Math.sin(Math.atan2(sy, sx) * 3 + ds * 9); col = lerpC(col, lerpC([176, 66, 38], [226, 140, 96], sw), (1 - sstp(0.55, 1, ds)) * 0.95); } }
        col = lerpC(col, dk(col, 0.85), sstp(0.8, 1, lat) * 0.4);
      } else if (kind === 'ice') {
        const n = fbm3(X * 1.3, Y * 1.3, Z * 1.3, sd, 4), rg = Math.abs(fbm3(X * 1.7, Y * 1.7, Z * 1.7, sd + 6, 3) - 0.5), cm = sstp(0.42, 0.58, fbm3(X * 0.9 + 2, Y * 0.9, Z * 0.9, sd + 12, 3)), c2 = cr(X, Y, Z, 6);
        col = lerpC(lerpC(G, [255, 255, 255], 0.35), G2, sstp(0.4, 0.7, n) * 0.7); col = lerpC(col, dk(G2, 0.55), (1 - sstp(0.0, 0.03, rg)) * cm * 0.8);
        col = lerpC(col, [140, 110, 80], sstp(0.66, 0.8, fbm3(X * 3, Y * 3, Z * 3, sd + 9, 3)) * (id === 'gelo' ? 0.35 : 0.12)); col = craterShade(col, c2);
      } else if (kind === 'haze') {
        const n = fbm3(X * 1.1, Y * 2.2, Z * 1.1, sd, 4); col = lerpC(G2, lerpC(G, [235, 175, 90], 0.45), sstp(0.25, 0.75, n)); col = lerpC(col, [232, 176, 96], sstp(0.5, 0.8, fbm3(X * 3, Y * 6, Z * 3, sd + 4, 3)) * 0.3);
        col = lerpC(col, [60, 42, 20], sstp(0.62, 0.75, fbm3(X * 2.4 + 3, Y * 2.4, Z * 2.4, sd + 8, 3)) * sstp(0.3, 0.6, lat) * 0.7);
      } else { // estrela: granulação, manchas e brilho
        const gn = fbm3(X * 9, Y * 9, Z * 9, sd, 3), sp = sstp(0.66, 0.8, fbm3(X * 1.3, Y * 1.3, Z * 1.3, sd + 5, 3));
        col = lerpC(lerpC(G2, G, 0.55), [255, 250, 205], sstp(0.35, 0.8, gn) * 0.7); col = lerpC(col, [120, 44, 10], sp * 0.8); col = lerpC(col, [255, 255, 235], sstp(0.5, 0, rr) * 0.35);
      }
      const edge = sstp(1, S === 288 ? 0.985 : 1 - 4.32 / S, Math.sqrt(rr)); D[o] = col[0]; D[o + 1] = col[1]; D[o + 2] = col[2]; D[o + 3] = 255 * edge;
    } };
    return { cv, step(ms) { const t0 = performance.now(); while (row < S) { doRow(row++); if (performance.now() - t0 > ms) break; } if (row >= S) { k.putImageData(im, 0, 0); return true; } return false; } };
  }
  /** nuvens da Terra em mapa longitude × latitude (opacidade 0..1), mesma fórmula da textura: girar a longitude faz as nuvens andarem em volta da esfera */
  function cloudJob(b, LW, LH, oct) {
    const id = b.id, sd = [...String(id)].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) % 997, M = new Float32Array(LW * LH); let j = 0;
    const doRow = j => { const v = (j + 0.5) / LH * 2 - 1, cr = Math.sqrt(Math.max(0, 1 - v * v));
      for (let i = 0; i < LW; i++) { const lo = i / LW * Math.PI * 2, u = Math.sin(lo) * cr, z = Math.cos(lo) * cr, X = u * 1.6 + sd, Y = v * 1.6, Z = z * 1.6;
        M[j * LW + i] = sstp(0.5, 0.74, fbm3(X * 1.9 + 4, Y * 3.6, Z * 1.9 - 3, sd + 21, oct || 6)) * 0.92; } };
    return { M, LW, LH, step(ms) { const t0 = performance.now(); while (j < LH) { doRow(j++); if (performance.now() - t0 > ms) break; } return j >= LH; } };
  }
  function planetFeatures(c, b, x, y, r, d, lx, ly, rot) {
    if (r < 9 * d) return; const G = b.colors.ground || '#888', G2 = b.colors.ground2 || shade(G, -0.3), id = b.id, sd = [...String(id)].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) % 1000;
    c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
    c.save(); if (rot) { c.translate(x, y); c.rotate(rot); c.translate(-x, -y); }
    const blob = (cx, cy, rad, col, al) => { c.fillStyle = rgba(col, al); c.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 1.2 + hash(sd + cx * 9 + k) * 2, rr = rad * (0.55 + hash(sd + cy * 7 + k * 3) * 0.6); c.moveTo(x + (cx + Math.cos(a) * rr * 0.6) * r + rr * r * 0.0, y + (cy + Math.sin(a) * rr * 0.6) * r); c.arc(x + (cx + Math.cos(a) * rr * 0.6) * r, y + (cy + Math.sin(a) * rr * 0.6) * r, rr * r * 0.5, 0, 7); } c.fill(); };
    const PT = planetTex(b);
    if (PT) c.drawImage(PT, x - r, y - r, 2 * r, 2 * r);
    else if (id === 'terra') {
      const og = c.createRadialGradient(x + lx * r * 0.4, y + ly * r * 0.4, r * 0.05, x, y, r); og.addColorStop(0, '#4f93c0'); og.addColorStop(0.65, '#2b5f8e'); og.addColorStop(1, '#16304f'); c.fillStyle = og; c.fillRect(x - r, y - r, 2 * r, 2 * r);
      for (let k = 0; k < 7; k++) blob((hash(sd + k) - 0.5) * 1.5, (hash(sd + k * 5) - 0.5) * 1.3, 0.2 + hash(sd + k * 3) * 0.22, k % 2 ? G : mix(G, '#8a9a58', 0.4), 0.95);
      for (let k = 0; k < 3; k++) blob((hash(sd + k * 11) - 0.5) * 1.4, (hash(sd + k * 13) - 0.5) * 1.2, 0.08 + hash(sd + k * 17) * 0.08, mix(G, '#cdbb7a', 0.5), 0.8);
      c.fillStyle = 'rgba(244,250,255,.92)'; c.beginPath(); c.ellipse(x, y - r * 0.97, r * 0.5, r * 0.17, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x, y + r * 0.98, r * 0.42, r * 0.13, 0, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.5)'; for (let k = 0; k < 7; k++) { c.beginPath(); c.ellipse(x + (hash(sd + k * 19) - 0.5) * 1.6 * r, y + (hash(sd + k * 23) - 0.5) * 1.5 * r, r * (0.16 + hash(sd + k) * 0.2), r * 0.035, (hash(k + sd) - 0.5) * 0.6, 0, 7); c.fill(); }
    } else if (b.star) { // estrela: granulação, manchas solares e brilho
      const sg = c.createRadialGradient(x, y, r * 0.1, x, y, r); sg.addColorStop(0, '#fffbe0'); sg.addColorStop(0.6, G); sg.addColorStop(1, G2); c.fillStyle = sg; c.fillRect(x - r, y - r, 2 * r, 2 * r);
      for (let k = 0; k < 26; k++) blob((hash(sd + k) - 0.5) * 1.9, (hash(sd + k * 3) - 0.5) * 1.9, 0.07 + hash(sd + k * 5) * 0.08, '#fff2b0', 0.28);
      for (let k = 0; k < 4; k++) blob((hash(sd + k * 17) - 0.5) * 1.2, (hash(sd + k * 19) - 0.5) * 1.1, 0.05 + hash(sd + k * 23) * 0.04, '#7a2e08', 0.55);
    } else if (b.ring || id === 'glacia') { // gigantes: faixas de nuvens e tempestade
      const n = 9; for (let k = 0; k < n; k++) { c.fillStyle = rgba(k % 2 ? G2 : shade(G, 0.2), 0.55); c.fillRect(x - r, y + (k / n * 2 - 1) * r, 2 * r, r * 2 / n * (0.5 + hash(sd + k) * 0.4)); }
      if (id === 'jovo') { c.fillStyle = 'rgba(190,70,40,.8)'; c.beginPath(); c.ellipse(x + r * 0.25, y + r * 0.3, r * 0.2, r * 0.1, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,230,200,.4)'; c.lineWidth = Math.max(1, r * 0.02); c.stroke(); }
    } else if (id === 'vulc') { // mundo de lava: rachaduras incandescentes
      for (let k = 0; k < 3; k++) blob((hash(sd + k * 3) - 0.5) * 1.2, (hash(sd + k * 7) - 0.5) * 1.1, 0.25, '#20100c', 0.7);
      c.strokeStyle = '#ff8a2a'; c.lineWidth = Math.max(1.2, r * 0.03); for (let k = 0; k < 9; k++) { let px = x + (hash(sd + k * 3) - 0.5) * 1.8 * r, py = y + (hash(sd + k * 5) - 0.5) * 1.8 * r; c.beginPath(); c.moveTo(px, py); for (let j = 0; j < 4; j++) { px += (hash(sd + k * 7 + j) - 0.5) * r * 0.5; py += (hash(sd + k * 11 + j) - 0.5) * r * 0.5; c.lineTo(px, py); } c.stroke(); }
    } else if (id === 'rusta') { // deserto: dunas e calotas polares
      for (let k = 0; k < 7; k++) blob((hash(sd + k) - 0.5) * 1.6, (hash(sd + k * 5) - 0.5) * 1.4, 0.2 + hash(sd + k * 3) * 0.2, k % 2 ? G2 : shade(G, 0.15), 0.7);
      c.fillStyle = 'rgba(250,245,240,.85)'; c.beginPath(); c.ellipse(x, y - r * 0.98, r * 0.35, r * 0.12, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x, y + r * 0.98, r * 0.3, r * 0.1, 0, 0, 7); c.fill();
    } else if (id === 'cinza' || id === 'foba') { // vulcânica / rochosa escura com pontos quentes
      for (let k = 0; k < 4; k++) blob((hash(sd + k * 3) - 0.5) * 1.3, (hash(sd + k * 7) - 0.5) * 1.2, 0.2, G2, 0.6);
      if (id === 'cinza') for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(255,170,60,.9)'; c.beginPath(); c.arc(x + (hash(sd + k * 13) - 0.5) * 1.5 * r, y + (hash(sd + k * 17) - 0.5) * 1.5 * r, r * 0.05, 0, 7); c.fill(); }
      else for (let k = 0; k < 8; k++) { c.fillStyle = rgba(shade(G2, -0.25), 0.7); c.beginPath(); c.arc(x + (hash(sd + k * 13) - 0.5) * 1.7 * r, y + (hash(sd + k * 17) - 0.5) * 1.7 * r, r * (0.05 + hash(sd + k) * 0.1), 0, 7); c.fill(); }
    } else if (id === 'gelo' || id === 'nevo' || id === 'dimo') { // gelo: placas claras e fraturas
      for (let k = 0; k < 5; k++) blob((hash(sd + k) - 0.5) * 1.5, (hash(sd + k * 3) - 0.5) * 1.4, 0.18 + hash(sd + k * 5) * 0.12, '#ffffff', 0.35);
      c.strokeStyle = rgba(G2, 0.8); c.lineWidth = Math.max(1, r * 0.02); for (let k = 0; k < 7; k++) { c.beginPath(); c.moveTo(x + (hash(sd + k * 3) - 0.5) * 2 * r, y + (hash(sd + k * 5) - 0.5) * 2 * r); c.lineTo(x + (hash(sd + k * 7) - 0.5) * 2 * r, y + (hash(sd + k * 11) - 0.5) * 2 * r); c.stroke(); }
    } else if (id === 'titan') { // lua de bruma alaranjada
      for (let k = 0; k < 5; k++) blob((hash(sd + k) - 0.5) * 1.5, (hash(sd + k * 3) - 0.5) * 1.4, 0.25, '#e0a050', 0.4);
      c.fillStyle = 'rgba(30,20,10,.45)'; c.beginPath(); c.ellipse(x - r * 0.2, y + r * 0.35, r * 0.28, r * 0.12, 0.3, 0, 7); c.fill();
    } else if (id === 'nix') {
      for (let k = 0; k < 6; k++) { c.fillStyle = rgba(k % 2 ? G2 : shade(G, 0.18), 0.5); c.beginPath(); c.ellipse(x, y + (k - 2.5) * r * 0.3 + (hash(sd + k) - 0.5) * r * 0.1, r * 1.1, r * (0.07 + hash(sd + k * 3) * 0.06), (hash(sd + k * 7) - 0.5) * 0.12, 0, 7); c.fill(); }
      blob(0.25, -0.18, 0.16, shade(G2, -0.2), 0.7);
    } else if (id === 'eos') {
      c.fillStyle = 'rgba(255,255,255,.35)'; for (let k = 0; k < 5; k++) blob((hash(sd + k) - 0.5) * 1.4, (hash(sd + k * 3) - 0.5) * 1.3, 0.12 + hash(sd + k * 5) * 0.12, '#ffffff', 0.4);
      c.strokeStyle = rgba(G2, 0.7); c.lineWidth = Math.max(1, r * 0.018); for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(x + (hash(sd + k * 3) - 0.5) * 2 * r, y + (hash(sd + k * 5) - 0.5) * 2 * r); c.lineTo(x + (hash(sd + k * 7) - 0.5) * 2 * r, y + (hash(sd + k * 11) - 0.5) * 2 * r); c.stroke(); }
    } else {
      for (let k = 0; k < 3; k++) blob((hash(sd + k * 3) - 0.5) * 1.2, (hash(sd + k * 7) - 0.5) * 1.1, 0.2 + hash(sd + k) * 0.18, G2, id === 'luna' ? 0.55 : 0.45);
      const nc = id === 'mira' ? 9 : 16; for (let k = 0; k < nc; k++) { const cx = x + (hash(sd + k * 13) - 0.5) * 1.7 * r, cy = y + (hash(sd + k * 17) - 0.5) * 1.7 * r, cr = r * (0.05 + hash(sd + k * 19) * 0.11); c.fillStyle = rgba(shade(G2, -0.25), 0.7); c.beginPath(); c.arc(cx, cy, cr, 0, 7); c.fill(); c.strokeStyle = rgba(shade(G, 0.4), 0.6); c.lineWidth = Math.max(1, cr * 0.18); c.beginPath(); c.arc(cx - cr * 0.12, cy - cr * 0.12, cr * 1.02, 0, 7); c.stroke(); }
    }
    c.restore();
    // terminador: devolve a sombra do lado escuro por cima do relevo
    const sh = c.createRadialGradient(x + lx * r * 0.45, y + ly * r * 0.45, r * 0.05, x, y, r); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(0.55, 'rgba(0,0,10,.1)'); sh.addColorStop(1, 'rgba(2,3,12,.78)'); c.fillStyle = sh; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.restore();
  }
  // ───────────── mapa ─────────────

  /* ── luaginigenas: silhueta do desenho original (sem rosto), pés em (x,y), altura h em unidades locais com y para cima ── */
  const LUA_KINDS = { joaquim: ['#cfd3da', '#9aa1ad', '#8c93a0'], filhote: ['#e8d38a', '#bfa65a', '#a58f48'], mineiro: ['#9bb3a6', '#6d8a7b', '#55705f'], anciao: ['#c9bfe6', '#9b8ec8', '#7e72ad'] };
  const LUA_BODY = [[[553, 32], [955, 32], [1117, 212], [393, 212]], [[393, 212], [1117, 212], [1165, 280], [335, 280]], [[335, 280], [1170, 280], [1170, 485], [1135, 515], [375, 515], [335, 485]], [[613, 515], [890, 515], [890, 735], [855, 770], [657, 770], [613, 735]]];
  const LUA_JET = [[412, 548], [612, 605], [612, 690], [412, 755]];
  function drawLua(c, x, y, h, kind, dm, side) {
    const K = LUA_KINDS[kind] || LUA_KINDS.joaquim, sc = h / 960; c.save(); c.translate(x, y); c.scale(sc, -sc); c.translate(-752, -991);
    const g = c.createLinearGradient(335, 0, 1170, 0); g.addColorStop(0, mix('#05070a', K[1], dm)); g.addColorStop(0.35, mix('#05070a', K[0], dm)); g.addColorStop(1, mix('#05070a', K[1], dm));
    c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = '#14161f';
    const poly = (pts, fill) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fillStyle = fill; c.fill(); c.stroke(); };
    if (side !== false) { poly(LUA_JET, mix('#05070a', K[2], dm)); poly(LUA_JET.map(p => [1504 - p[0], p[1]]), mix('#05070a', K[2], dm)); }
    for (const b of LUA_BODY) poly(b, g);
    poly([[708, 770], [800, 770], [800, 797], [708, 797]], mix('#05070a', K[1], dm)); poly([[708, 797], [800, 797], [865, 955], [645, 955]], mix('#05070a', K[2], dm)); poly([[638, 955], [875, 955], [875, 991], [638, 991]], mix('#05070a', K[1], dm));
    c.restore();
  }
  /** colônia dos luaginigenas sob uma cúpula de vidro (meia-elipse D.w × D.h, ver Sim.domeOf), com eclusas nas duas bordas.
   *  Os luaginigenas mastigam pedra: as casas são cavadas num afloramento de rocha (portas e janelas escavadas, passarela de tábuas,
   *  escada). Ao lado: a barraca do Joaquim (telhado de chapa, balcão de pedra, caixotes) e uma lavra com carrinho e pilhas de pedra.
   *  Cores chapadas, sem brilhos; formas irregulares vêm de um sorteio fixo (hash), iguais em todo quadro. */
  function colonyScene(c, w, Bd, R, phi, toS, camAng, z, now, day) {
    const col = Bd.colony; if (!col) return; const ac = col.surf + (Bd.omega || 0) * w.t;
    if (Math.abs(Math.atan2(Math.sin(phi - ac), Math.cos(phi - ac))) * R > 4000) return;
    const D = (window.OFSim && OFSim.domeOf(Bd)) || { w: 36, h: 20, door: 4 }, DW = D.w, DH = D.h, t = now / 1000;
    const p = toS(R * Math.cos(ac), R * Math.sin(ac)); c.save(); c.translate(p[0], p[1]); c.rotate(camAng - (ac - Math.PI / 2)); c.scale(1 / z, -1 / z);
    const dm = 0.5 + 0.5 * Math.max(day, 0.35), dim = k => mix('#05070a', k, dm), ink = '#191a22', lw = Math.max(0.08, 1.1 * z), lamp = day < 0.4 ? '#f2c66d' : '#d9b46a';
    const P = (pts, f, st) => { c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } if (st !== false) { c.lineWidth = lw; c.strokeStyle = ink; c.lineJoin = 'round'; c.stroke(); } };
    const L = (x0, y0, x1, y1, col, wd) => line(c, x0, y0, x1, y1, col, Math.max(wd, lw * 0.8));
    const rnd = k => hash(k * 7.31 + 3.7);
    // contorno de rocha irregular: topo com ressaltos e uma base reta
    const rock = (x0, x1, h, seed, n) => { const pts = [[x0, 0]]; for (let i = 0; i <= n; i++) { const u = i / n, e = Math.pow(Math.sin(Math.PI * (0.06 + 0.88 * u)), 0.55); pts.push([x0 + (x1 - x0) * u + (rnd(seed + i) - 0.5) * (x1 - x0) / n * 0.7, h * e * (0.82 + 0.3 * rnd(seed + i + 40))]); } pts.push([x1, 0]); return pts; };
    const hole = (x, y, wd, hh, seed, fill) => { const r = wd / 2, top = y + Math.max(hh - r, 0.1), pts = [[x - r * (0.96 + 0.06 * rnd(seed)), y]]; pts.push([x - r * (0.98 + 0.05 * rnd(seed + 1)), top]); for (let i = 1; i < 8; i++) { const a = Math.PI - Math.PI * i / 8, j = 0.88 + 0.2 * rnd(seed + i + 2); pts.push([x + Math.cos(a) * r * j, top + Math.sin(a) * r * j]); } pts.push([x + r * (0.97 + 0.05 * rnd(seed + 12)), top]); pts.push([x + r * (0.95 + 0.06 * rnd(seed + 13)), y]); P(pts, fill); }; // abertura escavada: lados quase retos e arco irregular
    const crack = (pts, col) => { c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.strokeStyle = col; c.lineWidth = Math.max(0.07, lw * 0.7); c.stroke(); };
    const RK = dim('#7f7c88'), RKd = dim('#625f6b'), RKl = dim('#959aa3'), WIN = dim(lamp), DARK = dim('#24222c'), WOOD = dim('#7a6248'), METAL = dim('#8a909b');
    c.save(); c.beginPath(); c.moveTo(-DW, 0); c.ellipse(0, 0, DW, DH, 0, Math.PI, 0, true); c.closePath(); c.clip();
    c.fillStyle = 'rgba(255,236,210,.035)'; c.fillRect(-DW, 0, 2 * DW, DH);
    // chão batido (trilha mais escura) e pedrinhas
    c.fillStyle = dim('#6e6c76'); c.fillRect(-DW, -0.2, 2 * DW, 0.38); c.fillStyle = dim('#5c5a64'); c.fillRect(-30, 0.05, 50, 0.13);
    for (let k = 0; k < 26; k++) { const x = -DW + 2 + rnd(k + 300) * (2 * DW - 4), r = 0.08 + rnd(k + 330) * 0.16; c.beginPath(); c.ellipse(x, 0.2, r * 1.4, r, 0, Math.PI, 0, true); c.fillStyle = k % 3 ? RKd : RK; c.fill(); }
    // afloramento principal com as tocas escavadas
    { const A = rock(-13, 13, 12.5, 11, 9); P(A, RK);
      P([[-13, 0], [-12.6, 2.2], [-6, 1.6], [2, 2.4], [9, 1.7], [12.7, 2.1], [13, 0]], RKd, false);
      crack([[-10.5, 3.5], [-9.6, 6.2], [-10.2, 8.4]], RKd); crack([[7.6, 4.2], [8.8, 6.6], [8.1, 9.3], [9.2, 10.1]], RKd); crack([[-2.6, 9], [0.4, 8.6], [2.8, 9.4]], RKd); crack([[4.5, 1.2], [5.2, 2.9]], DARK);
      hole(-7.3, 0.18, 2.3, 3.2, 21, DARK); hole(-7.3, 0.18, 1.5, 2.6, 22, dim('#3a3442'));
      hole(4.2, 0.18, 2.6, 3.4, 31, DARK); c.fillStyle = WOOD; c.fillRect(3.15, 0.18, 2.1, 2.5); L(4.2, 0.18, 4.2, 2.68, dim('#5b4733'), 0.08);
      for (const [wx, wy, ww, hh, sd] of [[-9.4, 4.4, 1.2, 1.1, 41], [-2.2, 6.6, 1.3, 1.2, 43], [1.6, 6.5, 1, 1.1, 44], [8.5, 4.2, 1.1, 1, 45], [-4.2, 9.4, 0.9, 0.9, 46]]) { hole(wx, wy, ww, hh, sd, DARK); hole(wx, wy + 0.08, ww * 0.7, hh * 0.78, sd + 5, (sd === 44 && Math.sin(t * 0.21) > 0.6) ? DARK : WIN); }
      // passarela de tábuas com corrimão e escada
      c.fillStyle = WOOD; c.fillRect(-4.6, 5.25, 9.2, 0.32); for (let x = -4.3; x < 4.6; x += 0.9) L(x, 5.25, x, 5.57, dim('#5b4733'), 0.05);
      for (const x of [-4.4, -1.2, 2, 4.4]) L(x, 5.57, x, 6.5, dim('#5b4733'), 0.1); L(-4.4, 6.45, 4.4, 6.45, dim('#5b4733'), 0.09); L(-4.4, 5.25, -3.6, 4.4, dim('#5b4733'), 0.09);
      L(-2.9, 0.18, -2.9, 5.25, dim('#5b4733'), 0.1); L(-2.1, 0.18, -2.1, 5.25, dim('#5b4733'), 0.1); for (let y = 0.7; y < 5.2; y += 0.6) L(-2.9, y, -2.1, y, dim('#5b4733'), 0.07);
      // mastro com antena no topo (fio até a base)
      L(5.2, 11.2, 5.2, 15.4, METAL, 0.12); c.beginPath(); c.ellipse(6.1, 15.3, 0.35, 0.9, -0.5, -Math.PI / 2, Math.PI / 2); c.closePath(); c.fillStyle = dim('#c3c8d1'); c.fill(); c.lineWidth = lw; c.strokeStyle = ink; c.stroke(); L(5.2, 15.3, 6.4, 15.5, METAL, 0.06); c.beginPath(); c.arc(5.2, 15.6, 0.13, 0, 7); c.fillStyle = Math.sin(t * 1.1) > 0.85 ? '#e0574a' : dim('#6e2c27'); c.fill();
      c.beginPath(); c.moveTo(5.2, 11.5); c.quadraticCurveTo(10.5, 9, 12.4, 0.3); c.strokeStyle = DARK; c.lineWidth = Math.max(0.05, lw * 0.6); c.stroke(); }
    // casas menores, cavadas em pedras soltas; uma com puxado de chapa
    for (const [x0, x1, h, sd, door, wn] of [[16.5, 23.5, 5.6, 61, 19.4, [21.6, 3]], [25, 31.5, 4.3, 71, 29.6, [27, 2.2]]]) {
      P(rock(x0, x1, h, sd, 6), RK); P([[x0, 0], [x0 + 0.4, 1.3], [x1 - 0.5, 1.1], [x1, 0]], RKd, false); crack([[x0 + 1.5, h * 0.5], [x0 + 2.2, h * 0.68]], RKd);
      hole(door, 0.18, 1.5, 2.3, sd + 3, DARK); hole(wn[0], wn[1], 0.9, 0.9, sd + 4, DARK); hole(wn[0], wn[1] + 0.06, 0.62, 0.68, sd + 5, WIN); }
    P([[14.4, 0.18], [14.4, 2.6], [16.9, 3.1], [16.9, 0.18]], dim('#646a76')); for (let x = 14.7; x < 16.9; x += 0.45) L(x, 0.3, x, 2.65 + (x - 14.4) * 0.2, dim('#555b66'), 0.05); L(14.1, 2.55, 17.3, 3.2, METAL, 0.16);
    // barraca do Joaquim: telhado de chapa torto, balcão de pedra, caixotes, placa pintada à mão
    { const sx = -19; L(sx - 3.3, 0.2, sx - 3.3, 3.9, WOOD, 0.2); L(sx + 3.1, 0.2, sx + 3.1, 4.4, WOOD, 0.2);
      drawLua(c, sx - 0.2, 1.05, 2.7, 'joaquim', dm);
      P([[sx - 3.9, 3.75], [sx + 3.8, 4.35], [sx + 3.8, 4.6], [sx - 3.9, 4.0]], METAL); for (let k = 0; k < 9; k++) { const x = sx - 3.6 + k * 0.85; L(x, 3.8 + (k * 0.85) * 0.078, x, 4.05 + (k * 0.85) * 0.078, dim('#6d727c'), 0.05); }
      P([[sx - 3, 0.2], [sx - 3.1, 1.45], [sx - 0.8, 1.55], [sx + 1.2, 1.42], [sx + 2.8, 1.5], [sx + 2.9, 0.2]], RKd); c.fillStyle = WOOD; c.fillRect(sx - 3.2, 1.45, 6.3, 0.22);
      for (const [bx, bc] of [[sx - 2.2, '#8f7fbf'], [sx - 1.5, '#7aa6b0'], [sx + 1.9, '#b8a46a']]) P([[bx - 0.22, 1.67], [bx - 0.12, 2.05], [bx + 0.18, 2.1], [bx + 0.25, 1.67]], dim(bc));
      for (const [cx, cy, cw] of [[sx + 3.6, 0.2, 1.2], [sx + 4.9, 0.2, 1], [sx + 4.2, 1.2, 0.9]]) { P([[cx, cy], [cx, cy + cw * 0.85], [cx + cw, cy + cw * 0.85], [cx + cw, cy]], WOOD); L(cx, cy, cx + cw, cy + cw * 0.85, dim('#5b4733'), 0.06); }
      c.save(); c.translate(sx + 0.2, 5.3); c.rotate(-0.06); P([[-1.5, -0.45], [-1.5, 0.5], [1.5, 0.5], [1.5, -0.45]], dim('#c9b48e')); c.fillStyle = dim('#7a2f22'); c.font = 'bold 0.72px serif'; c.scale(1, -1); c.textAlign = 'center'; c.fillText('LOJA', 0, 0.26); c.restore();
      L(sx - 0.6, 4.15, sx - 0.4, 4.85, dim('#5b4733'), 0.05); L(sx + 1, 4.3, sx + 0.9, 4.85, dim('#5b4733'), 0.05);
      L(sx + 2.6, 4.3, sx + 2.6, 3.6, DARK, 0.04); c.beginPath(); c.arc(sx + 2.6, 3.45, 0.2, 0, 7); c.fillStyle = WIN; c.fill(); c.lineWidth = lw; c.strokeStyle = ink; c.stroke(); }
    // lavra: pilhas de pedra, carrinho no trilho e cristais tirados da rocha
    { for (const [px, pw, ph, sd] of [[-33.5, 3.2, 1.6, 81], [-28.8, 2.4, 1.1, 85]]) { P(rock(px - pw / 2, px + pw / 2, ph, sd, 5), RKd); for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(px - pw / 3 + rnd(sd + k) * pw * 0.66, ph * 0.35 + rnd(sd + k + 9) * ph * 0.45, 0.22 + rnd(sd + k + 20) * 0.15, 0, 7); c.fillStyle = RK; c.fill(); c.lineWidth = lw * 0.7; c.strokeStyle = ink; c.stroke(); } }
      L(-32, 0.25, -23.4, 0.25, METAL, 0.09); for (let x = -31.6; x < -23.4; x += 0.8) L(x, 0.12, x, 0.28, WOOD, 0.12);
      const cx = -26.2; P([[cx - 1, 0.55], [cx - 1.2, 1.6], [cx + 1.2, 1.6], [cx + 1, 0.55]], dim('#6d727c')); for (const wx of [cx - 0.6, cx + 0.6]) { c.beginPath(); c.arc(wx, 0.42, 0.22, 0, 7); c.fillStyle = DARK; c.fill(); }
      for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(cx - 0.7 + k * 0.45, 1.68 + (k % 2) * 0.15, 0.24, 0, 7); c.fillStyle = RK; c.fill(); c.lineWidth = lw * 0.7; c.strokeStyle = ink; c.stroke(); }
      for (const [x, hh, cl] of [[-31, 1.3, '#8f7fbf'], [-30.6, 0.8, '#8f7fbf'], [10.9, 0.9, '#7aa6b0'], [33, 1.1, '#8f7fbf']]) P([[x - 0.28, 0.2], [x - 0.08, hh], [x + 0.26, hh * 0.8], [x + 0.32, 0.2]], dim(cl)); }
    // luaginigenas pela colônia (andam devagar e param)
    const walkers = [['filhote', -10.5, 2.2, 0.9, 0.9], ['mineiro', -25, 1.8, 1.7, 0.5], ['anciao', 10.4, 1.2, 2.2, 0.35], ['filhote', 24, 1.6, 1.1, 1.1], ['mineiro', 33, 0.9, 1.7, 0.6], ['filhote', 0.6, 0, 0.9, 0]];
    for (const [k, bx, amp, hh, sp] of walkers) { const ph = hash(bx) * 6, s0 = Math.sin(t * sp * 0.35 + ph), xx = clamp(bx + Math.sign(s0) * Math.pow(Math.abs(s0), 0.6) * amp, -DW + 3, DW - 3), by = k === 'filhote' && bx === 0.6 ? 5.57 : 0.18; drawLua(c, xx, by + (sp ? Math.abs(Math.sin(t * sp * 5 + ph)) * 0.06 : 0), hh * 1.4, k, dm); }
    c.restore();
    // ---- cúpula: placas de vidro facetadas, montantes finos, poeira na parte de baixo e um aterro de regolito na base ----
    const N = 18, V = []; for (let i = 0; i <= N; i++) { const a = Math.PI * i / N; V.push([DW * Math.cos(a), DH * Math.sin(a)]); }
    P(V, 'rgba(200,215,230,.045)', false);
    c.save(); c.beginPath(); V.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.clip();
    const dg = c.createLinearGradient(0, 0, 0, 4); dg.addColorStop(0, 'rgba(120,112,104,.22)'); dg.addColorStop(1, 'rgba(120,112,104,0)'); c.fillStyle = dg; c.fillRect(-DW, 0, 2 * DW, 4);
    c.strokeStyle = 'rgba(190,205,220,.07)'; c.lineWidth = lw * 0.8; c.beginPath();
    for (const hy of [DH * 0.42, DH * 0.78]) { const hx = DW * Math.sqrt(1 - (hy / DH) * (hy / DH)); c.moveTo(-hx, hy); c.lineTo(hx, hy); }
    for (let i = 1; i < N; i++) { const q = V[i]; c.moveTo(q[0], q[1]); c.lineTo(q[0] * 0.985, 0); }
    c.stroke(); c.restore();
    c.beginPath(); V.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.strokeStyle = 'rgba(178,190,204,.85)'; c.lineWidth = Math.max(0.14, 1.4 * z); c.lineJoin = 'miter'; c.stroke();
    for (let i = 1; i < N; i++) { const q = V[i]; c.beginPath(); c.arc(q[0], q[1], Math.max(0.1, 1.2 * z), 0, 7); c.fillStyle = 'rgba(150,160,172,.9)'; c.fill(); }
    for (const sd of [-1, 1]) { const pts = [[sd * (DW - 1.2), 0]]; for (let k = 0; k <= 6; k++) pts.push([sd * (DW - 1.2 + k * 0.75), 0.9 + 0.35 * rnd(sd * 50 + k) - k * 0.12]); pts.push([sd * (DW + 3.8), 0]); P(pts.slice(0, 2).concat(pts.slice(2)), dim('#5a5863'), false); }
    // eclusas: módulo de metal com porta, alça e luz de estado (fixa)
    for (const sd of [-1, 1]) { const xa = Math.min(sd * (DW - 0.6), sd * (DW + 3.2)), xb = Math.max(sd * (DW - 0.6), sd * (DW + 3.2));
      P([[xa, 0], [xa, 3.3], [xb, 3.3], [xb, 0]], dim('#9aa0ab')); P([[xa - 0.15, 3.3], [xa - 0.15, 3.6], [xb + 0.15, 3.6], [xb + 0.15, 3.3]], dim('#6d727c'));
      const dx = sd > 0 ? xb - 1.9 : xa + 0.3; P([[dx, 0.1], [dx, 2.6], [dx + 1.6, 2.6], [dx + 1.6, 0.1]], dim('#7b818c')); L(dx + (sd > 0 ? 0.25 : 1.35), 1.1, dx + (sd > 0 ? 0.25 : 1.35), 1.6, DARK, 0.1);
      for (const rx of [xa + 0.25, xb - 0.25]) for (const ry of [0.35, 2.95]) { c.beginPath(); c.arc(rx, ry, 0.07, 0, 7); c.fillStyle = DARK; c.fill(); }
      c.beginPath(); c.arc(dx + 0.8, 2.95, 0.15, 0, 7); c.fillStyle = '#5fbf7a'; c.fill(); c.lineWidth = lw * 0.7; c.strokeStyle = ink; c.stroke(); }
    c.restore();
  }
  /** paraquedas: cúpula de gomos com barra recortada, linhas que ficam tensas e copa que acompanha o vento relativo (puxa a nave para cima), infla ao abrir e balança */
  function drawCanopy(c, p, v, now, z) {
    const r = clamp(Math.sqrt((p.def.chuteArea || 60) / Math.PI) * 0.9, 3, 14), ax = p.lx, ay = p.ly + p.h / 2;
    if (p._t0 == null) { p._t0 = now; p._ca = null; p._ct = now; }
    const k = clamp((now - p._t0) / 1700, 0, 1), ez = 1 - Math.pow(1 - k, 3), dt = clamp((now - p._ct) / 1000, 0, 0.1); p._ct = now;
    // direção do vento relativo no referencial da nave (copa fica "a barlavento": puxa para cima)
    const Bw = v.w && v.w.bodies[v.body], om = (Bw && Bw.omega) || 0, rvx = v.airVx != null ? v.airVx : v.vx + om * v.y, rvy = v.airVy != null ? v.airVy : v.vy - om * v.x, sp = Math.hypot(rvx, rvy); let dx, dy; /* ar relativo com vento, igual à física (sem o vento a copa ficava torta com a nave em pé) */ if (sp > 3) { dx = -rvx / sp; dy = -rvy / sp; } else { const rr = Math.hypot(v.x, v.y) || 1; dx = v.x / rr; dy = v.y / rr; }
    const lx = dx * Math.cos(v.ang) + dy * Math.sin(v.ang), ly = -dx * Math.sin(v.ang) + dy * Math.cos(v.ang);
    let tg = Math.atan2(-lx, ly); if (p._ca == null) p._ca = Math.atan2(0, 1);
    let da = tg - p._ca; da = Math.atan2(Math.sin(da), Math.cos(da)); p._ca += da * (1 - Math.exp(-dt * 2.4)); // inércia: a copa demora a acompanhar
    const sw = Math.sin(now / 820 + p.lx) * 0.05 * Math.min(1, 0.3 + sp / 60) * ez, ang = p._ca + sw;
    const L = r * (0.6 + 2.5 * ez), cx = ax - Math.sin(ang) * L, cy = ay + Math.cos(ang) * L, H = r * (0.45 + 0.35 * ez), W = r * (0.35 + 0.65 * ez), n = 8;
    // linhas
    c.lineWidth = Math.max(0.045, 1.4 * (z || 0)); c.strokeStyle = 'rgba(235,235,235,.8)';
    // cápsula com paraquedas: as linhas saem da própria ponta listrada (um domo), não da borda reta da peça
    const tipY = dx => p.ly - p.h / 2 + p.h * (0.95 - 0.09 * Math.pow(dx / (0.2 * p.w), 2));
    const tips = []; for (let i = 0; i <= n; i++) { const u = -1 + 2 * i / n; tips.push([u * W, 0]); }
    const toW = (x, y) => [cx + x * Math.cos(ang) - y * Math.sin(ang), cy + x * Math.sin(ang) + y * Math.cos(ang)];
    for (let i = 0; i <= n; i += 2) { const t = toW(tips[i][0], 0), bx = ax + (i / n - 0.5) * (p.def.chuteTip ? p.w * 0.34 : Math.min(p.w, 1.2)), by = p.def.chuteTip ? tipY(bx - ax) : ay, mx = (t[0] + bx) / 2 + Math.cos(ang) * 0.12 * (i - n / 2) * 0.1, my = (t[1] + by) / 2; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(mx, my, t[0], t[1]); c.stroke(); }
    c.save(); c.translate(cx, cy); c.rotate(ang);
    const breath = 1 + 0.025 * Math.sin(now / 430);
    c.scale(breath, 1 / breath);
    const dep = r * 0.16 * ez;
    for (let i = 0; i < n; i++) {
      const x0 = tips[i][0], x1 = tips[i + 1][0];
      c.beginPath(); c.moveTo(0, H); c.quadraticCurveTo(x0 * 1.02, H * 0.84, x0, 0); c.quadraticCurveTo((x0 + x1) / 2, dep * 2, x1, 0); c.quadraticCurveTo(x1 * 1.02, H * 0.84, 0, H); c.closePath();
      c.fillStyle = i % 2 ? '#f6ead6' : '#e8742c'; c.fill(); c.strokeStyle = 'rgba(40,20,10,.55)'; c.lineWidth = 0.04; c.stroke();
    }
    const gr = c.createLinearGradient(-W, 0, W, 0); gr.addColorStop(0, 'rgba(0,0,0,.34)'); gr.addColorStop(0.35, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(0,0,0,.4)');
    c.fillStyle = gr; c.beginPath(); c.moveTo(-W, 0); c.quadraticCurveTo(-W * 1.02, H * 0.84, 0, H); c.quadraticCurveTo(W * 1.02, H * 0.84, W, 0); c.quadraticCurveTo(0, dep * 2, -W, 0); c.fill();
    c.fillStyle = '#3a2a1c'; c.beginPath(); c.arc(0, H * 0.99, r * 0.05, 0, 7); c.fill();
    c.restore();
  }
  function map(c, W, H, d, X) {
    const { F, w, v, cfg, Sim, now } = X, th = cfg.settings.theme, focus = w.bodies[F.focus && w.bodies[F.focus] ? F.focus : v.body];
    const wide = W >= 640 * d, top = (F.mTop || 80) * d + (wide ? 0 : 118 * d), bot = (F.mBot || 56) * d, left = wide ? 184 * d : 0;
    const mcx = (left + W) / 2, mcy = (top + H - bot) / 2, half = Math.max(40 * d, Math.min((W - left) / 2, (H - top - bot) / 2) * 0.88);
    if (!F.mz) {
      let ext = focus.radius * 3.2;
      if (v.body === focus.id) { const e0 = elReal(Sim, w, v); ext = Math.max(focus.radius * 1.5, e0.bound ? e0.ap * 1.12 : e0.r * 2, e0.r * 1.3); if (focus.parent && focus.soi && isFinite(focus.soi) && (!e0.bound || e0.ap > focus.soi)) ext = Math.max(ext, Math.min(focus.soi * 1.12, ext * 40)); }
      else for (const Cb of w.list) if (Cb.parent === focus.id && Cb.orbit) ext = Math.max(ext, Cb.orbit.a * 1.08);
      F.mz = ext / half * d; F.pan = [0, 0]; F.mzFit = F.mz;
    }
    { let far = focus.radius * 4; for (const Cb of w.list) if (Cb.parent === focus.id && Cb.orbit) far = Math.max(far, Cb.orbit.a * 1.2); const fit = F.mzFit || F.mz; F.mzMin = Math.min(fit, focus.radius * 0.02 / half * d) ; F.mzMin = Math.max(F.mzMin, 0.05); F.mzMax = Math.max(fit * 3, far / half * d); F.mz = clamp(F.mz, F.mzMin, F.mzMax); }
    const z = F.mz / d; F.pan = F.pan || [0, 0]; const fol = F.follow && v.body === focus.id && !F.focus, ox = mcx + F.pan[0] - (fol ? v.x / z : 0), oy = mcy + F.pan[1] + (fol ? v.y / z : 0), P = (x, y) => [ox + x / z, oy - y / z], sa = cfg.settings.sunAngle || 0;
    let g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.hypot(W, H) / 1.6); g.addColorStop(0, '#0d1430'); g.addColorStop(1, '#02030a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'lighter'; for (const [nx, ny, nr, nc] of [[0.18, 0.22, 0.7, 'rgba(110,60,170,.1)'], [0.85, 0.78, 0.65, 'rgba(30,130,150,.09)'], [0.7, 0.12, 0.45, 'rgba(200,90,60,.06)']]) { const ng = c.createRadialGradient(W * nx, H * ny, 0, W * nx, H * ny, Math.max(W, H) * nr); ng.addColorStop(0, nc); ng.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = ng; c.fillRect(0, 0, W, H); } c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < F.stars.length; i++) { const s = F.stars[i]; c.globalAlpha = s[2] * 0.8; c.fillStyle = '#fff'; c.fillRect(Math.abs(s[0]) * W, Math.abs(s[1]) * H, 1.6 * d, 1.6 * d); } c.globalAlpha = 1;
    const pill = (x, y, txt, col) => { c.font = `600 ${11 * d}px system-ui`; const tw = c.measureText(txt).width + 12 * d, cl = document.body.classList, res = cl.contains('nohud') ? 0 : 44 * d, lf = cl.contains('lefty'); x = Math.max(4 * d + (lf ? res : 0), Math.min(x, W - tw - 4 * d - (lf ? 0 : res))); /* não cobre a barra de GÁS */ c.fillStyle = 'rgba(8,12,28,.72)'; c.strokeStyle = rgba(col, 0.6); c.lineWidth = d; c.beginPath(); c.roundRect ? c.roundRect(x, y - 9 * d, tw, 18 * d, 9 * d) : c.rect(x, y - 9 * d, tw, 18 * d); c.fill(); c.stroke(); c.fillStyle = col; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(txt, x + 6 * d, y); };
    const ball = (b, x, y) => {
      const p = P(x, y), r = Math.max(b.radius / z, 3 * d), sab = Sim.sunAngleAt(w, b.id, w.t), lx = Math.cos(sab), ly = -Math.sin(sab);
      if (b.star) { const gg = c.createRadialGradient(p[0], p[1], r * 0.8, p[0], p[1], r * 3); gg.addColorStop(0, 'rgba(255,200,90,.55)'); gg.addColorStop(1, 'rgba(255,160,40,0)'); c.fillStyle = gg; c.beginPath(); c.arc(p[0], p[1], r * 3, 0, 7); c.fill(); }
      drawRing(c, b, p[0], p[1], r, true);
      if (b.atmo.height) { const rr = (b.radius + b.atmo.height) / z, hg = c.createRadialGradient(p[0], p[1], r * 0.9, p[0], p[1], Math.max(rr, r + 3 * d)); hg.addColorStop(0, rgba(b.colors.atmo || '#7ec8ff', 0.5)); hg.addColorStop(1, rgba(b.colors.atmo || '#7ec8ff', 0)); c.fillStyle = hg; c.beginPath(); c.arc(p[0], p[1], Math.max(rr, r + 3 * d), 0, 7); c.fill(); }
      const bg = c.createRadialGradient(p[0] + lx * r * 0.45, p[1] + ly * r * 0.45, r * 0.05, p[0], p[1], r); bg.addColorStop(0, shade(b.colors.ground || '#888', 0.35)); bg.addColorStop(0.6, b.colors.ground || '#888'); bg.addColorStop(1, shade(b.colors.ground || '#888', -0.7)); c.fillStyle = bg; c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fill(); planetFeatures(c, b, p[0], p[1], r, d, lx, ly, -(b.omega || 0) * w.t); drawRing(c, b, p[0], p[1], r, false);
    };
    ball(focus, 0, 0);
    for (const mk of F.marks || []) if (mk.body === focus.id) { // ponto de pouso de uma ordem de serviço
      const p = P(focus.radius * Math.cos(mk.th), focus.radius * Math.sin(mk.th)), s = 7 * d, col = '#f0a830';
      c.save(); c.translate(p[0], p[1]); c.strokeStyle = '#0e1322'; c.lineWidth = 3 * d; c.fillStyle = col; c.beginPath(); c.moveTo(0, -s); c.lineTo(s, 0); c.lineTo(0, s); c.lineTo(-s, 0); c.closePath(); c.stroke(); c.fill();
      c.fillStyle = '#0e1322'; c.fillRect(-1.2 * d, -s * 0.45, 2.4 * d, s * 0.9); c.restore();
      pill(p[0] + 10 * d, p[1] - 8 * d, '◎ ' + (mk.label || 'OS'), col); }
    for (const Cb of w.list) if (Cb.parent === focus.id) {
      const s = Sim.bodyRel(w, Cb, w.t), p = P(s.x, s.y); c.strokeStyle = 'rgba(150,170,220,.28)'; c.lineWidth = d; c.beginPath(); c.arc(P(0, 0)[0], P(0, 0)[1], Cb.orbit.a / z, 0, 7); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.22)'; c.setLineDash([3 * d, 5 * d]); c.beginPath(); c.arc(p[0], p[1], Cb.soi / z, 0, 7); c.stroke(); c.setLineDash([]); ball(Cb, s.x, s.y); { const isT = F.tgtBody === Cb.id, pe = F.node && F.nodePred && F.nodePred.enc && F.nodePred.enc.id === Cb.id; if (isT) { c.strokeStyle = pe ? '#7be08a' : '#ffd36a'; c.lineWidth = 2 * d; c.setLineDash([4 * d, 3 * d]); c.beginPath(); c.arc(p[0], p[1], Math.max(Cb.radius / z, 3 * d) + 7 * d, 0, 7); c.stroke(); c.setLineDash([]); } pill(p[0] + 10 * d, p[1] - 12 * d, (isT ? '🎯 ' : '') + Cb.name + (pe ? ' ✔' : ''), pe ? '#7be08a' : isT ? '#ffd36a' : '#cfd8f0'); }
    }
    if (focus.parent) { const s = Sim.bodyRel(w, focus, w.t), p = P(-s.x, -s.y); pill(Math.min(Math.max(p[0], 8 * d), W - 90 * d), Math.min(Math.max(p[1], 20 * d), H - 20 * d), '↖ ' + w.bodies[focus.parent].name, '#7da0ff'); }
    /** cônica sempre redonda: passo em pixels (≈3 px) em vez de número fixo de pontos; fora da tela o passo cresce */
    const conicPath = (p0, e, s, argPe, nmax) => {
      c.beginPath(); let nu = -nmax, st = false, it = 0; const m = 80 * d, put = (n2, r) => { const ang = argPe + s * n2, pp = P(r * Math.cos(ang), r * Math.sin(ang)); st ? c.lineTo(pp[0], pp[1]) : c.moveTo(pp[0], pp[1]); st = true; return pp; };
      while (nu < nmax && it++ < 12000) {
        const den = 1 + e * Math.cos(nu), r = p0 / den; if (!(r > 0) || !isFinite(r)) { nu += 0.02; continue; }
        const pp = put(nu, r), dr = p0 * e * Math.sin(nu) / (den * den), ds = Math.sqrt(r * r + dr * dr) / z, off = Math.max(0, -m - pp[0], pp[0] - (W + m), -m - pp[1], pp[1] - (H + m));
        let dn = Math.min(0.1, Math.max(1e-10, Math.max(3 * d, Math.min(off * 0.25, 3000 * d)) / ds));
        if (off < 400 * d) for (let k = 0; k < 14; k++) { // perto da tela: a corda não pode se afastar da curva (órbitas muito excêntricas têm pontas fechadas; passos grandes entortavam a linha quadro a quadro)
          const n1 = nu + dn, d1 = 1 + e * Math.cos(n1), r1 = p0 / d1, nm = nu + dn / 2, rm = p0 / (1 + e * Math.cos(nm)); if (!(r1 > 0) || !(rm > 0)) break;
          const q1 = P(r1 * Math.cos(argPe + s * n1), r1 * Math.sin(argPe + s * n1)), qm = P(rm * Math.cos(argPe + s * nm), rm * Math.sin(argPe + s * nm));
          if (Math.hypot(qm[0] - (pp[0] + q1[0]) / 2, qm[1] - (pp[1] + q1[1]) / 2) < 0.6 * d) break; dn /= 2; }
        nu += dn;
      }
      const den = 1 + e * Math.cos(nmax), r = p0 / den; if (r > 0 && isFinite(r)) put(nmax, r);
    };
    const blind = !Sim.hasSignal(w, v);
    if (v.body === focus.id && !blind) {
      const el = elReal(Sim, w, v), s = el.ccw ? 1 : -1, p0 = el.a * (1 - el.e * el.e), nmax = el.bound ? Math.PI : Math.acos(clamp(-1 / el.e, -1, 1)) * 0.98;
      const path = () => conicPath(p0, el.e, s, el.argPe, nmax);
      path(); c.strokeStyle = rgba(th.trail, 0.25); c.lineWidth = 7 * d; c.stroke(); path(); c.strokeStyle = th.trail; c.lineWidth = 2.2 * d; c.stroke();
      const mark = (nu, label, alt) => { const r = p0 / (1 + el.e * Math.cos(nu)), ang = el.argPe + s * nu, pp = P(r * Math.cos(ang), r * Math.sin(ang)); c.fillStyle = th.accent; c.save(); c.translate(pp[0], pp[1]); c.rotate(Math.PI / 4); c.fillRect(-4 * d, -4 * d, 8 * d, 8 * d); c.restore(); pill(pp[0] + 10 * d, pp[1] - 14 * d, label + ' ' + X.fmtD(alt), th.accent); };
      if (el.e > 1e-4) { mark(0, 'Pe', el.peAlt); if (el.bound) mark(Math.PI, 'Ap', el.apAlt); }
      if (el.e > 1e-4 && focus.parent && focus.soi && isFinite(focus.soi) && (!el.bound || el.ap > focus.soi)) { // marcador de saída da esfera de influência
        const cs = (p0 / focus.soi - 1) / el.e;
        if (cs >= -1 && cs <= 1) { const nuS = Math.acos(cs), rs = focus.soi, angS = el.argPe + s * nuS, pe2 = P(rs * Math.cos(angS), rs * Math.sin(angS));
          c.strokeStyle = '#ffb347'; c.lineWidth = 2 * d; c.beginPath(); c.arc(pe2[0], pe2[1], 7 * d, 0, 7); c.moveTo(pe2[0] - 11 * d, pe2[1]); c.lineTo(pe2[0] - 4 * d, pe2[1]); c.moveTo(pe2[0] + 4 * d, pe2[1]); c.lineTo(pe2[0] + 11 * d, pe2[1]); c.stroke();
          pill(pe2[0] + 12 * d, pe2[1] - 14 * d, 'Saída da esfera', '#ffb347'); }
      }
      // nó de manobra: marcador + órbita resultante
      if (F.node) {
        const nd = F.node, elN = nd.el0 || el, e2 = Sim.applyNode(focus, elN, nd), q = Sim.stateAtNu(elN, nd.nu), pn = P(q.x, q.y);
        if (nd.pro || nd.rad) {
          const pp0 = e2.a * (1 - e2.e * e2.e), s2 = e2.ccw ? 1 : -1, nm2 = e2.bound ? Math.PI : Math.acos(clamp(-1 / e2.e, -1, 1)) * 0.98;
          conicPath(pp0, e2.e, s2, e2.argPe, nm2);
          c.setLineDash([6 * d, 5 * d]); c.strokeStyle = '#6fe0ff'; c.lineWidth = 2 * d; c.stroke(); c.setLineDash([]);
        }
        { // setas de direção no nó (mesmas cores dos botões do painel): acelerar, frear, para fora, para dentro
          const sp0 = Math.hypot(q.vx, q.vy) || 1, tx = q.vx / sp0, ty = -q.vy / sp0, rx = q.x / q.r, ry = -q.y / q.r, L = 30 * d;
          for (const [ux, uy, col, lab] of [[tx, ty, '#7be08a', 'Acelerar'], [-tx, -ty, '#ffb347', 'Frear'], [rx, ry, '#b9a8ff', 'Fora'], [-rx, -ry, '#b9a8ff', 'Dentro']]) {
            const ex = pn[0] + ux * L, ey = pn[1] + uy * L, an = Math.atan2(uy, ux); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 2.2 * d; c.beginPath(); c.moveTo(pn[0] + ux * 9 * d, pn[1] + uy * 9 * d); c.lineTo(ex, ey); c.stroke();
            c.beginPath(); c.moveTo(ex + Math.cos(an) * 5 * d, ey + Math.sin(an) * 5 * d); c.lineTo(ex + Math.cos(an + 2.5) * 6 * d, ey + Math.sin(an + 2.5) * 6 * d); c.lineTo(ex + Math.cos(an - 2.5) * 6 * d, ey + Math.sin(an - 2.5) * 6 * d); c.closePath(); c.fill();
            c.font = '600 ' + 10 * d + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3 * d; c.strokeStyle = 'rgba(5,8,16,.85)'; c.strokeText(lab, ex + ux * 20 * d, ey + uy * 11 * d); c.fillStyle = col; c.fillText(lab, ex + ux * 20 * d, ey + uy * 11 * d);
          }
        }
        if (F.nodePred && F.nodePred.enc && (nd.pro || nd.rad)) { const en = F.nodePred.enc, pe = P(en.sx, en.sy); c.strokeStyle = '#7be08a'; c.lineWidth = 2 * d; c.beginPath(); c.arc(pe[0], pe[1], 6 * d, 0, 7); c.stroke(); c.beginPath(); c.moveTo(pe[0] - 9 * d, pe[1]); c.lineTo(pe[0] + 9 * d, pe[1]); c.moveTo(pe[0], pe[1] - 9 * d); c.lineTo(pe[0], pe[1] + 9 * d); c.stroke(); }
        c.fillStyle = '#6fe0ff'; c.strokeStyle = '#06101f'; c.lineWidth = 1.5 * d; c.beginPath(); c.arc(pn[0], pn[1], 7 * d, 0, 7); c.fill(); c.stroke();
        c.fillStyle = '#06101f'; c.beginPath(); c.moveTo(pn[0], pn[1] - 4 * d); c.lineTo(pn[0] + 3 * d, pn[1] + 3 * d); c.lineTo(pn[0] - 3 * d, pn[1] + 3 * d); c.closePath(); c.fill();
        pill(pn[0] + 12 * d, pn[1] + 16 * d, 'Nó ' + Math.hypot(nd.pro, nd.rad).toFixed(0) + ' m/s', '#6fe0ff');
      }
    }
    { const p = P(0, 0), r = Math.max(focus.radius / z, 3 * d); pill(clamp(p[0] - 20 * d, 6 * d, W - 70 * d), clamp(p[1] + r + 14 * d, 16 * d, Math.max(40 * d, H - bot - 34 * d)), focus.name, '#e6ecf8'); }
    if (w.S.commsMode !== false) { // rede de comunicações: elos ativos (laranja) e estação de controle
      const net = Sim.commsNet(w), fp = net.bpos[focus.id], Q = n => P(n.x - fp.x, n.y - fp.y);
      c.save(); c.lineWidth = 1.6 * d;
      for (const e of net.edges) { const A = Q(e.a), B = Q(e.b); c.strokeStyle = e.live ? 'rgba(111,224,255,.75)' : 'rgba(255,255,255,.10)'; c.setLineDash(e.live ? [2 * d, 5 * d] : [1 * d, 7 * d]); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.stroke(); }
      c.restore();
      if (focus.id === w.rootId) { const gp = Q(net.gs); c.fillStyle = '#6fe0ff'; c.strokeStyle = '#06101f'; c.lineWidth = d; c.beginPath(); c.moveTo(gp[0], gp[1] - 7 * d); c.lineTo(gp[0] + 5 * d, gp[1] + 3 * d); c.lineTo(gp[0] - 5 * d, gp[1] + 3 * d); c.closePath(); c.fill(); c.stroke(); pill(gp[0] + 10 * d, gp[1] - 12 * d, 'Controle', '#6fe0ff'); }
      for (const n of net.nodes) if (n.v && n.v.body === focus.id && n.v !== v) { const p = P(n.v.x, n.v.y); pill(p[0] + 8 * d, p[1] - 12 * d, (n.hops >= 0 ? '' : '⊘ ') + n.v.name, n.hops >= 0 ? '#6fe0ff' : '#8a8f9c'); } // sem sinal: símbolo além da cor cinza (daltonismo)
    }
    for (const q of w.vessels) if (!q.dead && q.body === focus.id) {
      const p = P(q.x, q.y), a = (q.ang || 0) + Math.PI / 2 /* a ponta da seta é a ponta do foguete (orientação da nave), não a velocidade */, me = q === v;
      if (me) { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.5 * d; c.beginPath(); c.arc(p[0], p[1], 12 * d, 0, 7); c.stroke(); }
      c.save(); c.translate(p[0], p[1]); c.rotate(-a); const sz = (me ? 7 : 4.5) * d; c.fillStyle = me ? '#fff' : '#9ab'; c.strokeStyle = '#06101f'; c.lineWidth = d; c.beginPath(); c.moveTo(sz, 0); c.lineTo(-sz * 0.8, sz * 0.7); c.lineTo(-sz * 0.4, 0); c.lineTo(-sz * 0.8, -sz * 0.7); c.closePath(); c.fill(); c.stroke(); c.restore();
      if (me) pill(p[0] + 16 * d, p[1] + 14 * d, 'Você', '#ffffff');
    }
    // cartão da órbita
    { const L = [], el = v.body === focus.id && !blind ? elReal(Sim, w, v) : null, T = X.fmtT || (s => s.toFixed(0) + 's');
      L.push(['SUA NAVE', v.body === focus.id ? focus.name : '(em ' + w.bodies[v.body].name + ')']);
      if (blind) { L.push(['SINAL', 'SEM SINAL']); L.push(['Dados', 'indisponíveis']); } else if (w.S.commsMode !== false) { const ch = Sim.commsChain(w, v); if (ch) L.push(['Sinal', ch.length > 2 ? ch.length - 2 + ' relé' + (ch.length > 3 ? 's' : '') : 'direto']); }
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
          if (el.pe > focus.radius + (focus.atmo.height || 0)) for (const moon of w.list.filter(C => C.parent === focus.id && C.orbit)) { const rm = moon.orbit.a, at = (el.pe + rm) / 2; L.push(['Δv → ' + moon.name + ' (no Pe)', (va(el.pe, at) - va(el.pe, el.a)).toFixed(0) + ' m/s']); const tw = Sim.transferWindow(w, v, moon); if (tw != null) L.push(['Janela → ' + moon.name, '~' + T(tw)]); }
        }
      } else L.push(['Dica', 'toque em “Nave”']);
      if (!blind && X.F) { /* habilidades da tripulação: o essencial logo depois de Vel. (telas baixas cortam o fim da lista); o resto no fim */
        const top = [], wn = X.F.wins, dr = X.F.dvRows, ts = t => t >= 86400 ? Math.floor(t / 86400) + 'd ' + Math.floor(t % 86400 / 3600) + 'h' : t >= 3600 ? Math.floor(t / 3600) + 'h ' + Math.floor(t % 3600 / 60) + 'm' : Math.ceil(t / 60) + 'm'; /* curto: cabe no cartão */
        if (wn && wn.length) top.push(['Janela → ' + wn[0].name, '~' + ts(wn[0].t)]); // Astrônomo a bordo
        if (dr && dr.length) top.push([dr.length > 1 ? 'Δv estágios' : 'Δv estágio', (dr.length > 3 ? 'Σ ' + dr.reduce((a, r) => a + r.dv, 0).toFixed(0) : dr.map(r => r.dv.toFixed(0)).join('+')) + (dr.length === 3 ? '' : ' m/s')]); // Mestre da órbita a bordo
        const iv = L.findIndex(r => r[0] === 'Vel.'); L.splice(iv < 0 ? L.length : iv + 1, 0, ...top);
        if (wn) for (const x of wn.slice(1)) L.push(['Janela → ' + x.name, '~' + ts(x.t)]); }
      if (!document.body.classList.contains('nohud')) { const maxRows = Math.max(6, Math.floor((H - 108 * d - 22 * d - (H > W && W < 700 * d ? 54 * d : 0)) / (16 * d))); const cap = (H > W && W < 700 * d) ? Math.min(maxRows, 6) : maxRows; if (L.length > cap) L.length = cap; } // não invade a barra de foco do mapa em telas baixas
      const lh = 16 * d, pw = 168 * d, ph = (L.length * lh + 14 * d), x0 = 8 * d, y0 = (H > W && W < 700 * d ? 62 : 8) * d;
      c.fillStyle = 'rgba(10,18,32,.8)'; c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = d; c.beginPath(); if (c.roundRect) c.roundRect(x0 + 0.5 * d, y0 + 0.5 * d, pw, ph, 12 * d); else c.rect(x0, y0, pw, ph); c.fill(); c.stroke(); // mesmo cartão arredondado dos painéis do voo
      c.textBaseline = 'middle'; L.forEach((r, k) => { const y = y0 + 7 * d + lh * (k + 0.5); c.font = `${(k ? 400 : 700) * 1} ${11 * d}px system-ui`; c.fillStyle = k ? '#8d9db3' : th.accent; c.textAlign = 'left'; c.fillText(r[0], x0 + 8 * d, y); c.fillStyle = '#e6ecf8'; c.textAlign = 'right'; c.fillText(r[1], x0 + pw - 8 * d, y); });
    }
    // barra de escala
    { const want = 110 * d * z, p10 = Math.pow(10, Math.floor(Math.log10(want))), nice = [1, 2, 5, 10].map(k => k * p10).reduce((a, b) => Math.abs(b - want) < Math.abs(a - want) ? b : a), px = nice / z, bx = (left + W) / 2 - px / 2, by = H - bot - 4 * d;
      if (px > 12 * d) { c.strokeStyle = 'rgba(210,220,240,.8)'; c.lineWidth = 1.5 * d; c.beginPath(); c.moveTo(bx, by - 4 * d); c.lineTo(bx, by); c.lineTo(bx + px, by); c.lineTo(bx + px, by - 4 * d); c.stroke(); c.fillStyle = 'rgba(210,220,240,.85)'; c.font = `${10 * d}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(X.fmtD(nice), bx + px / 2, by - 7 * d); } }
  }

  // ───────────── mostrador de atitude ─────────────
  function dial(c, S, v) {
    c.clearRect(0, 0, S, S); if (!(S > 12)) return; /* tela ainda sem tamanho (layout carregando): raio daria negativo */ const r = S / 2 - 4; c.save(); c.translate(S / 2, S / 2);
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

  root.OFGfx = { setLight: b => { LIGHT = !!b; }, clearArt: () => ART.clear(), mergeRuns, planetTex, texJob, cloudJob, drawLua, PAINT: { hulls: HULLS, accs: ACCS, pats: PATS, embs: EMBS }, markIdx, resolvePaint, drawPart, drawPartR, skirts, skirtPair, fairings, buildBG, world, map, dial, emit, fxUpdate, shakePx, mix, shade, rgba, hash };
})(typeof window !== 'undefined' ? window : this);
