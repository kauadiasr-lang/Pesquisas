/* Orbitforge — interface: montagem, voo, mapa e Oficina (personalização). */
(function () {
  'use strict';
  const D = window.OF_DEFAULTS, Sim = window.OFSim;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = Sim.clone, clamp = Sim.clamp;
  const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
  const N = window.Android || null;
  const KEY = 'orbitforge.v1';
  const fmtD = m => { const a = Math.abs(m); return a >= 1e7 ? (m / 1e6).toFixed(1) + ' Mm' : a >= 1e4 ? (m / 1e3).toFixed(1) + ' km' : a >= 1000 ? (m / 1e3).toFixed(2) + ' km' : m.toFixed(0) + ' m'; };
  const fmtT = s => { s = Math.floor(s); const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (d ? d + 'd ' : '') + (h || d ? h + 'h ' : '') + (m || h || d ? m + 'm ' : '') + x + 's'; };
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2600); }

  // ───────────── dados salvos ─────────────
  function userMod() { let m = save.mods.find(x => x.id === 'user'); if (!m) { m = { id: 'user', name: 'Minhas alterações', enabled: true, settings: {}, bodies: [], parts: [], script: '' }; save.mods.unshift(m); } m.settings = m.settings || {}; m.bodies = m.bodies || []; m.parts = m.parts || []; return m; }
  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.designs) && s.designs.length) return s; } catch (e) { }
    return { designs: clone(D.designs), mods: [], cur: 0 };
  }
  let save = load(); userMod();
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { toast('Sem espaço para salvar'); } }
  let cfg, bw;
  function rebuild() { cfg = Sim.buildConfig(D, save.mods); bw = Sim.makeWorld(cfg); if (cfg.settings.theme) applyTheme(cfg.settings.theme); }
  function applyTheme(t) { const r = document.documentElement.style; if (t.bg) r.setProperty('--bg', t.bg); if (t.ui) r.setProperty('--ui', t.ui); if (t.accent) r.setProperty('--acc', t.accent); if (t.good) r.setProperty('--good', t.good); if (t.bad) r.setProperty('--bad', t.bad); }
  const design = () => save.designs[clamp(save.cur, 0, save.designs.length - 1)];
  const partDef = id => cfg.parts.find(p => p.id === id);

  // ───────────── estado de UI ─────────────
  const ui = { screen: 'build', tool: null, sel: -1, mirror: true, shop: 'parts', edit: null, modal: null };
  const B = { ox: 0, oy: 0, cell: 26, init: false };
  let F = null; // voo
  const imgCache = {};
  function spriteImg(def) { if (!def.sprite) return null; let i = imgCache[def.sprite]; if (!i) { i = imgCache[def.sprite] = new Image(); i.src = def.sprite; } return i.complete && i.naturalWidth ? i : null; }

  // ───────────── desenho de peças (compartilhado) ─────────────
  /** desenha a peça em unidades de metro/célula, origem no canto inferior esquerdo, y para cima */
  function drawPartShape(c, def, w, h) {
    const col = def.color || '#aab';
    c.fillStyle = col; c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 0.04;
    const img = spriteImg(def);
    if (img) { c.save(); c.scale(1, -1); c.drawImage(img, 0, -h, w, h); c.restore(); return; }
    c.beginPath();
    const sh = def.shape || 'rect';
    if (sh === 'cone') { c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w * 0.62, h); c.lineTo(w * 0.38, h); }
    else if (sh === 'trap') { c.moveTo(0, h); c.lineTo(w, h); c.lineTo(w * 0.8, 0); c.lineTo(w * 0.2, 0); }
    else if (sh === 'poly' && Array.isArray(def.poly) && def.poly.length > 2) def.poly.forEach((p, i) => (i ? c.lineTo(p[0] * w, p[1] * h) : c.moveTo(p[0] * w, p[1] * h)));
    else { c.rect(0, 0, w, h); }
    c.closePath(); c.fill(); c.stroke();
    if (def.type === 'solar') { c.strokeStyle = 'rgba(255,255,255,.35)'; for (let i = 1; i < w; i++) { c.beginPath(); c.moveTo(i, 0.1); c.lineTo(i, h - 0.1); c.stroke(); } }
    else if (def.type === 'tank' || def.type === 'srb') { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 0, w * 0.18, h); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(w * 0.7, 0, w * 0.1, h); }
    else if (def.type === 'pod') { c.fillStyle = 'rgba(90,160,255,.8)'; c.beginPath(); c.arc(w / 2, h * 0.5, Math.min(w, h) * 0.2, 0, 7); c.fill(); }
  }

  // ───────────── gestos (toque, arrastar, pinça) ─────────────
  function gestures(el, h) {
    const ptrs = new Map(); let moved = false, start = null, pd = 0;
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); if (ptrs.size === 1) { start = [e.clientX, e.clientY]; moved = false; } if (ptrs.size === 2) { const a = [...ptrs.values()]; pd = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); moved = true; } });
    el.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId)) return; const old = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 2) { const a = [...ptrs.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); if (pd > 0 && h.zoom) h.zoom(pd / d, (a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2); pd = d; return; }
      if (!moved && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 8) return; moved = true;
      if (h.pan) h.pan(e.clientX - old[0], e.clientY - old[1]);
    });
    const up = e => { if (ptrs.size === 1 && !moved && h.tap) { const r = el.getBoundingClientRect(); h.tap(e.clientX - r.left, e.clientY - r.top); } ptrs.delete(e.pointerId); if (ptrs.size < 2) pd = 0; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', e => ptrs.delete(e.pointerId));
    el.addEventListener('wheel', e => { e.preventDefault(); if (h.zoom) h.zoom(e.deltaY > 0 ? 1.15 : 1 / 1.15, e.offsetX, e.offsetY); }, { passive: false });
  }
  function fitCanvas(c) { const r = c.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2); const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return d; }

  // ───────────── navegação ─────────────
  function renderNav() {
    const items = [['build', '🛠 Montar'], ['flight', '🚀 Voar'], ['shop', '⚙ Oficina'], ['help', '❓ Ajuda']];
    $('#nav').innerHTML = items.map(([k, n]) => `<button data-go="${k}" class="${ui.screen === k ? 'on' : ''}">${n}</button>`).join('');
  }
  function go(s) {
    if (s === 'flight' && !F) { if (!startFlight()) return; }
    ui.screen = s; ui.modal = null; renderNav(); render();
  }
  function render() {
    const m = $('#main'); stopLoops();
    if (ui.screen === 'build') viewBuild(m); else if (ui.screen === 'flight') viewFlight(m); else if (ui.screen === 'shop') viewShop(m); else viewHelp(m);
    if (ui.modal) m.insertAdjacentHTML('beforeend', ui.modal);
  }
  let raf = 0;
  function stopLoops() { cancelAnimationFrame(raf); raf = 0; }
  function modal(html) { ui.modal = `<div class="overlay" data-act="mclose"><div class="box" data-stop="1">${html}</div></div>`; $('#main').insertAdjacentHTML('beforeend', ui.modal); }
  function closeModal() { ui.modal = null; const o = $('#main .overlay'); if (o) o.remove(); }

  // ═════════════════════════ MONTAGEM ═════════════════════════
  function viewBuild(m) {
    const d = design(), valid = Sim.validateDesign(bw, d);
    m.innerHTML = `<canvas id="bc"></canvas>
      <div class="toolbar">
        <select id="dsel" style="width:auto;max-width:46%">${save.designs.map((x, i) => `<option value="${i}" ${i === save.cur ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
        <button class="btn" data-act="dnew">＋</button><button class="btn" data-act="ddup">⧉</button><button class="btn" data-act="drename">✎</button><button class="btn dng" data-act="ddel">🗑</button>
        <button class="btn" data-act="dcopy">📋 Copiar</button><button class="btn" data-act="dpaste">📥 Colar</button>
      </div>
      <div class="panel" id="binfo" style="left:6px;top:50px;font-size:12px"></div>
      <div class="panel" style="right:6px;top:50px;bottom:98px;overflow-y:auto;display:flex;flex-direction:column;gap:6px">
        <button class="btn ${ui.mirror ? 'on' : ''}" data-act="mirror">⇋ Espelho</button>
        <button class="btn" data-act="zoom+">🔍＋</button><button class="btn" data-act="zoom-">🔍－</button>
        <button class="btn" data-act="sdec">Est −</button><button class="btn" data-act="sinc">Est ＋</button>
        <button class="btn dng" data-act="pdel">✖ Peça</button>
      </div>
      <button class="btn pri" style="position:absolute;left:8px;bottom:104px;padding:12px 18px;font-size:15px" data-act="launch" ${valid.length ? 'data-warn="1"' : ''}>🚀 Lançar</button>
      <div class="palette" id="pal"></div>`;
    const pal = $('#pal');
    cfg.parts.forEach(p => {
      const el = document.createElement('div'); el.className = 'pitem' + (ui.tool === p.id ? ' on' : ''); el.dataset.part = p.id;
      const cv = document.createElement('canvas'); cv.width = 84; cv.height = 46; el.appendChild(cv);
      const t = document.createElement('div'); t.textContent = p.name; el.appendChild(t); pal.appendChild(el);
      const c = cv.getContext('2d'), s = Math.min(70 / p.w, 40 / p.h); c.translate((84 - p.w * s) / 2, 43); c.scale(s, -s); drawPartShape(c, p, p.w, p.h);
    });
    const cv = $('#bc');
    if (!B.init) { B.init = true; B.cell = cfg.settings.cellPx || 26; }
    gestures(cv, {
      tap: (x, y) => buildTap(x, y), pan: (dx, dy) => { B.ox += dx * dpr(); B.oy += dy * dpr(); drawBuild(); },
      zoom: (k, x, y) => { const d0 = dpr(), nc = clamp(B.cell / k, 10, 70); const f = nc / B.cell; B.ox = x * d0 - (x * d0 - B.ox) * f; B.oy = y * d0 - (y * d0 - B.oy) * f; B.cell = nc; drawBuild(); }
    });
    $('#dsel').onchange = e => { save.cur = +e.target.value; persist(); ui.sel = -1; B.placed = false; render(); };
    requestAnimationFrame(() => { fitCanvas(cv); if (!B.placed) { B.placed = true; fitDesign(cv); } drawBuild(); });
  }
  function fitDesign(cv) { const d = dpr(); let top = 4; for (const p of design().parts) { const q = partDef(p.pid); if (q) top = Math.max(top, p.y + q.h); } B.cell = clamp((cv.height / d * 0.5) / top, 10, cfg.settings.cellPx || 26); B.ox = cv.width / 2; B.oy = cv.height * 0.68; }
  const dpr = () => Math.min(window.devicePixelRatio || 1, 2);
  function cellAt(x, y) { const d = dpr(); return [Math.floor((x * d - B.ox) / (B.cell * d)), Math.floor((B.oy - y * d) / (B.cell * d))]; }
  function buildTap(x, y) {
    const [cx, cy] = cellAt(x, y), d = design(), hit = d.parts.findIndex(p => { const def = partDef(p.pid); return def && cx >= p.x && cx < p.x + def.w && cy >= p.y && cy < p.y + def.h; });
    if (hit >= 0 && (!ui.tool || true) && !(ui.tool && hit < 0)) { ui.sel = hit; ui.tool = null; document.querySelectorAll('.pitem').forEach(e => e.classList.remove('on')); drawBuild(); return; }
    if (!ui.tool) { ui.sel = -1; drawBuild(); return; }
    const def = partDef(ui.tool); if (!def) return;
    const gx = cx - Math.floor(def.w / 2), gy = cy;
    if (gy < 0) return toast('Abaixo do chão não pode');
    const add = (x0) => {
      const np = { pid: def.id, x: x0, y: gy, stage: def.stage != null ? def.stage : 99 };
      const ov = d.parts.some(p => { const q = partDef(p.pid); return q && Math.min(np.x + def.w, p.x + q.w) - Math.max(np.x, p.x) > 0 && Math.min(np.y + def.h, p.y + q.h) - Math.max(np.y, p.y) > 0; });
      if (ov) return false;
      if (d.parts.length) { const tc = d.parts.some(p => { const q = partDef(p.pid); if (!q) return false; const ox = Math.min(np.x + def.w, p.x + q.w) - Math.max(np.x, p.x), oy = Math.min(np.y + def.h, p.y + q.h) - Math.max(np.y, p.y); return (ox > 0 && (np.y + def.h === p.y || p.y + q.h === np.y)) || (oy > 0 && (np.x + def.w === p.x || p.x + q.w === np.x)); }); if (!tc) return false; }
      d.parts.push(np); return true;
    };
    if (!add(gx)) return toast('Precisa encostar em outra peça, sem sobrepor');
    const mx = -(gx + def.w); if (ui.mirror && mx !== gx) add(mx);
    ui.sel = d.parts.length - 1; persist(); drawBuild();
  }
  function stats() {
    const d = design(); let m = 0, fuel = 0, F0 = 0, ispv = 0, n = 0, bat = 0, sol = 0, cost = 0;
    for (const p of d.parts) { const q = partDef(p.pid); if (!q) continue; m += (q.dryMass || 0) + (q.fuel || 0) * cfg.settings.fuelMul; fuel += (q.fuel || 0) * cfg.settings.fuelMul; cost += q.cost || 0; bat += q.battery || 0; sol += q.watts || 0; if (q.type === 'engine' || q.type === 'srb') { F0 += q.thrust * cfg.settings.thrustMul; ispv += q.ispVac; n++; } }
    const isp = n ? ispv / n : 0, dv = isp && m ? isp * cfg.settings.g0 * Math.log(m / Math.max(1, m - fuel)) : 0;
    const g = bw.bodies[bw.rootId].surfaceG * cfg.settings.gravityMul;
    return { m, fuel, F0, twr: m ? F0 / (m * g) : 0, dv, cost, bat, sol };
  }
  function drawBuild() {
    const cv = $('#bc'); if (!cv) return; const c = cv.getContext('2d'), d = fitCanvas(cv), cell = B.cell * d, W = cv.width, H = cv.height;
    c.fillStyle = cfg.settings.theme.bg; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(120,150,220,.10)'; c.lineWidth = 1; c.beginPath();
    for (let x = B.ox % cell; x < W; x += cell) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = B.oy % cell; y < H; y += cell) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
    c.strokeStyle = 'rgba(255,179,71,.35)'; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(B.ox, 0); c.lineTo(B.ox, H); c.stroke(); c.setLineDash([]);
    c.fillStyle = cfg.settings.theme.ground; c.fillRect(0, B.oy, W, H - B.oy); c.strokeStyle = '#6c9a68'; c.beginPath(); c.moveTo(0, B.oy); c.lineTo(W, B.oy); c.stroke();
    const dd = design();
    dd.parts.forEach((p, i) => {
      const def = partDef(p.pid); if (!def) { c.fillStyle = '#a00'; c.fillRect(B.ox + p.x * cell, B.oy - (p.y + 1) * cell, cell, cell); return; }
      c.save(); c.translate(B.ox + p.x * cell, B.oy - p.y * cell); c.scale(cell, -cell); drawPartShape(c, def, def.w, def.h); c.restore();
      if (i === ui.sel) { c.strokeStyle = cfg.settings.theme.accent; c.lineWidth = 3; c.strokeRect(B.ox + p.x * cell, B.oy - (p.y + def.h) * cell, def.w * cell, def.h * cell); }
      if (p.stage < 99) { c.fillStyle = 'rgba(0,0,0,.65)'; const bx = B.ox + (p.x + def.w / 2) * cell, by = B.oy - (p.y + def.h / 2) * cell; c.beginPath(); c.arc(bx, by, cell * 0.32, 0, 7); c.fill(); c.fillStyle = cfg.settings.theme.accent; c.font = `bold ${cell * 0.4}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.stage, bx, by + 1); }
    });
    const s = stats(), errs = Sim.validateDesign(bw, dd), info = $('#binfo');
    if (info) info.innerHTML = `<b>${esc(dd.name)}</b><br>Massa ${(s.m / 1000).toFixed(2)} t · Comb. ${(s.fuel / 1000).toFixed(2)} t<br>Empuxo ${(s.F0 / 1000).toFixed(0)} kN · TWR ${s.twr.toFixed(2)}<br>Δv (1 queima, vácuo) ≈ ${s.dv.toFixed(0)} m/s<br>Bateria ${s.bat} Wh · Solar ${s.sol} W · Custo ${s.cost}` + (ui.sel >= 0 && dd.parts[ui.sel] ? `<br><span style="color:var(--acc)">▶ ${esc((partDef(dd.parts[ui.sel].pid) || {}).name)} · estágio ${dd.parts[ui.sel].stage >= 99 ? '—' : dd.parts[ui.sel].stage}</span>` : '') + (errs.length ? `<br><span class="err">${esc(errs[0])}</span>` : '<br><span class="ok">✔ pronto para lançar</span>');
  }

  // ═════════════════════════ VOO ═════════════════════════
  function startFlight() {
    const errs = Sim.validateDesign(bw, design());
    if (errs.length) { toast(errs[0]); return false; }
    const w = Sim.makeWorld(clone(cfg)); // congela a configuração durante o voo
    try { Sim.launch(w, design()); } catch (e) { toast(e.message); return false; }
    F = { w, zoom: 0.08, map: false, mz: 0, focus: null, warpI: 0, input: { rot: 0 }, paused: false, last: 0, hudT: 0, msgs: [], over: null, stars: Array.from({ length: 160 }, (_, i) => [(Math.sin(i * 12.9898) * 43758.5453) % 1, (Math.sin(i * 78.233) * 12345.678) % 1, 0.4 + (i % 5) / 6]) };
    if (w.scripts.length) toast('Scripts de mods ativos: ' + w.scripts.map(s => s.mod).join(', '));
    return true;
  }
  function viewFlight(m) {
    if (!F) { m.innerHTML = '<div class="scroll"><div class="card">Nenhum voo ativo.</div></div>'; return; }
    m.innerHTML = `<canvas id="fc"></canvas><div class="hud" id="hud"></div>
      <div class="panel" style="left:8px;bottom:8px;padding:4px;display:flex;gap:8px">
        <button class="btn fbtn" style="position:static" data-hold="-1">⟲</button><button class="btn fbtn" style="position:static" data-hold="1">⟳</button></div>
      <div class="slider" id="thr"><span>GÁS</span><div class="fill" id="thrf"></div></div>
      <div class="panel" style="right:12px;top:8px;padding:4px;display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;max-width:62%">
        <button class="btn" data-act="map" id="bmap">🗺 Mapa</button><button class="btn" data-act="sas" id="bsas">SAS</button>
        <button class="btn" data-act="wdn">⏪</button><button class="btn" id="bwarp" data-act="w1">x1</button><button class="btn" data-act="wup">⏩</button>
        <button class="btn" data-act="fz+">＋</button><button class="btn" data-act="fz-">－</button><button class="btn" data-act="ves">🛰</button></div>
      <button class="btn pri fbtn" style="right:12px;bottom:12px;width:84px;height:84px;font-size:15px" data-act="stage" id="bstage">ESTÁGIO</button>
      <button class="btn" style="position:absolute;right:108px;bottom:12px" data-act="tmax">Máx</button><button class="btn" style="position:absolute;right:108px;bottom:56px" data-act="tcut">Corta</button>`;
    const cv = $('#fc');
    gestures(cv, {
      zoom: k => { if (F.map) F.mz = clamp(F.mz * k, 1, 1e9); else F.zoom = clamp(F.zoom * k, 0.01, 6000); },
      pan: (dx, dy) => { if (F.map) { F.pan = F.pan || [0, 0]; F.pan[0] += dx * dpr(); F.pan[1] += dy * dpr(); } }
    });
    const thr = $('#thr'), setT = e => { const r = thr.getBoundingClientRect(); if (F.w.active) F.w.active.throttle = clamp(1 - (e.clientY - r.top) / r.height, 0, 1); };
    let tdown = false; thr.onpointerdown = e => { tdown = true; thr.setPointerCapture(e.pointerId); setT(e); }; thr.onpointermove = e => { if (tdown) setT(e); }; thr.onpointerup = () => { tdown = false; };
    m.querySelectorAll('[data-hold]').forEach(b => { const v = +b.dataset.hold; b.onpointerdown = e => { b.setPointerCapture(e.pointerId); F.input.rot = v; }; b.onpointerup = b.onpointercancel = () => { F.input.rot = 0; }; });
    F.last = performance.now(); raf = requestAnimationFrame(loop);
  }
  const SAS = ['hold', 'pro', 'retro', 'radial', 'antiradial', 'off'], SASN = { hold: 'Manter', pro: 'Prógrado', retro: 'Retrógrado', radial: 'Radial ↑', antiradial: 'Radial ↓', off: 'SAS off' };
  function warpLevels() { return cfg.settings.warp || [1]; }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (ui.screen !== 'flight' || !F) return;
    const w = F.w, dt = Math.min(0.05, (now - F.last) / 1000); F.last = now;
    if (!F.paused && !F.over) {
      let warp = warpLevels()[F.warpI] || 1;
      const a = w.active;
      if (a && warp > 5 && (Sim.fine(w, a) || a.throttle > 0)) { F.warpI = Math.max(0, warpLevels().findIndex(x => x > 5) - 1); warp = warpLevels()[F.warpI]; toast('Warp alto só no espaço, sem empuxo'); }
      if (warp > 10 && a) { a.throttle = 0; }
      Sim.stepWorld(w, dt * warp, F.input);
      for (const e of w.events.splice(0)) { F.msgs.push({ t: now, text: e.msg }); if (e.kind === 'crash' && w.active && e.vid === w.active.id) F.over = { title: 'Nave destruída', text: e.msg }; if (e.kind === 'land' && e.vid === (w.active && w.active.id)) toast(e.msg); }
      if (w.active && w.active.dead && !F.over) F.over = { title: 'Nave destruída', text: w.active.reason };
    }
    if (F.over && !$('.overlay')) modal(`<h2>💥 ${esc(F.over.title)}</h2><p>${esc(F.over.text)}</p><div class="row" style="justify-content:center"><button class="btn pri" data-act="retry">Repetir voo</button><button class="btn" data-act="tobuild">Voltar à montagem</button></div>`);
    drawFlight(now);
  }
  function hudUpdate() {
    const w = F.w, v = w.active, h = $('#hud'); if (!v || !h) return;
    const B0 = w.bodies[v.body], el = Sim.elements(w, v), alt = el.alt, thrOn = v.parts.some(p => p.active && p.fuel > 0 || p.active && p.def.type === 'engine');
    const liquid = v.parts.filter(p => p.def.type === 'tank').reduce((s, p) => s + p.fuel, 0), cap = v.tankCap || 1;
    const orb = v.landed ? '🟢 Pousado' : el.stable ? '🟢 Órbita estável' : el.bound ? (el.peAlt < 0 ? '🟠 Suborbital' : '🟡 Órbita baixa') : '🔵 Fuga';
    const vs = (v.vx * v.x + v.vy * v.y) / Math.max(1, el.r);
    const warp = warpLevels()[F.warpI] || 1;
    const stg = v.stageIdx >= 99 ? '—' : v.stageIdx;
    h.innerHTML = `<b>${esc(v.name)}</b> · ${esc(B0.name)}<br>Alt <b>${fmtD(alt)}</b> · V <b>${Sim.surfaceSpeed(w, v).toFixed(0)} m/s</b> · Vert ${vs.toFixed(0)}<br>` +
      `Ap <b>${el.bound ? fmtD(el.apAlt) : '∞'}</b> · Pe <b>${fmtD(el.peAlt)}</b><br>${orb}<br>` +
      `Comb ${(liquid / cap * 100).toFixed(0)}% · Bat ${v.batCap ? (v.charge / v.batCap * 100).toFixed(0) : 0}% ${v.powerW >= 0 ? '<span class="good">+' : '<span class="bad">'}${(v.powerW || 0).toFixed(0)}W</span><br>` +
      `Gás ${(v.throttle * 100).toFixed(0)}% · Est ${stg} · SAS ${SASN[v.sas]}<br>T ${v.T.toFixed(0)}/${v.heatTol.toFixed(0)}K · t ${fmtT(v.age)}${warp > 1 ? ' · <b>x' + warp + '</b>' : ''}${F.paused ? ' · ⏸' : ''}` +
      (F.msgs.length ? '<br><span style="color:var(--acc)">' + F.msgs.slice(-3).map(m => esc(m.text)).join('<br>') + '</span>' : '');
    $('#bsas').textContent = SASN[v.sas]; $('#bwarp').textContent = 'x' + warp; $('#bmap').classList.toggle('on', F.map);
    $('#thrf').style.height = `calc(${v.throttle * 100}% - ${v.throttle * 6}px)`; $('#bstage').textContent = v.stageIdx >= 99 ? '—' : 'ESTÁGIO ' + v.stageIdx;
  }
  function drawFlight(now) {
    const cv = $('#fc'); if (!cv) return; const c = cv.getContext('2d'), d = fitCanvas(cv);
    if (now - F.hudT > 120) { F.hudT = now; hudUpdate(); }
    if (F.map) drawMap(c, cv, d); else drawWorld(c, cv, d, now);
  }
  function drawWorld(c, cv, d, now) {
    const w = F.w, v = w.active; if (!v) return; const Bd = w.bodies[v.body], W = cv.width, H = cv.height, z = F.zoom / d;
    const alt = Math.hypot(v.x, v.y) - Bd.radius, ah = Bd.atmo.height || 1, camAng = Math.atan2(v.y, v.x) - Math.PI / 2;
    const f = clamp(alt / (ah * 0.9), 0, 1), th = cfg.settings.theme;
    const mix = (a, b, t) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const r = (pa >> 16 & 255) * (1 - t) + (pb >> 16 & 255) * t, g = (pa >> 8 & 255) * (1 - t) + (pb >> 8 & 255) * t, bl = (pa & 255) * (1 - t) + (pb & 255) * t; return `rgb(${r | 0},${g | 0},${bl | 0})`; };
    c.fillStyle = Bd.atmo.height ? mix(Bd.colors.sky || '#4aa3ff', th.bg, Math.pow(f, 0.6)) : th.bg; c.fillRect(0, 0, W, H);
    const sa = Bd.atmo.height ? clamp((alt - ah * 0.4) / (ah * 0.6), 0, 1) : 1;
    if (sa > 0) { c.fillStyle = '#fff'; for (const s of F.stars) { c.globalAlpha = sa * s[2]; c.fillRect(Math.abs(s[0]) * W, Math.abs(s[1]) * H, 1.5 * d, 1.5 * d); } c.globalAlpha = 1; }
    const cy0 = H * 0.62, toS = (x, y) => { const [rx, ry] = Sim.rot(x - v.x, y - v.y, -camAng); return [W / 2 + rx / z, cy0 - ry / z]; };
    // chão
    const diag = Math.hypot(W, H) * z, R = Bd.radius, phi = Math.atan2(v.y, v.x), dl = Math.min(Math.PI, 1.7 * diag / R + 0.002), n = 90, pts = [];
    for (let i = 0; i <= n; i++) { const a = phi - dl + 2 * dl * i / n; pts.push(toS(R * Math.cos(a), R * Math.sin(a))); }
    c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
    if (dl >= Math.PI) c.closePath(); else { const ri = Math.max(0, R - 3 * diag); for (const a of [phi + dl, phi - dl]) { const p = toS(ri * Math.cos(a), ri * Math.sin(a)); c.lineTo(p[0], p[1]); } c.closePath(); }
    c.fillStyle = Bd.colors.ground || th.ground; c.fill(); c.strokeStyle = Bd.colors.atmo || '#9cf'; c.lineWidth = 2 * d; c.stroke();
    // outras naves e a ativa
    for (const q of w.vessels) if (q.body === v.body && !q.dead) drawVessel(c, q, toS, z, camAng, q === v, d);
    // luzes/efeitos de reentrada
    if (v.T > 600) { c.fillStyle = `rgba(255,${Math.max(60, 200 - (v.T - 600) / 4) | 0},40,${clamp((v.T - 600) / 1200, 0, 0.5)})`; c.fillRect(0, 0, W, H); }
  }
  function drawVessel(c, v, toS, z, camAng, active, d) {
    const [sx, sy] = toS(v.x, v.y); c.save(); c.translate(sx, sy); c.rotate(-(v.ang - camAng)); c.scale(1 / z, -1 / z);
    for (const p of v.parts) {
      if ((p.def.type === 'engine' || p.def.type === 'srb') && p.active && v.thrustN > 0 && (p.fuel > 0 || p.def.type === 'engine')) {
        const len = 1.2 + 2.2 * (p.def.type === 'srb' ? 1 : v.throttle) * (0.8 + Math.random() * 0.4);
        c.fillStyle = 'rgba(255,170,60,.95)'; c.beginPath(); c.moveTo(p.lx - p.w * 0.3, p.ly - p.h / 2); c.lineTo(p.lx + p.w * 0.3, p.ly - p.h / 2); c.lineTo(p.lx, p.ly - p.h / 2 - len); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,240,180,.9)'; c.beginPath(); c.moveTo(p.lx - p.w * 0.14, p.ly - p.h / 2); c.lineTo(p.lx + p.w * 0.14, p.ly - p.h / 2); c.lineTo(p.lx, p.ly - p.h / 2 - len * 0.55); c.closePath(); c.fill();
      }
      c.save(); c.translate(p.lx - p.w / 2, p.ly - p.h / 2); drawPartShape(c, p.def, p.w, p.h); c.restore();
      if (p.deployed && p.def.type === 'chute') { c.fillStyle = 'rgba(255,140,66,.85)'; c.beginPath(); c.ellipse(p.lx, p.ly + 8, 9, 5, 0, Math.PI, 0); c.fill(); }
    }
    c.restore();
    if (!active && z > 0.5) { c.fillStyle = '#fff'; c.beginPath(); c.arc(sx, sy, 3 * d, 0, 7); c.fill(); }
  }
  function drawMap(c, cv, d) {
    const w = F.w, v = w.active; if (!v) return; const W = cv.width, H = cv.height;
    const focus = w.bodies[F.focus && w.bodies[F.focus] ? F.focus : v.body];
    if (!F.mz) F.mz = Math.max(focus.radius * 4, 1) / (Math.min(W, H) / 2) ;
    const z = F.mz / d; F.pan = F.pan || [0, 0];
    const ox = W / 2 + F.pan[0], oy = H / 2 + F.pan[1], P = (x, y) => [ox + x / z, oy - y / z];
    c.fillStyle = cfg.settings.theme.bg; c.fillRect(0, 0, W, H);
    const th = cfg.settings.theme;
    const circle = (x, y, r, fill, stroke, dash) => { const p = P(x, y); c.beginPath(); c.arc(p[0], p[1], Math.max(r / z, 0), 0, 7); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.setLineDash(dash || []); c.lineWidth = 1.5 * d; c.stroke(); c.setLineDash([]); } };
    circle(0, 0, focus.radius, focus.colors.ground, null); if (focus.atmo.height) circle(0, 0, focus.radius + focus.atmo.height, null, focus.colors.atmo, [4, 4]);
    for (const Cb of w.list) {
      if (Cb.parent === focus.id) { const s = Sim.bodyRel(w, Cb, w.t); circle(0, 0, Cb.orbit.a, null, 'rgba(150,170,220,.35)'); circle(s.x, s.y, Math.max(Cb.radius, 6 * z), Cb.colors.ground, null); circle(s.x, s.y, Cb.soi, null, 'rgba(255,255,255,.25)', [3, 5]); const p = P(s.x, s.y); c.fillStyle = '#cfd8f0'; c.font = `${11 * d}px system-ui`; c.fillText(Cb.name, p[0] + 8, p[1] - 8); }
    }
    if (focus.parent) { const s = Sim.bodyRel(w, focus, w.t); /* o pai fica na direção oposta */ const p = P(-s.x, -s.y); c.fillStyle = '#7da0ff'; c.fillText('↖ ' + w.bodies[focus.parent].name, p[0], p[1]); }
    // órbita da nave (se ela estiver no corpo em foco)
    if (v.body === focus.id) {
      const el = Sim.elements(w, v), s = el.ccw ? 1 : -1; c.strokeStyle = th.trail; c.lineWidth = 2 * d; c.beginPath();
      const p0 = el.a * (1 - el.e * el.e), nmax = el.bound ? Math.PI : Math.acos(clamp(-1 / el.e, -1, 1)) * 0.98;
      for (let i = 0; i <= 240; i++) { const nu = -nmax + 2 * nmax * i / 240, r = p0 / (1 + el.e * Math.cos(nu)); if (r < 0 || !isFinite(r)) continue; const ang = el.argPe + s * nu, pp = P(r * Math.cos(ang), r * Math.sin(ang)); (i ? c.lineTo(pp[0], pp[1]) : c.moveTo(pp[0], pp[1])); }
      c.stroke();
      const mark = (nu, label) => { const r = p0 / (1 + el.e * Math.cos(nu)), ang = el.argPe + s * nu, pp = P(r * Math.cos(ang), r * Math.sin(ang)); c.fillStyle = th.accent; c.beginPath(); c.arc(pp[0], pp[1], 4 * d, 0, 7); c.fill(); c.fillText(label, pp[0] + 6, pp[1] - 6); };
      if (el.e > 1e-4) { mark(0, 'Pe'); if (el.bound) mark(Math.PI, 'Ap'); }
    }
    for (const q of w.vessels) if (!q.dead && q.body === focus.id) { const p = P(q.x, q.y); c.fillStyle = q === v ? '#fff' : '#9ab'; c.beginPath(); c.arc(p[0], p[1], (q === v ? 5 : 3) * d, 0, 7); c.fill(); }
    c.fillStyle = '#9ab'; c.font = `${12 * d}px system-ui`; c.fillText('Foco: ' + focus.name + ' · toque 🗺 para voltar · arraste/pinça: mover/zoom', 10 * d, H - 10 * d);
  }
  function fireStage() { const v = F.w.active; if (v && !v.dead) { if (!Sim.stage(F.w, v)) toast('Nada neste estágio'); } }
  window.addEventListener('keydown', e => {
    if (ui.screen !== 'flight' || !F || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return; const v = F.w.active; if (!v) return; const k = e.key;
    if (k === 'a' || k === 'ArrowLeft') F.input.rot = 1; else if (k === 'd' || k === 'ArrowRight') F.input.rot = -1;
    else if (k === 'w') v.throttle = clamp(v.throttle + 0.1, 0, 1); else if (k === 's') v.throttle = clamp(v.throttle - 0.1, 0, 1);
    else if (k === 'Shift') v.throttle = 1; else if (k === 'Control') v.throttle = 0; else if (k === ' ') { e.preventDefault(); fireStage(); }
    else if (k === 'm') { F.map = !F.map; } else if (k === 't') v.sas = SAS[(SAS.indexOf(v.sas) + 1) % SAS.length]; else if (k === '.') F.warpI = Math.min(warpLevels().length - 1, F.warpI + 1); else if (k === ',') F.warpI = Math.max(0, F.warpI - 1);
    else if (k === '+' || k === '=') F.zoom /= 1.3; else if (k === '-') F.zoom *= 1.3;
  });
  window.addEventListener('keyup', e => { if (F && (e.key === 'a' || e.key === 'd' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')) F.input.rot = 0; });

  // ═════════════════════════ OFICINA ═════════════════════════
  const SHAPES = ['rect', 'cone', 'trap', 'poly'];
  function setPath(o, path, val) { const ks = path.split('.'); const last = ks.pop(); let cur = o; for (const k of ks) { if (!isObj(cur[k])) cur[k] = {}; cur = cur[k]; } cur[last] = val; }
  function getPath(o, path) { return path.split('.').reduce((a, k) => (a == null ? a : a[k]), o); }
  function fieldsHtml(obj, prefix, skip) {
    let h = '';
    for (const k of Object.keys(obj)) {
      const v = obj[k], p = prefix ? prefix + '.' + k : k; if (skip && skip.includes(p)) continue;
      if (typeof v === 'number') h += `<label class="f"><span>${esc(p)}</span><input type="number" step="any" inputmode="decimal" data-p="${esc(p)}" data-t="num" value="${v}"></label>`;
      else if (typeof v === 'boolean') h += `<label class="f"><span>${esc(p)}</span><input type="checkbox" data-p="${esc(p)}" data-t="bool" ${v ? 'checked' : ''}></label>`;
      else if (typeof v === 'string') {
        if (/^#[0-9a-f]{6}$/i.test(v)) h += `<label class="f"><span>${esc(p)}</span><input type="color" data-p="${esc(p)}" data-t="str" value="${v}"></label>`;
        else if (k === 'shape') h += `<label class="f"><span>${esc(p)}</span><select data-p="${esc(p)}" data-t="str">${SHAPES.map(s => `<option ${s === v ? 'selected' : ''}>${s}</option>`).join('')}</select></label>`;
        else if (v.length > 50 || k === 'desc' || k === 'sprite') h += `<label class="f"><span>${esc(p)}</span><textarea data-p="${esc(p)}" data-t="str">${esc(v)}</textarea></label>`;
        else h += `<label class="f"><span>${esc(p)}</span><input type="text" data-p="${esc(p)}" data-t="str" value="${esc(v)}"></label>`;
      } else if (isObj(v)) h += `<h3>${esc(p)}</h3>` + fieldsHtml(v, p, skip);
      else h += `<label class="f"><span>${esc(p)} (JSON)</span><textarea data-p="${esc(p)}" data-t="json" style="min-height:50px">${esc(JSON.stringify(v))}</textarea></label>`;
    }
    return h;
  }
  const slug = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '') || 'item';
  function viewShop(m) {
    const tabs = [['parts', 'Peças'], ['bodies', 'Corpos'], ['physics', 'Física'], ['mods', 'Mods'], ['script', 'Scripts']];
    let body = '';
    if (ui.shop === 'parts' || ui.shop === 'bodies') {
      const kind = ui.shop, list = cfg[kind];
      if (ui.edit && ui.edit.kind === kind) {
        const item = list.find(x => x.id === ui.edit.id);
        if (!item) ui.edit = null;
        else body = `<div class="card"><h2>${esc(item.name || item.id)} <small style="color:var(--mut)">(${esc(item.id)})</small></h2>${fieldsHtml(item, '', ['id'])}
          <div class="row" style="margin-top:10px"><button class="btn" data-act="addfield">＋ Campo</button><button class="btn" data-act="restore">↺ Restaurar padrão</button><button class="btn pri" data-act="edone">Voltar</button></div>
          <p class="hint">As alterações são salvas na hora e valem no próximo voo. Qualquer campo numérico pode ser alterado; use "＋ Campo" para criar campos novos (ex.: <code>genW</code>, <code>cdMul</code>, <code>torque</code>).</p></div>`;
      }
      if (!body) body = `<div class="card"><h2>${kind === 'parts' ? 'Peças' : 'Corpos celestes'}</h2>` + list.map(it => `<div class="item" data-act="eopen" data-id="${esc(it.id)}"><div class="sw" style="background:${esc(it.color || (it.colors && it.colors.ground) || '#667')}"></div><div class="meta"><b>${esc(it.name || it.id)}</b><small>${esc(it.id)} · ${kind === 'parts' ? esc(it.type) + ' · ' + (it.w + '×' + it.h) : 'raio ' + fmtD(it.radius) + ' · g ' + it.surfaceG}</small></div><span>›</span></div>`).join('') +
        `<div class="row" style="margin-top:8px"><button class="btn pri" data-act="enew">＋ Novo (copia o último)</button></div></div>`;
    } else if (ui.shop === 'physics') {
      body = `<div class="card"><h2>Física e regras</h2>${fieldsHtml(cfg.settings, '')}<div class="row" style="margin-top:8px"><button class="btn" data-act="resetphys">↺ Restaurar padrão</button></div></div>`;
    } else if (ui.shop === 'mods') {
      body = `<div class="card"><h2>Mods instalados</h2>` + save.mods.map((md, i) => `<div class="item"><div class="meta"><b>${esc(md.name || md.id)}</b><small>${(md.parts || []).length} peças · ${(md.bodies || []).length} corpos${md.script ? ' · script' : ''}</small></div>
        <input type="checkbox" data-mod="${i}" ${md.enabled !== false ? 'checked' : ''} ${md.id === 'user' ? '' : ''}><button class="btn" data-act="mcopy" data-i="${i}">📋</button>${md.id === 'user' ? '' : `<button class="btn dng" data-act="mdel" data-i="${i}">🗑</button>`}</div>`).join('') +
        `<div class="row" style="margin-top:8px"><button class="btn pri" data-act="mimport">📥 Importar mod (colar JSON)</button></div>
        <p class="hint">Um mod é um JSON: <code>{"name":"…","settings":{…},"parts":[…],"bodies":[…],"script":"…"}</code>. Partes e corpos com o mesmo <code>id</code> substituem/mesclam os do jogo; <code>"remove":true</code> apaga um item.</p></div>`;
    } else {
      const u = userMod();
      body = `<div class="card"><h2>Script do jogo (JS)</h2><p class="hint">Roda a cada quadro com a nave ativa: <code>(v, dt, api)</code>. Exemplos: <code>if (api.altitude(v) &gt; 50000) v.charge = v.batCap;</code> ou <code>api.log('olá')</code>. Erros desligam o script. <code>v</code> tem posição (x,y), velocidade (vx,vy), massa (m), throttle, partes (parts), etc.</p>
        <textarea id="scr" style="min-height:160px">${esc(u.script || '')}</textarea><div class="row" style="margin-top:8px"><button class="btn pri" data-act="scrsave">Salvar script</button></div></div>`;
    }
    m.innerHTML = `<div class="scroll"><div class="row" style="margin-bottom:10px">${tabs.map(([k, n]) => `<button class="btn ${ui.shop === k ? 'on' : ''}" data-shop="${k}">${n}</button>`).join('')}</div>${body}</div>`;
  }
  function overrideOf(kind, id) { const u = userMod(); let o = u[kind].find(x => x.id === id); if (!o) { o = { id }; u[kind].push(o); } return o; }
  function onShopChange(t) {
    const kind = ui.shop;
    if (t.dataset.mod != null) { const md = save.mods[+t.dataset.mod]; md.enabled = t.checked; persist(); rebuild(); return; }
    const path = t.dataset.p; if (!path) return;
    let val; if (t.dataset.t === 'num') val = t.value === '' ? 0 : parseFloat(t.value); else if (t.dataset.t === 'bool') val = t.checked; else if (t.dataset.t === 'json') { try { val = JSON.parse(t.value); } catch (e) { return toast('JSON inválido neste campo'); } } else val = t.value;
    if (kind === 'physics') setPath(userMod().settings, path, val);
    else if (ui.edit) setPath(overrideOf(ui.edit.kind, ui.edit.id), path, val);
    persist(); rebuild();
  }

  // ═════════════════════════ AJUDA ═════════════════════════
  function viewHelp(m) {
    m.innerHTML = `<div class="scroll"><div class="card"><h2>Orbitforge</h2><p>Simulador de foguetes 2D inspirado em jogos de órbita, com <b>tudo editável</b>: peças, planetas, física, regras e até scripts.</p></div>
    <div class="card"><h2>Como jogar</h2><p><b>Montar:</b> escolha uma peça na barra de baixo e toque na grade (a célula tocada é o centro da base). Peças precisam se tocar. "Espelho" cria o par simétrico. Selecione uma peça e use <i>Est −/＋</i> para definir em que estágio ela ativa (motores acendem, desacopladores soltam, paraquedas armam). Estágio “—” = nunca.</p>
    <p><b>Voar:</b> arraste a barra GÁS, use ⟲ ⟳ para girar, <b>ESTÁGIO</b> para o próximo estágio. <b>SAS</b> alterna manter/prógrado/retrógrado/radial. 🗺 abre o mapa (órbita, Ap, Pe). ⏩ acelera o tempo (acima de x5 só no espaço, sem motor). 🛰 troca de nave (estágios soltos). Teclado: A/D girar, W/S gás, Shift/Ctrl máx/corta, Espaço estágio, M mapa, T SAS, ,/. warp.</p>
    <p>Para a órbita: suba, incline para o leste, corte o motor ao chegar a ~100 km de apoastro, espere o apoastro e queime prógrado até o periastro passar de ${'45'} km.</p></div>
    <div class="card"><h2>Personalização</h2><p>Na <b>Oficina</b> cada peça tem dezenas de campos (massa, empuxo, ISP, formato, cor, bateria, painéis, paraquedas…), cada planeta tem raio, gravidade, atmosfera, rotação, órbita e cores, e a <b>Física</b> tem multiplicadores para quase tudo. Crie peças e corpos novos (copiando outros), importe/exporte mods em JSON e escreva scripts que rodam durante o voo.</p>
    <p class="hint">Formato do mod e dos campos: veja <code>README.md</code> do projeto. Tudo é salvo no aparelho.</p></div></div>`;
  }

  // ═════════════════════════ EVENTOS GLOBAIS ═════════════════════════
  function copyText(t) { if (N && N.copy) N.copy(t); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast('Copiado'), () => modal(`<p>Copie manualmente:</p><textarea readonly style="min-height:160px">${esc(t)}</textarea>`)); else modal(`<textarea readonly style="min-height:160px">${esc(t)}</textarea>`); }
  function askPaste(title, cb) {
    ui.pasteCb = cb; const pre = N && N.paste ? N.paste() : '';
    modal(`<h2>${esc(title)}</h2><textarea id="pasteBox" style="min-height:160px" placeholder="Cole o JSON aqui">${esc(pre)}</textarea><div class="row" style="justify-content:center;margin-top:8px"><button class="btn pri" data-act="pok">Importar</button><button class="btn" data-act="mclose">Cancelar</button></div>`);
  }
  function uniqueId(base, list) { let id = slug(base), n = 2; while (list.some(x => x.id === id)) id = slug(base) + '_' + n++; return id; }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-act],[data-go],[data-shop],[data-part]'); if (!t) return;
    if (t.classList.contains('overlay') || (t.dataset.act === 'mclose')) { if (e.target.closest('[data-stop]') && t.dataset.act !== 'mclose') return; closeModal(); return; }
    if (t.dataset.go) return go(t.dataset.go);
    if (t.dataset.shop) { ui.shop = t.dataset.shop; ui.edit = null; return render(); }
    if (t.dataset.part) { ui.tool = ui.tool === t.dataset.part ? null : t.dataset.part; ui.sel = -1; document.querySelectorAll('.pitem').forEach(x => x.classList.toggle('on', x.dataset.part === ui.tool)); return drawBuild(); }
    act(t.dataset.act, t, e);
  });
  document.addEventListener('change', e => { if (ui.screen === 'shop') onShopChange(e.target); });
  function act(a, t) {
    const d = design();
    switch (a) {
      case 'dnew': save.designs.push({ name: 'Novo projeto ' + (save.designs.length + 1), parts: [] }); save.cur = save.designs.length - 1; persist(); ui.sel = -1; return render();
      case 'ddup': save.designs.push({ name: d.name + ' (cópia)', parts: clone(d.parts) }); save.cur = save.designs.length - 1; persist(); return render();
      case 'drename': { const n = prompt('Nome do projeto', d.name); if (n) { d.name = n; persist(); render(); } return; }
      case 'ddel': if (save.designs.length > 1 && confirm('Excluir este projeto?')) { save.designs.splice(save.cur, 1); save.cur = 0; persist(); render(); } else if (save.designs.length <= 1) toast('Mantenha ao menos um projeto'); return;
      case 'dcopy': return copyText(JSON.stringify(d));
      case 'dpaste': return askPaste('Colar projeto', txt => { const o = JSON.parse(txt); if (!o || !Array.isArray(o.parts)) throw new Error('Não é um projeto'); save.designs.push({ name: o.name || 'Importado', parts: o.parts }); save.cur = save.designs.length - 1; persist(); render(); });
      case 'mirror': ui.mirror = !ui.mirror; return render();
      case 'zoom+': B.cell = clamp(B.cell * 1.2, 10, 70); return drawBuild();
      case 'zoom-': B.cell = clamp(B.cell / 1.2, 10, 70); return drawBuild();
      case 'sinc': case 'sdec': { const p = d.parts[ui.sel]; if (!p) return toast('Selecione uma peça'); const order = [99, 0, 1, 2, 3, 4, 5, 6, 7, 8]; let i = order.indexOf(p.stage); if (i < 0) i = 0; i = (i + (a === 'sinc' ? 1 : -1) + order.length) % order.length; p.stage = order[i]; persist(); return drawBuild(); }
      case 'pdel': { if (ui.sel < 0 || !d.parts[ui.sel]) return toast('Selecione uma peça'); d.parts.splice(ui.sel, 1); ui.sel = -1; persist(); return drawBuild(); }
      case 'launch': { const errs = Sim.validateDesign(bw, d); if (errs.length) return toast(errs[0]); F = null; return go('flight'); }
      // voo
      case 'map': F.map = !F.map; return;
      case 'sas': { const v = F.w.active; if (v) v.sas = SAS[(SAS.indexOf(v.sas) + 1) % SAS.length]; return; }
      case 'wup': F.warpI = Math.min(warpLevels().length - 1, F.warpI + 1); return;
      case 'wdn': F.warpI = Math.max(0, F.warpI - 1); return;
      case 'w1': F.warpI = 0; return;
      case 'fz+': if (F.map) F.mz /= 1.4; else F.zoom /= 1.4; return;
      case 'fz-': if (F.map) F.mz *= 1.4; else F.zoom *= 1.4; return;
      case 'stage': return fireStage();
      case 'tmax': if (F.w.active) F.w.active.throttle = 1; return;
      case 'tcut': if (F.w.active) F.w.active.throttle = 0; return;
      case 'ves': { const live = F.w.vessels.filter(x => !x.dead); if (live.length < 2) return toast('Só há uma nave'); const i = live.indexOf(F.w.active); F.w.active = live[(i + 1) % live.length]; toast('Controlando: ' + F.w.active.name); return; }
      case 'retry': F = null; closeModal(); return go('flight');
      case 'tobuild': F = null; closeModal(); return go('build');
      // oficina
      case 'eopen': ui.edit = { kind: ui.shop, id: t.dataset.id }; return render();
      case 'edone': ui.edit = null; return render();
      case 'enew': { const kind = ui.shop, list = cfg[kind], base = clone(list[list.length - 1]); base.id = uniqueId((base.name || base.id) + ' novo', list); base.name = (base.name || '') + ' (novo)'; if (kind === 'bodies') base.parent = base.parent || cfg.bodies[0].id; userMod()[kind].push(base); persist(); rebuild(); ui.edit = { kind, id: base.id }; return render(); }
      case 'addfield': { const k = prompt('Nome do campo (ex.: cdMul, genW, torque, atmo.height)'); if (!k) return; const raw = prompt('Valor (JSON: número, "texto", true…)', '0'); if (raw == null) return; let val; try { val = JSON.parse(raw); } catch (e) { return toast('JSON inválido'); } setPath(overrideOf(ui.edit.kind, ui.edit.id), k, val); persist(); rebuild(); return render(); }
      case 'restore': { const u = userMod(), k = ui.edit.kind, base = D[k].find(x => x.id === ui.edit.id); if (!base) { if (confirm('Item criado por você: excluir?')) { u[k] = u[k].filter(x => x.id !== ui.edit.id); ui.edit = null; } } else u[k] = u[k].filter(x => x.id !== ui.edit.id); persist(); rebuild(); return render(); }
      case 'resetphys': userMod().settings = {}; persist(); rebuild(); return render();
      case 'mcopy': return copyText(JSON.stringify(save.mods[+t.dataset.i], null, 1));
      case 'mdel': if (confirm('Excluir este mod?')) { save.mods.splice(+t.dataset.i, 1); persist(); rebuild(); render(); } return;
      case 'mimport': return askPaste('Importar mod', txt => { const o = JSON.parse(txt); if (!isObj(o)) throw new Error('JSON deve ser um objeto'); o.id = 'mod_' + Date.now().toString(36); o.enabled = true; o.name = o.name || 'Mod importado'; save.mods.push(o); persist(); rebuild(); render(); toast('Mod importado'); });
      case 'pok': { const txt = ($('#pasteBox') || {}).value || ''; try { ui.pasteCb(txt); closeModal(); } catch (e) { toast('Falhou: ' + e.message); } return; }
      case 'scrsave': userMod().script = $('#scr').value; persist(); rebuild(); return toast('Script salvo (vale no próximo voo)');
    }
  }
  window.onBack = () => { if (ui.modal) { closeModal(); return true; } if (ui.screen !== 'build') { go('build'); return true; } return false; };
  window.onPauseApp = () => { if (F) F.paused = true; };
  window.addEventListener('resize', () => { if (ui.screen === 'build') drawBuild(); });
  window.__dev = { get F() { return F; }, get save() { return save; }, get cfg() { return cfg; }, go, Sim, ui, rebuild, act };

  rebuild(); renderNav(); render();
})();
