/* Orbitforge — interface: montagem, voo, mapa e Oficina (personalização). */
(function () {
  'use strict';
  const D = window.OF_DEFAULTS, Sim = window.OFSim;
  const $ = (s, r = document) => r.querySelector(s);
  // Vibração (feedback tátil): estágio, pouso, explosão, conquista. Desligável em Ajuda; sem efeito onde o aparelho não vibra.
  const BUZZ = { stage: 25, land: 35, boom: [60, 40, 180], chime: 20 };
  function buzz(n) { try { if (save && save.vib === false) return; const p = BUZZ[n]; if (p && navigator.vibrate) navigator.vibrate(p); } catch (e) { } }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = Sim.clone, clamp = Sim.clamp;
  const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
  const N = window.Android || null;
  const WR = window.OFWorlds, W0 = WR ? WR.active() : { id: 'w1' };
  const KEY = WR ? WR.keyFor(W0.id) : 'orbitforge.v1';
  const fix = (x, d) => { const t = (+x).toFixed(d || 0); return /^-0(\.0*)?$/.test(t) ? t.slice(1) : t; }; // sem "-0" na tela
  const fmtD = m => { const a = Math.abs(m); return a >= 1e7 ? fix(m / 1e6, 1) + ' Mm' : a >= 1e4 ? fix(m / 1e3, 1) + ' km' : a >= 1000 ? fix(m / 1e3, 2) + ' km' : fix(m, 0) + ' m'; };
  const fmtT = s => { s = Math.floor(s); const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (d ? d + 'd ' : '') + (h || d ? h + 'h ' : '') + (m || h || d ? m + 'm ' : '') + x + 's'; };
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2600); }

  // ───────────── dados salvos ─────────────
  function userMod() { let m = save.mods.find(x => x.id === 'user'); if (!m) { m = { id: 'user', name: 'Minhas alterações', enabled: true, settings: {}, bodies: [], parts: [], script: '' }; save.mods.unshift(m); } m.settings = m.settings || {}; m.bodies = m.bodies || []; m.parts = m.parts || []; return m; }
  const SAVE_VER = 3; let loadNote = '';
  /** migrações em ordem: cada passo leva a versão n para n+1 (o arquivo sem versão é a 1) */
  function migrate(s) {
    let v = s.ver || 1;
    if (v < 2) { if (!s.alien || typeof s.alien !== 'object') s.alien = {}; v = 2; } // 1→2: itens alienígenas e Joaquim
    if (v < 3) { if (Array.isArray(s.designs)) for (const d of s.designs) Sim.shieldFix(d); v = 3; } // 2→3: escudo térmico com ¼ de célula: o que estava em cima desce ¾
    s.ver = v; return s;
  }
  function validate(s) {
    if (!s || typeof s !== 'object' || !Array.isArray(s.designs) || !s.designs.length) return null;
    s = migrate(s);
    s.designs = s.designs.filter(d => d && Array.isArray(d.parts)); if (!s.designs.length) return null;
    s.designs.forEach(d => { d.name = String(d.name || 'Projeto'); d.parts = d.parts.filter(p => p && typeof p.pid === 'string' && isFinite(p.x) && isFinite(p.y)); });
    if (!Array.isArray(s.mods)) s.mods = []; s.mods = s.mods.filter(m => m && typeof m === 'object');
    if (!(s.cur >= 0 && s.cur < s.designs.length)) s.cur = 0; if (!isObj(s.missions)) s.missions = {}; if (!isObj(s.eva)) s.eva = {}; if (!isFinite(s.funds)) s.funds = 60000;
    return s;
  }
  function load() {
    let raw = null; try { raw = localStorage.getItem(KEY); } catch (e) { loadNote = 'Armazenamento indisponível: o progresso não será salvo neste aparelho'; }
    if (raw) { try { const s = validate(JSON.parse(raw)); if (s) return s; } catch (e) { } }
    let bak = null; try { bak = localStorage.getItem(KEY + '.bak'); } catch (e) { }
    if (bak) { try { const s = validate(JSON.parse(bak)); if (s) { loadNote = 'O salvamento estava danificado: voltamos ao salvamento anterior'; return s; } } catch (e) { } }
    if (raw) { // guarda o texto danificado antes de recomeçar (o próximo salvamento sobrescreveria a chave principal); só a primeira cópia, para não trocar o original por outra versão já ruim
      let kept = false; try { const ck = KEY + '.corrompido'; if (localStorage.getItem(ck) == null) localStorage.setItem(ck, raw); kept = localStorage.getItem(ck) != null; } catch (e) { }
      loadNote = kept ? 'O salvamento estava danificado e não pôde ser recuperado: começando do zero (cópia guardada)' : 'O salvamento estava danificado e não pôde ser recuperado: começando do zero';
    }
    return { designs: clone(D.designs), mods: [], cur: 0, ver: SAVE_VER };
  }
  let save = load(); userMod(); save.missions = save.missions || {}; if (save.funds == null) save.funds = 40000; if (!save.alien || typeof save.alien !== 'object') save.alien = {}; { const A = save.alien; if (!A.owned || typeof A.owned !== 'object') A.owned = {}; A.joaquim = !!A.joaquim; A.rocks = +A.rocks || 0; A.pending = +A.pending || 0; A.met = !!A.met; } if (!save.mode) save.mode = 'career';
  /* mundo recém-criado no menu: aplica modo (sandbox/carreira/difícil) uma única vez */
  save.wid = W0.id;
  if (WR && W0.fresh) { save.mode = W0.mode === 'sandbox' ? 'free' : 'career'; save.hard = !!W0.hard; if (W0.id !== 'w1') save.tour = 1; WR.markInit(W0.id); persist(); }
  save.hard = !!save.hard && save.mode !== 'free'; /* difícil é sempre carreira */
  /** gerador com semente (mulberry32) para sorteios de jogo; o estado vai no salvamento, então recarregar não re-sorteia */
  function rnd() { let t = save.rs = ((save.rs == null ? (Date.now() >>> 0) : save.rs) + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  function persist() {
    save.ver = SAVE_VER; let txt; try { txt = JSON.stringify(save); } catch (e) { return; }
    try { const prev = localStorage.getItem(KEY); if (prev && prev !== txt) { let okp = false; try { okp = !!validate(JSON.parse(prev)); } catch (e2) { } if (okp) localStorage.setItem(KEY + '.bak', prev); } localStorage.setItem(KEY, txt); persist.fail = 0; }
    catch (e) { persist.fail = (persist.fail || 0) + 1; const t = Date.now(); if (t - (persist.warn || 0) > 20000) { persist.warn = t; setTimeout(() => toast('Não foi possível salvar o progresso (armazenamento cheio ou bloqueado)'), 300); } }
  }
  let cfg, bw;
  function rebuild() { cfg = Sim.buildConfig(D, save.mods, { scale: save.hard ? HARD_K : 1 }); cfg.settings.commsRequired = career() && cfg.settings.commsMode !== false; bw = Sim.makeWorld(cfg); if (cfg.settings.theme) applyTheme(cfg.settings.theme); }
  function applyTheme(t) { const r = document.documentElement.style; if (t.bg) r.setProperty('--bg', t.bg); if (t.ui) r.setProperty('--ui', t.ui); if (t.accent) r.setProperty('--acc', t.accent); if (t.good) r.setProperty('--good', t.good); if (t.bad) r.setProperty('--bad', t.bad); }
  const design = () => save.designs[clamp(save.cur, 0, save.designs.length - 1)];
  const partDef = id => cfg.parts.find(p => p.id === id);

  // ───────────── estado de UI ─────────────
  const ui = { screen: 'build', tool: null, sel: -1, multi: false, ms: [], fine: false, mirror: true, shop: 'parts', edit: null, modal: null };
  const B = { ox: 0, oy: 0, cell: 26, init: false };
  let F = null; // voo
  const imgCache = {};
  function spriteImg(def) { if (!def.sprite) return null; let i = imgCache[def.sprite]; if (!i) { i = imgCache[def.sprite] = new Image(); i.src = def.sprite; } return i.complete && i.naturalWidth ? i : null; }

  // ───────────── desenho de peças (compartilhado) ─────────────
  /** desenha a peça em unidades de metro/célula, origem no canto inferior esquerdo, y para cima */
  function curPaint() { const d = save.designs.length ? design() : null; return d ? (d.paint || { seed: d.name }) : null; }
  /** lado de fixação das peças assimétricas (painel, perna): 'R' quando fica à esquerda do eixo e deve ser espelhada */
  function anchOf(def, x, rk) { if (!(def.type === 'solar' || def.id === 'fin' || (def.id === 'leg' || def.tele))) return undefined; rk = ((rk || 0) % 4 + 4) % 4; const [fw] = fp(def, rk), c = x + fw / 2; return (rk === 0 ? c >= 0 : rk === 2 ? c < 0 : true) ? 'L' : 'R'; }
  /** lado de fixação considerando a inversão manual (fa) das peças de lado automático */
  const anchP = (def, p) => { const a = anchOf(def, p.x, p.rot || 0); return a && p.fa ? (a === 'L' ? 'R' : 'L') : a; };
  function drawPartShape(c, def, w, h) { window.OFGfx.drawPart(c, def, w, h, { img: spriteImg(def), paint: curPaint(), mark: def.type === 'tank' }); }

  // ───────────── gestos (toque, arrastar, pinça) ─────────────
  function gestures(el, h) {
    const ptrs = new Map(); let moved = false, start = null, pd = 0, pm = null, drag = false;
    const rel = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    el.addEventListener('pointerdown', e => {
      el.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); ui.touchPtr = e.pointerType === 'touch';
      if (ptrs.size === 1) { start = [e.clientX, e.clientY]; moved = false; drag = !!(h.dragStart && h.dragStart(...rel(e))); }
      if (ptrs.size === 2) { if (drag && h.dragCancel) h.dragCancel(); drag = false; const a = [...ptrs.values()]; pd = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); pm = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2]; moved = true; }
    });
    el.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId)) return; const old = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 2) { const a = [...ptrs.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), m = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2]; if (pd > 0 && h.zoom) h.zoom(pd / d, m[0], m[1]); if (pm && h.pan) h.pan(m[0] - pm[0], m[1] - pm[1]); pd = d; pm = m; return; }
      if (drag) { if (Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 6) moved = true; h.dragMove(...rel(e), moved); return; }
      if (!moved && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 8) return; moved = true;
      if (h.pan) h.pan(e.clientX - old[0], e.clientY - old[1]);
    });
    const up = e => {
      if (!ptrs.has(e.pointerId)) return;
      if (ptrs.size === 1) { if (drag) h.dragEnd(...rel(e), moved); else if (!moved && h.tap) h.tap(...rel(e)); drag = false; }
      ptrs.delete(e.pointerId); if (ptrs.size < 2) { pd = 0; pm = null; }
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', e => { if (drag && h.dragCancel) h.dragCancel(); drag = false; ptrs.delete(e.pointerId); });
    el.addEventListener('wheel', e => { e.preventDefault(); if (h.zoom) h.zoom(e.deltaY > 0 ? 1.15 : 1 / 1.15, e.offsetX, e.offsetY); }, { passive: false });
  }
  const QDEF = (window.matchMedia && matchMedia('(pointer:coarse)').matches) ? 1.5 : 2; /* celular: resolução de desenho limitada a 1,5x (o toque em 3x custa 4x mais pixels) */
  function fitCanvas(c) { const r = c.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, ui.q || QDEF); const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return d; }

  const IC = {
    pause: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>', play: '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>',
    map: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="5.5" transform="rotate(-25 12 12)"/></svg>',
    slow: '<svg viewBox="0 0 24 24"><path d="M12 6L4 12l8 6zM20 6l-8 6 8 6z"/></svg>', fast: '<svg viewBox="0 0 24 24"><path d="M12 6l8 6-8 6zM4 6l8 6-8 6z"/></svg>',
    max: '<svg viewBox="0 0 24 24"><path d="M5 11l7-6 7 6M5 19l7-6 7 6"/></svg>', cut: '<svg viewBox="0 0 24 24"><path d="M12 4v11M6 11l6 6 6-6M5 20h14"/></svg>',
    maneuver: '<svg viewBox="0 0 24 24"><circle cx="6" cy="18" r="2"/><path d="M8 17c3-1 5-4 6-8M14 9l-3 1m3-1l1 3"/><circle cx="18" cy="5" r="2"/></svg>',
    more: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>',
    rot: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v5h5"/></svg>', mirror: '<svg viewBox="0 0 24 24"><path d="M12 3v18M8 7L3 12l5 5zM16 7l5 5-5 5z"/></svg>', dup: '<svg viewBox="0 0 24 24"><rect x="3" y="8" width="12" height="13" rx="2"/><path d="M9 8V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-4"/><path d="M9 12v5M6.5 14.5h5"/></svg>', dep: '<svg viewBox="0 0 24 24"><path d="M3 20h18"/><path d="M12 20V10"/><path d="M12 10L4 6M12 10l8-4"/><path d="M4 6v5M20 6v5"/></svg>', flipx: '<svg viewBox="0 0 24 24"><path d="M12 3v18" stroke-dasharray="2 2"/><path d="M9 7L3 17h6zM15 7l6 10h-6z"/></svg>', flipy: '<svg viewBox="0 0 24 24"><path d="M3 12h18" stroke-dasharray="2 2"/><path d="M7 9L17 9 12 3zM7 15h10l-5 6z"/></svg>',
    undo: '<svg viewBox="0 0 24 24"><path d="M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 8"/></svg>', redo: '<svg viewBox="0 0 24 24"><path d="M15 7l5 5-5 5M20 12H10a6 6 0 0 0 0 8"/></svg>',
    del: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg>', multi: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="9" height="9" stroke-dasharray="3 2"/><rect x="11" y="11" width="9" height="9"/></svg>',
    stage: '<svg viewBox="0 0 24 24"><path d="M12 3v7M8 6l4-3 4 3M6 14h12v3H6zM8 20h8"/></svg>', center: '<svg viewBox="0 0 24 24"><path d="M12 3v18M3 12h18"/><circle cx="12" cy="12" r="3"/></svg>',
    info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
    sas: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 4v4M12 16v4M4 12h4M16 12h4"/></svg>'
  };
  const ibtn = (act, ic, label, extra) => `<button class="btn ib ${extra || ''}" data-act="${act}" aria-label="${label}" title="${label}">${IC[ic]}</button>`;
  // ── menus suspensos (um botão abre as escolhas) ──
  function syncPop() { const pm = document.querySelector('.popm'); if (!pm || !pm._stay) return; const b = document.querySelector('[data-act=pop_' + pm._key + ']'); if (b) { pm._for = b; b.classList.add('on'); } }
  function closePop() { document.querySelectorAll('.popm').forEach(e => e.remove()); document.querySelectorAll('[data-popbtn].on').forEach(e => e.classList.remove('on')); }
  function popMenu(btn, items, key) {
    const had = document.querySelector('.popm'); const same = had && (had._for === btn || (key && had._key === key)); closePop(); if (same) return;
    const d = document.createElement('div'); d.className = 'popm'; d._for = btn; d._key = key; d._stay = key === 'stg'; /* estágios: fica aberto até tocar no botão de novo */
    d.innerHTML = items.map(i => i.sep ? '<hr>' : `<button class="btn ${i.on ? 'on' : ''}" data-act="${i.act}" ${i.d ? Object.entries(i.d).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ') : ''}>${i.label}</button>`).join('');
    document.body.appendChild(d); btn.classList.add('on');
    const r = btn.getBoundingClientRect(), pw = d.offsetWidth, ph = d.offsetHeight, below = r.top < window.innerHeight / 2;
    d.style.left = Math.max(6, Math.min(window.innerWidth - pw - 6, r.left + r.width / 2 - pw / 2)) + 'px';
    d.style.top = Math.max(6, Math.min(window.innerHeight - ph - 6, below ? r.bottom + 6 : r.top - ph - 6)) + 'px';
  }
  function popItems(key) {
    const v = F && F.w && F.w.active, d = ui.screen === 'build' ? design() : null;
    if (key === 'proj') return (ui2() ? [{ act: 'dana', label: 'Análise do foguete' }] : []).concat([{ act: 'ddup', label: 'Duplicar projeto' }, { act: 'drename', label: 'Renomear' }, { act: 'bpshare', label: 'Compartilhar blueprint' }, { act: 'bpimport', label: 'Importar blueprint' }, { sep: 1 }, { act: 'ddel', label: 'Excluir projeto' }]);
    if (key === 'stg') return [{ act: 'sdec', label: 'Estágio da peça −' }, { act: 'sinc', label: 'Estágio da peça +' }, { act: 'dauto', label: 'Estágios automáticos' }];
    if (key === 'man') return [{ act: 'node', label: F && F.node ? 'Remover nó de manobra' : 'Criar nó de manobra' }, { act: 'sasnode', label: 'Seguir a manobra (piloto)' }, { sep: 1 }, { act: 'wnd', label: 'Avançar até o nó' }, { act: 'wap', label: 'Avançar até o apoastro' }, { act: 'wpe', label: 'Avançar até o periastro' }];
    if (key === 'sas') return SAS.filter(m => (m !== 'target' || (v && Sim.nearestVessel(F.w, v, 5000))) && (m !== 'node' || F.node)).map(m => ({ act: 'sasset', label: SASN[m], on: v && v.sas === m, d: { m } }));
    if (key === 'fmore') return [{ act: 'ves', label: 'Trocar de nave' }, { act: 'fleet', label: 'Frota' }, { act: 'path', label: F && F.showPath === false ? 'Mostrar trajetória' : 'Ocultar trajetória' }, { act: 'snd', label: window.OFAudio && OFAudio.isMuted() ? 'Ligar som' : 'Desligar som' }, { act: 'ctlmore', label: 'Mais dados na tela' }].concat(hudLean() ? [{ sep: 1 }].concat(popItems('man')) : []);
    if (key === 'bmore') return [{ act: 'dpaint', label: 'Pintura' }, { act: 'xray', label: save.xray !== false ? 'Visão interior: ligada' : 'Visão interior: desligada' }, { act: 'nfine', label: ui.fine ? 'Passo ½: ligado' : 'Passo ½: desligado' }, { act: 'ncen', label: 'Centralizar no eixo' }].concat(ui.multi ? [{ sep: 1 }, { act: 'mall', label: 'Selecionar todas' }, { act: 'mnone', label: 'Limpar seleção' }] : []);
    return [];
  }
  // ───────────── navegação ─────────────
  function renderNav() { try { applyInfoVis(); } catch (e) { } document.body.classList.toggle('hudlimpa', hudLean() && ui.screen === 'flight');
    const items = [['menu', '☰']].concat([['build', 'MONTAR'], ['flight', 'VOAR'], ['missions', 'MISSÕES']].concat(save.alien && save.alien.joaquim ? [['joaquim', 'JOAQUIM']] : [], (career() ? [] : [['shop', 'OFICINA']])));
    $('#nav').innerHTML = items.map(([k, n]) => `<button data-go="${k}" class="${ui.screen === k ? 'on' : ''}"${k === 'menu' ? ' aria-label="Menu inicial" title="Menu inicial"' : ''}>${n}</button>`).join('');
  }
  function applyInfoVis() { document.body.classList.toggle('nobinfo', !!(save.hide && save.hide.b)); document.body.classList.toggle('nohud', !!(save.hide && save.hide.f)); if (F) F.hideInfo = !!(save.hide && save.hide.f); }
  function go(s) {
    if (window.OFAstro && OFAstro.on) { OFAstro.stop(); if (F && F._zoom0) { F.zoom = F._zoom0; F._zoom0 = 0; } }
    { const gf = document.getElementById('gfaint'); if (gf) gf.style.opacity = '0'; } // véu do desmaio por G não fica fora do voo
    if (s === 'menu') { if (F && ui.screen === 'flight' && !F.over) { F.paused = true; saveFlight(); } if (window.OFMenu) OFMenu.show('main'); return; }
    if (s === 'shop' && career()) { toast('A Oficina só existe no Modo Livre'); s = 'build'; }
    if (s === 'flight' && !F) { if (savedFlight()) { if (!resumeFlight() && !startFlight()) return; } else if (!startFlight()) return; } // aba VOAR com voo salvo: retoma (não cria um voo novo por cima do satélite)
    ui.screen = s; ui.modal = null; ui.helpModal = false; document.body.classList.remove('inmap'); if (s === 'missions' && window.OFNotify && OFNotify.dismiss) OFNotify.dismiss(); applyInfoVis(); renderNav(); render();
  }
  function render() { setTimeout(syncPop, 0);
    const m = $('#main'); stopLoops(); if (window.OFAudio) OFAudio.update({ active: false }); document.body.dataset.scr = ui.screen; if (ui.helpModal) ui.modal = helpModalHtml(); if (ui.screen !== 'flight' || ui.modal) hideCoach();
    if (ui.screen === 'hub') viewHub(m); else if (ui.screen === 'build') viewBuild(m); else if (ui.screen === 'flight') viewFlight(m); else if (ui.screen === 'shop') viewShop(m); else if (ui.screen === 'joaquim') viewJoaquim(m); else if (ui.screen === 'missions') viewMissions(m); else viewHelp(m);
    if (ui2() && /^(missions|shop|joaquim|help)$/.test(ui.screen)) { const T = { missions: 'Missões', shop: 'Oficina', joaquim: 'Joaquim', help: 'Ajuda' }[ui.screen]; m.classList.add('u2pad'); m.insertAdjacentHTML('afterbegin', `<div class="u2hd"><button class="btn ib" data-go="hub" aria-label="Centro espacial" title="Centro espacial">‹</button><b>${T}</b></div>`); } else m.classList.remove('u2pad');
    if (ui.modal) m.insertAdjacentHTML('beforeend', ui.modal);
  }
  function pauseTabs(cur) { return '<div class="row ptabbar" style="justify-content:center;margin-bottom:8px"><button class="btn ' + (cur === 'p' ? 'pri' : '') + '" data-act="ptab" data-t="p">Pausa</button><button class="btn ' + (cur === 'help' ? 'pri' : '') + '" data-act="ptab" data-t="help">Ajuda</button></div>'; }
  function pauseHtml() { return pauseTabs('p') + '<h2>Pausado</h2><p>O voo foi salvo. Toque fora desta caixa para continuar.</p>' + (hudLean() || ui2() ? '<div class="row" style="justify-content:center;margin-bottom:6px">' + (ui2() ? '<button class="btn pri" data-go="hub">Centro espacial</button>' : '') + '<button class="btn" data-go="build">Montar</button><button class="btn" data-go="missions">Missões</button>' + (career() ? '' : '<button class="btn" data-go="shop">Oficina</button>') + '<button class="btn" data-go="menu">Menu inicial</button></div>' : '') + '<div class="row" style="justify-content:center;margin-bottom:6px"><button class="btn" data-act="ui2">' + (ui2() ? 'Interface nova: ligada' : 'Interface nova: desligada') + '</button><button class="btn" data-act="hudmode">Interface: ' + (hudLean() ? 'enxuta (trocar para completa)' : 'completa (trocar para enxuta)') + '</button></div><div class="row" style="justify-content:center"><button class="btn pri" data-act="mclose">Continuar</button><button class="btn" data-act="tel">Telemetria</button><button class="btn" data-act="fleet">Frota</button>'+(canRecall()?'<button class="btn" data-act="recall">Recolher foguete (reembolso total)</button>':'')+(canRecover()?'<button class="btn" data-act="a_recover">'+(career()?'Recuperar foguete (+'+money(recoverValue(F.w.active))+', metade do valor)':'Recuperar foguete')+'</button>':'')+'<button class="btn dng" data-act="endflight">Encerrar voo</button><button class="btn" data-act="clrdeb">Limpar detritos</button><button class="btn" data-act="fexit">Sair (voo salvo)</button><button class="btn dng" data-act="tobuild">Abandonar voo</button></div>'; }
  function helpModalHtml() { return '<div class="overlay" data-act="mclose"><div class="box helpbox" data-stop="1">' + pauseTabs('help') + helpHtml() + '<div class="row" style="justify-content:center;margin-top:10px"><button class="btn pri" data-act="mclose">Continuar</button></div></div></div>'; }
  function hideCoach() { const c = document.getElementById('coach'); if (c) c.classList.remove('show'); }
  let raf = 0;
  function stopLoops() { cancelAnimationFrame(raf); raf = 0; }
  function modal(html) { ui.modal = `<div class="overlay" data-act="mclose"><div class="box" data-stop="1">${html}</div></div>`; $('#main').insertAdjacentHTML('beforeend', ui.modal); const ov = document.querySelectorAll('#main .overlay'), o = ov[ov.length - 1]; if (o) { o.classList.add('enter'); setTimeout(() => o.classList.remove('enter'), 400); } } // anima só ao abrir (redesenhos não repetem)
  /** caixa de texto própria (o WebView do Android não mostra prompt(), então renomear nunca funcionava) */
  function askText(title, val, cb) {
    ui.askCb = cb; modal(`<h2>${esc(title)}</h2><input id="asktxt" class="askin" type="text" maxlength="40" value="${esc(val || '')}" aria-label="${esc(title)}" autocomplete="off"><div class="row" style="justify-content:center;gap:8px;margin-top:10px"><button class="btn" data-act="mclose">Cancelar</button><button class="btn pri" data-act="askok">Salvar</button></div>`);
    setTimeout(() => { const i = $('#asktxt'); if (i) { i.focus(); i.select(); i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); act('askok', i); } }; } }, 60);
  }
  /** confirmação própria: o WebView do Android sem WebChromeClient não mostra confirm() e devolve "não" na hora (excluir projeto não fazia nada) */
  function askYes(title, text, okLabel, cb) {
    ui.askCb = cb; modal(`<h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}<div class="row" style="justify-content:center;gap:8px;margin-top:10px"><button class="btn" data-act="mclose">Cancelar</button><button class="btn pri" data-act="askyes">${esc(okLabel || 'Confirmar')}</button></div>`);
  }
  function closeModal() { ui.helpModal = false; if (F && F.pauseModal) { F.pauseModal = false; F.paused = false; F.last = performance.now(); } ui.modal = null; const o = $('#main .overlay'); if (o) o.remove(); }

  // ═════════════════════════ MONTAGEM ═════════════════════════
  /** centro espacial (interface nova): o foguete aberto em pé na plataforma e os caminhos do jogo em botões grandes */
  function viewHub(m) {
    const done = Object.keys(save.missions || {}).filter(k => save.missions[k]).length, tot = MISSIONS.length, fl = !!(F || savedFlight()), d = design();
    const crew = window.OFCrew ? OFCrew.count() : 0, ok = !Sim.validateDesign(bw, d).length;
    const key = (n, label, sub, attr, cls, led) => `<button class="hkey ${cls || ''}" ${attr}><i class="hk-n">${n}</i><i class="hk-led ${led || ''}"></i><b>${label}</b><small>${sub}</small></button>`;
    m.innerHTML = `<canvas id="hubc"></canvas><canvas id="hubm" aria-hidden="true"></canvas><canvas id="hubg" aria-hidden="true"></canvas><div class="hub-top"><button class="hkey hk-sq" data-go="menu" aria-label="Menu inicial" title="Menu inicial"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button><button class="hub-read" data-go="missions"><span>MISSÕES</span><b>${String(done).padStart(2, '0')}/${tot}</b>${career() ? `<span>FUNDOS</span><b>${money(save.funds)}</b>` : ''}</button></div>
      <div class="hub-con"><div class="hc-st"><i class="hk-led ${ok ? 'g' : 'a'}"></i><span>PLATAFORMA 1</span><b>${esc(d.name)}</b><em>${ok ? 'PRONTO' : 'INCOMPLETO'}</em></div>
      <div class="hc-grid">${key('01', 'Montar', 'Hangar de montagem', 'data-go="build"', 'pri wide', 'g')}${key('02', fl ? 'Retomar voo' : 'Voo', fl ? 'Voo em andamento' : 'Nenhum em andamento', 'data-act="hubres"', fl ? '' : 'off', fl ? 'a' : '')}${key('03', 'Missões', done + '/' + tot + ' concluídas', 'data-go="missions"', '', '')}${key('04', 'Tripulação', crew ? crew + (crew > 1 ? ' astronautas' : ' astronauta') : 'Contratar', 'data-act="hubcrew"', '', '')}${career() ? '' : key('05', 'Oficina', 'Mods e ajustes', 'data-go="shop"', '', '')}</div></div>`;
    const ks = m.querySelectorAll('.hc-grid .hkey:not(.wide)'); if (ks.length % 2) ks[ks.length - 1].classList.add('wide'); // tecla sozinha ocupa a linha
    drawHub();
  }
  // Nuvens realistas: ruído fractal + luz do sol calculada pela densidade (sombra própria), geradas uma vez e guardadas.
  // ── fundo do centro espacial: a Terra vista do espaço (mesma textura do jogo, em alta resolução), nuvens girando em volta e a Luna em órbita ──
  const HUBE = { size: 0, surf: null, sjob: null, cm: null, cjob: null, raf: 0, last: 0, cc: null, map: null, sh: null, shk: '' };
  /** superfície sem nuvens no tamanho da tela + mapa de nuvens: feitos em fatias de ~12 ms (a tela não trava); até ficarem prontos vale a textura pequena com nuvens paradas */
  function hubEarthPrep(b, px) {
    const S = Math.max(288, Math.min(1600, Math.ceil(px / 32) * 32));
    if (HUBE.size !== S) { HUBE.size = S; HUBE.surf = null; HUBE.sjob = null; }
    if (!window.OFGfx || !OFGfx.texJob) return;
    const run = (job, done) => { const tick = () => { if (!job.alive) return; if (job.step(12)) done(); else setTimeout(tick, 4); }; job.alive = true; setTimeout(tick, 30); };
    if (!HUBE.surf && !HUBE.sjob) { const job = HUBE.sjob = OFGfx.texJob(b, S, { noClouds: true }); if (job) run(job, () => { if (HUBE.sjob !== job) return; HUBE.surf = job.cv; HUBE.sjob = null; }); }
    if (!HUBE.cm && !HUBE.cjob && OFGfx.cloudJob) { const job = HUBE.cjob = OFGfx.cloudJob(b, 768, 384, 6); run(job, () => { HUBE.cm = job; HUBE.cjob = null; }); }
  }
  /** camada de nuvens já na orientação da tela: cada pixel sabe latitude/longitude (eixo inclinado) e a cor que a sombra da Terra dá à nuvem ali; no quadro só muda a opacidade */
  function hubClouds(C, rot, R) {
    const cm = HUBE.cm; if (!cm) return null;
    if (!HUBE.cc || HUBE.cc.width !== C || HUBE.ccR !== R) { const cv = document.createElement('canvas'); cv.width = cv.height = C; HUBE.cc = cv; HUBE.ccR = R; HUBE.img = cv.getContext('2d').createImageData(C, C); HUBE.px = new Uint32Array(HUBE.img.data.buffer);
      const sh = hubShade(R, C / (2 * R)).getContext('2d').getImageData(0, 0, C, C).data; // sombra na mesma resolução: nuvem sob a sombra = branco misturado à cor da sombra
      const n = C * C, row = new Int32Array(n), lon = new Float32Array(n), ed = new Float32Array(n), rgb = new Uint32Array(n), co = Math.cos(-TILT), si = Math.sin(-TILT);
      for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const k = y * C + x, us = (x + 0.5) / C * 2 - 1, vs = (y + 0.5) / C * 2 - 1, rr = us * us + vs * vs; if (rr >= 1) { row[k] = -1; continue; }
        const u = us * co - vs * si, v = us * si + vs * co, z = Math.sqrt(1 - rr), j = Math.min(cm.LH - 1, Math.max(0, Math.floor((v + 1) / 2 * cm.LH))); row[k] = j * cm.LW; let lo = Math.atan2(u, z) / (Math.PI * 2) * cm.LW; if (lo < 0) lo += cm.LW; lon[k] = lo;
        const r1 = Math.sqrt(rr); ed[k] = r1 > 0.985 ? Math.max(0, (1 - r1) / 0.015) : 1;
        const o = k * 4, sa = sh[o + 3] / 255, mix = ch => Math.round(sa > 0 ? sh[o + ch] * sa + 255 * (1 - sa) : 255); rgb[k] = (mix(2) << 16 | mix(1) << 8 | mix(0)) >>> 0; }
      HUBE.map = { row, lon, ed, rgb }; }
    const { row, lon, ed, rgb } = HUBE.map, M = cm.M, LW = cm.LW, P = HUBE.px, off = ((rot % LW) + LW) % LW;
    for (let k = 0; k < P.length; k++) { const r = row[k]; if (r < 0) { P[k] = 0; continue; } let f = lon[k] + off; if (f >= LW) f -= LW; const i0 = f | 0, fr = f - i0, i1 = i0 + 1 === LW ? 0 : i0 + 1;
      const a = (M[r + i0] * (1 - fr) + M[r + i1] * fr) * ed[k]; P[k] = a > 0.004 ? (((a * 255) | 0) << 24 | rgb[k]) >>> 0 : 0; }
    HUBE.cc.getContext('2d').putImageData(HUBE.img, 0, 0); return HUBE.cc;
  }
  /** superfície + sombra + fio de luz num canvas só (refeito só quando muda o tamanho ou fica pronta a textura nítida) */
  function hubBase(G, tex, anim) {
    const k = G.R + '@' + G.dpr + (anim ? 'a' : 's'); if (HUBE.bk === k && HUBE.base) return HUBE.base; HUBE.bk = k;
    const { R, dpr } = G, S = Math.ceil(2 * R * dpr), cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.save(); c.beginPath(); c.arc(R, R, R, 0, 7); c.clip(); c.translate(R, R); c.rotate(TILT); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    if (tex) c.drawImage(tex, -R * 1.002, -R * 1.002, R * 2.004, R * 2.004); else { c.fillStyle = '#1d4c78'; c.fillRect(-R, -R, 2 * R, 2 * R); }
    c.restore(); c.drawImage(hubShade(R, dpr, true), 0, 0, 2 * R, 2 * R);
    const [ux, uy] = SUN; c.strokeStyle = 'rgba(175,220,255,.55)'; c.lineWidth = Math.max(1, R * 0.008); c.beginPath(); const a0 = Math.atan2(uy, ux); c.arc(R, R, R * 0.995, a0 - 1.25, a0 + 1.25); c.stroke();
    return HUBE.base = cv;
  }
  /** fundo parado (desenhado uma vez por tamanho): espaço, estrelas, brilho do Sol e o halo da atmosfera */
  function hubBg(c, W, H, G) {
    let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#03050b'); g.addColorStop(1, '#070c18'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    let sd = 91; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < Math.round(W * H / 1400); i++) { const big = r() < 0.08, x = r() * W, y = r() * H, rr = big ? 1.1 + r() * 0.8 : 0.35 + r() * 0.5, a = 0.25 + r() * 0.65, col = r() < 0.15 ? (r() < 0.5 ? '255,214,170' : '170,200,255') : '255,255,255'; c.fillStyle = 'rgba(' + col + ',' + a + ')'; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); }
    g = c.createRadialGradient(-W * 0.05, -H * 0.02, 0, -W * 0.05, -H * 0.02, Math.max(W, H) * 0.6); g.addColorStop(0, 'rgba(255,236,200,.28)'); g.addColorStop(1, 'rgba(255,236,200,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const { R, cx, cy } = G; g = c.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.16); g.addColorStop(0, 'rgba(120,185,255,.55)'); g.addColorStop(0.35, 'rgba(90,160,255,.18)'); g.addColorStop(1, 'rgba(90,160,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R * 1.16, 0, 7); c.fill();
  }
  const SUN = (() => { const lx = -0.62, ly = -0.55, ln = Math.hypot(lx, ly); return [lx / ln, ly / ln]; })(), TILT = -0.38;
  /** sombra da Terra (borda, brilho do Sol no mar, lado da noite, névoa azul) num quadrado 2R: uma vez por tamanho */
  function hubShade(R, dpr, keep) {
    const k = R + '@' + dpr; if (keep && HUBE.shk === k) return HUBE.sh; const [ux, uy] = SUN, S = Math.ceil(2 * R * dpr), cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'); c.scale(dpr, dpr);
    const cx = R, cy = R; let g;
    c.beginPath(); c.arc(cx, cy, R, 0, 7); c.clip();
    g = c.createRadialGradient(cx, cy, R * 0.55, cx, cy, R); g.addColorStop(0, 'rgba(4,14,32,0)'); g.addColorStop(1, 'rgba(4,14,32,.38)'); c.fillStyle = g; c.fillRect(0, 0, 2 * R, 2 * R);
    g = c.createRadialGradient(cx + ux * R * 0.42, cy + uy * R * 0.42, 0, cx + ux * R * 0.42, cy + uy * R * 0.42, R * 0.45); g.addColorStop(0, 'rgba(255,246,225,.22)'); g.addColorStop(1, 'rgba(255,246,225,0)'); c.fillStyle = g; c.fillRect(0, 0, 2 * R, 2 * R);
    g = c.createLinearGradient(cx + ux * R, cy + uy * R, cx - ux * R, cy - uy * R); g.addColorStop(0, 'rgba(2,5,14,0)'); g.addColorStop(0.52, 'rgba(2,5,14,.04)'); g.addColorStop(0.7, 'rgba(2,5,14,.62)'); g.addColorStop(0.86, 'rgba(2,5,14,.9)'); g.addColorStop(1, 'rgba(2,5,14,.96)'); c.fillStyle = g; c.fillRect(0, 0, 2 * R, 2 * R);
    g = c.createRadialGradient(cx, cy, R * 0.82, cx, cy, R); g.addColorStop(0, 'rgba(110,175,255,0)'); g.addColorStop(1, 'rgba(140,200,255,.42)'); c.fillStyle = g; c.fillRect(0, 0, 2 * R, 2 * R);
    if (keep) { HUBE.shk = k; HUBE.sh = cv; } return cv;
  }
  function drawHub() {
    const cv = $('#hubc'), gc = $('#hubg'), mc = $('#hubm'); if (!cv) return; const dpr = Math.min(window.devicePixelRatio || 1, ui.q || 2.5), W = cv.clientWidth || 360, H = cv.clientHeight || 640;
    const land = W > H, cr = cv.getBoundingClientRect(), tb = document.querySelector('.hub-top'), cn = document.querySelector('.hub-con');
    const top = tb ? tb.getBoundingClientRect().bottom - cr.top + 14 : 70, bot = !land && cn ? cn.getBoundingClientRect().top - cr.top - 14 : H - 20; // área livre entre a barra de cima e o painel
    const cl = land && cn ? cn.getBoundingClientRect().left - cr.left : W * 0.45; // deitado: o globo fica no espaço à esquerda do painel
    const R = Math.round(land ? Math.max(60, Math.min(H * 0.4, cl * 0.6)) : Math.max(60, Math.min(W * 0.44, (bot - top) * 0.42))), cx = land ? Math.max(R * 0.55, cl / 2 - 6) : W * 0.5, cy = land ? H * 0.56 : (top + bot) / 2;
    const b = (cfg.bodies || []).find(q => q.id === 'terra') || bw.bodies[bw.rootId]; if (b) hubEarthPrep(b, 2 * R * dpr);
    const G = HUBE.geo = { cv, gc, mc, dpr, W, H, R, cx, cy, land, b, lb: (cfg.bodies || []).find(q => q.id === 'luna'), anim: false };
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); hubBg(c, W, H, G);
    if (gc) { const S = Math.ceil(2 * R * dpr); gc.width = gc.height = S; Object.assign(gc.style, { position: 'absolute', left: (cx - R) + 'px', top: (cy - R) + 'px', width: 2 * R + 'px', height: 2 * R + 'px', pointerEvents: 'none' }); }
    if (mc) { const mr = R * 0.115, S = Math.ceil(2 * mr * dpr); mc.width = mc.height = S; Object.assign(mc.style, { position: 'absolute', left: 0, top: 0, width: 2 * mr + 'px', height: 2 * mr + 'px', pointerEvents: 'none', willChange: 'transform' }); G.mr = mr; hubMoonPaint(mc, mr, dpr, G.lb); }
    const still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), T = now => still ? 9000 : now; // aparelho com "reduzir movimento": cena parada
    hubGlobe(T(performance.now())); hubMoon(T(performance.now()));
    if (!HUBE.raf) { const loop = now0 => { HUBE.raf = 0; const now = T(now0); const c2 = $('#hubc'); if (!c2 || ui.screen !== 'hub' || !HUBE.geo || HUBE.geo.cv !== c2) return; hubMoon(now); if ((!still && now0 - HUBE.last > 200) || (!HUBE.geo.anim && HUBE.surf && HUBE.cm)) { HUBE.last = now0; hubGlobe(now); } HUBE.raf = requestAnimationFrame(loop); }; HUBE.raf = requestAnimationFrame(loop); }
  }
  /** globo: superfície fixa + nuvens girando em volta do eixo inclinado (1 volta a cada ~6 min) + sombra; redesenhado ~5 vezes por segundo */
  function hubGlobe(now) {
    const G = HUBE.geo; if (!G || !G.gc) return; const { gc, dpr, R, b } = G, c = gc.getContext('2d'), t = now / 1000, anim = !!(HUBE.surf && HUBE.cm); G.anim = anim;
    const tex = anim ? HUBE.surf : (b && window.OFGfx && OFGfx.planetTex(b));
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, gc.width, gc.height); c.drawImage(hubBase(G, tex, anim), 0, 0);
    if (anim) { const C = Math.max(200, Math.min(400, Math.round(R * dpr * 0.75))), ccv = hubClouds(C, t * HUBE.cm.LW / 360, R); if (ccv) { c.imageSmoothingEnabled = true; c.drawImage(ccv, 0, 0, gc.width, gc.height); } }
  }
  function hubMoonPaint(mc, mr, dpr, lb) { // a Luna é desenhada uma vez (o Sol não muda de lugar); no quadro ela só é deslocada
    const c = mc.getContext('2d'), lt = lb && window.OFGfx && OFGfx.planetTex(lb), [ux, uy] = SUN; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, 2 * mr, 2 * mr); if (!lt) return;
    c.save(); c.beginPath(); c.arc(mr, mr, mr, 0, 7); c.clip(); c.drawImage(lt, 0, 0, 2 * mr, 2 * mr);
    const g = c.createLinearGradient(mr + ux * mr, mr + uy * mr, mr - ux * mr, mr - uy * mr); g.addColorStop(0.45, 'rgba(2,5,14,0)'); g.addColorStop(0.8, 'rgba(2,5,14,.85)'); g.addColorStop(1, 'rgba(2,5,14,.95)'); c.fillStyle = g; c.fillRect(0, 0, 2 * mr, 2 * mr); c.restore();
  }
  /** Luna em órbita inclinada na diagonal da área livre (uma volta a cada 80 s): na metade de cima passa atrás da Terra, na de baixo na frente */
  function hubMoon(now) {
    const G = HUBE.geo; if (!G || !G.mc || !G.mr) return; const { mc, W, R, cx, cy, land, mr } = G, th = now / 1000 * Math.PI * 2 / 80 + 2.2;
    const ot = land ? -0.35 : -0.6, oa = Math.max(R * 1.08, Math.min(R * 1.5, ((land ? cx : W / 2) - mr - 6) / Math.cos(ot))), ob = R * 0.3, // a órbita não sai da tela
      ox = Math.cos(th) * oa, oy = Math.sin(th) * ob, depth = Math.sin(th);
    const x = cx + ox * Math.cos(ot) - oy * Math.sin(ot), y = cy + ox * Math.sin(ot) + oy * Math.cos(ot), sc = (1 + 0.15 * depth) / 1.15;
    mc.style.transform = `translate(${(x - mr).toFixed(1)}px,${(y - mr).toFixed(1)}px) scale(${sc.toFixed(3)})`; mc.style.zIndex = depth < 0 ? 0 : 1; if (G.gc) G.gc.style.zIndex = depth < 0 ? 1 : 0;
  }
  function viewBuild(m) {
    const _ps = { i: (document.querySelector('.pitems') || {}).scrollLeft || 0, t: (document.querySelector('.ptabs') || {}).scrollLeft || 0, reset: ui.palReset }; ui.palReset = false;
    const d = design(), valid = Sim.validateDesign(bw, d);
    m.innerHTML = `<canvas id="bc"></canvas>
      <div class="toolbar">${ui2() ? `<button class="btn ib" data-go="hub" aria-label="Centro espacial" title="Centro espacial"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button><button class="btn u2name" data-act="drename" title="Renomear">${esc(d.name)} ✎</button><button class="btn" data-act="dlist">Salvos (${save.designs.length})</button><button class="btn" data-act="dnew">Novo</button><button class="btn ib sm" data-act="pop_proj" data-popbtn="1" aria-label="Projeto" title="Projeto">${IC.more}</button></div><div class="toolbar" style="display:none">` : ''}
        <select id="dsel" style="width:auto;max-width:46%">${save.designs.map((x, i) => `<option value="${i}" ${i === save.cur ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
        <button class="btn" data-act="dnew">Novo</button><button class="btn" data-act="dana">Análise</button><button class="btn ib sm" data-act="pop_proj" data-popbtn="1" aria-label="Projeto" title="Projeto">${IC.more}</button><button class="btn ib sm ${save.hide && save.hide.b ? '' : 'on'}" data-act="infob" aria-label="Mostrar ou ocultar informações" title="Informações">${IC.info}</button>
      </div>
      ${ui2() ? '<button class="u2read" id="u2read" data-act="u2det" aria-label="Detalhes do foguete"></button>' : ''}<div class="panel binfo" id="binfo" style="left:6px;top:50px;font-size:12px"></div>
      ${ui2() ? `<div class="u2rail${ui.railOpen ? ' open' : ''}"><div class="rail-a">${ibtn('mirror', 'mirror', 'Espelho', ui.mirror ? 'on' : '')}${ibtn('undo', 'undo', 'Desfazer')}${ibtn('redo', 'redo', 'Refazer')}<button class="btn ib rail-x" data-act="railx" aria-label="Mais ferramentas" title="Mais ferramentas">${ui.railOpen ? '›' : '‹'}</button></div>
        <div class="rail-s">${ibtn('rot', 'rot', 'Girar')}${ibtn('dup', 'dup', 'Duplicar peça')}${ibtn('flipx', 'flipx', 'Inverter na horizontal')}${ibtn('flipy', 'flipy', 'Inverter na vertical')}<button class="btn ib" data-act="nu" aria-label="Subir">▲</button><button class="btn ib" data-act="nd" aria-label="Descer">▼</button><button class="btn ib" data-act="nl" aria-label="Esquerda">◀</button><button class="btn ib" data-act="nr" aria-label="Direita">▶</button>${ibtn('pdel', 'del', 'Remover', 'dng')}</div>
        <div class="rail-b">${ibtn('multi', 'multi', ui.multi ? 'Selecionar vários (' + ui.ms.length + ')' : 'Selecionar vários', ui.multi ? 'on' : '')}<button class="btn ib" data-act="pop_stg" data-popbtn="1" aria-label="Estágios" title="Estágios">${IC.stage}</button>${ibtn('dep', 'dep', ui.dep ? 'Recolher painéis e pernas' : 'Abrir painéis e pernas', ui.dep ? 'on' : '')}<button class="btn ib" data-act="psep" aria-label="Força de separação da porta" title="Força de separação da porta">⇅</button><button class="btn ib" data-act="pop_bmore" data-popbtn="1" aria-label="Mais" title="Mais">${IC.more}</button></div></div><div style="display:none">` : ''}<div class="panel tpanel" style="right:6px;top:50px;bottom:112px;overflow-y:auto;display:flex;flex-direction:column;gap:6px">
        <div class="ibar">${ibtn('rot', 'rot', 'Girar')}${ibtn('mirror', 'mirror', 'Espelho', ui.mirror ? 'on' : '')}${ibtn('dep', 'dep', ui.dep ? 'Recolher painéis e pernas' : 'Abrir painéis e pernas', ui.dep ? 'on' : '')}${ibtn('flipx', 'flipx', 'Inverter na horizontal')}${ibtn('flipy', 'flipy', 'Inverter na vertical')}${ibtn('undo', 'undo', 'Desfazer')}${ibtn('redo', 'redo', 'Refazer')}</div>
        <div class="ibar">${ibtn('multi', 'multi', ui.multi ? 'Selecionar vários (' + ui.ms.length + ')' : 'Selecionar vários', ui.multi ? 'on' : '')}<button class="btn ib" data-act="pop_stg" data-popbtn="1" aria-label="Estágios" title="Estágios">${IC.stage}</button>${ibtn('dup', 'dup', 'Duplicar peça')}<button class="btn ib" data-act="psep" aria-label="Força de separação da porta" title="Força de separação da porta">⇅</button>${ibtn('pdel', 'del', 'Remover', 'dng')}<button class="btn ib" data-act="pop_bmore" data-popbtn="1" aria-label="Mais" title="Mais">${IC.more}</button></div>
        <div class="nudge"><button class="btn" data-act="nu" aria-label="Subir">▲</button><button class="btn" data-act="nl" aria-label="Esquerda">◀</button><button class="btn" data-act="nd" aria-label="Descer">▼</button><button class="btn" data-act="nr" aria-label="Direita">▶</button></div>
      </div>
      ${ui2() ? '</div>' : ''}
      ${ui2() ? `<button class="hkey pri u2launch" data-act="launch" ${valid.length ? 'data-warn="1"' : ''}><i class="hk-n">GO</i><i class="hk-led"></i><b>Lançar</b><small>${valid.length ? 'Ver avisos' : 'Plataforma 1'}</small></button>` : `<button class="btn pri" style="position:absolute;left:8px;bottom:110px;padding:12px 18px;font-size:15px" data-act="launch" ${valid.length ? 'data-warn="1"' : ''}>Lançar</button>`}
      <div class="palette" id="pal"></div>`;
    const pal = $('#pal');
    const cat = partCat, cats = PART_CATS.filter(g => g.id === 'all' || cfg.parts.some(p => cat(p) === g.id));
    if (!cats.some(g => g.id === ui.palCat)) ui.palCat = 'all';
    const tabs = document.createElement('div'); tabs.className = 'ptabs'; tabs.setAttribute('role', 'tablist'); const items = document.createElement('div'); items.className = 'pitems'; pal.appendChild(tabs); pal.appendChild(items);
    cats.forEach(g => {
      const n = g.id === 'all' ? cfg.parts.length : cfg.parts.filter(p => cat(p) === g.id).length, b = document.createElement('button');
      b.className = 'ptab' + (ui.palCat === g.id ? ' on' : ''); b.dataset.cat = g.id; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', ui.palCat === g.id ? 'true' : 'false'); b.innerHTML = g.ic + ' <span>' + g.n + '</span><i>' + n + '</i>'; tabs.appendChild(b);
    });
    (ui.palCat === 'all' ? cfg.parts.filter(p => !isLocked(p.id)).concat(cfg.parts.filter(p => isLocked(p.id))) : cfg.parts).forEach(p => {
      if (ui.palCat !== 'all' && cat(p) !== ui.palCat) return;
      const el = document.createElement('div'); el.className = 'pitem' + (ui.tool === p.id ? ' on' : '') + (isLocked(p.id) ? ' locked' : ''); el.dataset.part = p.id;
      const cv = document.createElement('canvas'); cv.width = 168; cv.height = 68; el.appendChild(cv);
      const t = document.createElement('div'); t.textContent = (isLocked(p.id) ? '🔒 ' : '') + p.name; el.appendChild(t); items.appendChild(el);
      const c = cv.getContext('2d'), s = Math.min(140 / p.w, 60 / p.h); c.translate((168 - p.w * s) / 2, 64); c.scale(s, -s); drawPartShape(c, p, p.w, p.h);
    });
    palDrag(items);
    { const on = tabs.querySelector('.ptab.on'); items.scrollLeft = _ps.reset ? 0 : _ps.i; tabs.scrollLeft = _ps.reset && on ? Math.max(0, on.offsetLeft - 48) : _ps.t; }
    const cv = $('#bc');
    if (!B.init) { B.init = true; B.cell = cfg.settings.cellPx || 26; }
    gestures(cv, {
      tap: (x, y) => buildTap(x, y), dragStart: bDragStart, dragMove: bDragMove, dragEnd: bDragEnd, dragCancel: () => { B.ghost = null; B.drag = null; B.mdrag = null; B.box = null; drawBuild(); }, pan: (dx, dy) => { B.ox += dx * dpr(); B.oy += dy * dpr(); drawBuild(); },
      zoom: (k, x, y) => { const d0 = dpr(), nc = clamp(B.cell / k, 4, 70); const f = nc / B.cell; B.ox = x * d0 - (x * d0 - B.ox) * f; B.oy = y * d0 - (y * d0 - B.oy) * f; B.cell = nc; drawBuild(); }
    });
    $('#dsel').onchange = e => { save.cur = +e.target.value; persist(); ui.sel = -1; B.placed = false; render(); };
    const place = (tries) => { if (!cv.isConnected) return; fitCanvas(cv); if (cv.width < 50) return tries > 0 ? requestAnimationFrame(() => place(tries - 1)) : undefined; /* a tela ainda sem tamanho (vindo do centro espacial): tenta de novo no próximo quadro */ const first = !B.placed || B.fitted !== design(); if (first) { B.placed = true; B.fitted = design(); fitDesign(cv); } drawBuild(); if (first) { fitDesign(cv); drawBuild(); } /* 2º ajuste: o painel de dados só tem altura depois do 1º desenho */ }; requestAnimationFrame(() => place(10));
  }
  function fitDesign(cv) {
    const d = dpr(), H = cv.height / d, W = cv.width / d; let top = 4, lo = 0;
    for (const p of design().parts) { const q = pbox(p); if (q) { top = Math.max(top, p.y + q.h); } }
    const narrow = W < 600, strip = (narrow && H > W) ? (ui2() ? 62 : 146) : 0; let topRes = ui2() ? 96 : 52;
    if (strip) { const bi = document.getElementById('binfo'); if (bi && bi.offsetHeight) topRes = Math.max(52, Math.min(H * 0.34, bi.offsetTop + bi.offsetHeight + 6)); }
    const availH = Math.max(80, H - topRes - 104 - strip);
    B.cell = clamp(availH / (top + 2), 2.5, cfg.settings.cellPx || 26);
    B.ox = (narrow ? (ui2() ? (W - 58) / 2 : W / 2) : (196 + (W - 112)) / 2) * d; B.oy = (H - 104 - strip - 6) * d;
    if (ui2()) { // interface nova: o foguete nasce no meio da área livre (entre a leitura e a paleta, à esquerda do trilho)
      let x0 = 1e9, x1 = -1e9, y1 = 0; for (const p of design().parts) { const q = pbox(p); if (q) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x + q.w); y1 = Math.max(y1, q.y + q.h); } }
      if (x0 > x1) { x0 = -1; x1 = 1; y1 = 4; }
      const cr = cv.getBoundingClientRect(), pe = document.getElementById('pal'), re = document.querySelector('.u2rail .rail-a'), he = document.getElementById('u2read');
      const top = he ? he.getBoundingClientRect().bottom - cr.top + 8 : 96, bot = pe ? pe.getBoundingClientRect().top - cr.top - 8 : H - 110, right = re ? re.getBoundingClientRect().left - cr.left - 8 : W - 58;
      const aw = Math.max(60, right - 8), ah = Math.max(80, bot - top);
      B.cell = clamp(Math.min(ah * 0.86 / Math.max(2, y1), aw * 0.8 / Math.max(2, x1 - x0)), 2.5, cfg.settings.cellPx || 26);
      B.ox = ((8 + right) / 2 - (x0 + x1) / 2 * B.cell) * d; B.oy = ((top + bot) / 2 + y1 / 2 * B.cell) * d;
    }
  }
  const dpr = () => Math.min(window.devicePixelRatio || 1, ui.q || QDEF);
  function cellAt(x, y) { const d = dpr(); return [Math.floor((x * d - B.ox) / (B.cell * d)), Math.floor((B.oy - y * d) / (B.cell * d))]; }
  const hist = new WeakMap();
  const H = d => { let h = hist.get(d); if (!h) hist.set(d, h = { u: [], r: [] }); return h; };
  function pushUndo(d) { const h = H(d); h.u.push(JSON.stringify(d.parts)); if (h.u.length > 80) h.u.shift(); h.r.length = 0; }
  function undoRedo(d, back) { const h = H(d), from = back ? h.u : h.r, to = back ? h.r : h.u; if (!from.length) return false; to.push(JSON.stringify(d.parts)); d.parts = JSON.parse(from.pop()); return true; }
  // ── geometria das peças (com giro) ──
  const fp = (def, rk) => (rk & 1) ? [def.h, def.w] : [def.w, def.h];
  const pbox = p => { const def = partDef(p.pid); if (!def) return null; const [w, h] = fp(def, p.rot || 0); return { def, x: p.x, y: p.y, w, h }; };
  function partAt(d, cx, cy) { for (let i = d.parts.length - 1; i >= 0; i--) { const b = pbox(d.parts[i]); if (b && cx >= b.x && cx < b.x + b.w && cy >= b.y && cy < b.y + b.h) return i; } return -1; }
  /** peça como a simulação a vê (para os lados de fixação, Sim.joinable) */
  const instAt = (def, rk, x, y, fl) => { rk = ((rk || 0) % 4 + 4) % 4; const [w, h] = fp(def, rk); return { def, rotK: rk, fx: fl && fl.fx ? 1 : 0, fy: fl && fl.fy ? 1 : 0, fa: fl && fl.fa ? 1 : 0, gx: x, gy: y, w, h }; };
  /** a peça (def, giro rk, inversões fl) em (x0,y0) fica PRESA a alguma outra? (encostar pelo lado errado não prende: ponta de cone, lateral de antena, curva do escudo…) */
  function joinedAt(d, def, rk, x0, y0, excl, fl) { const a = instAt(def, rk, x0, y0, fl); for (let i = 0; i < d.parts.length; i++) { if (i === excl) continue; const q = d.parts[i], qd = partDef(q.pid); if (qd && Sim.joinable(a, instAt(qd, q.rot || 0, q.x, q.y, q))) return true; } return false; }
  function okAt(d, w, h, x0, y0, excl, def, rk, fl) {
    if (y0 < 0) return false; let touch = true, any = false;
    for (let i = 0; i < d.parts.length; i++) { if (i === excl) continue; const b = pbox(d.parts[i]); if (!b) continue; if (!any) { any = true; touch = false; }
      const ox = Math.min(x0 + w, b.x + b.w) - Math.max(x0, b.x), oy = Math.min(y0 + h, b.y + b.h) - Math.max(y0, b.y);
      if (ox > 0 && oy > 0) return false;
      if ((ox > 0 && (y0 + h === b.y || b.y + b.h === y0)) || (oy > 0 && (x0 + w === b.x || b.x + b.w === x0))) touch = true; }
    if (touch && any && def) return joinedAt(d, def, rk, x0, y0, excl, fl); // encosta, mas só vale se prender
    return touch;
  }
  /** junções verticais entre peças empilhadas: "bad" = salto de largura grande sem peça de transição */
  function seams(d) {
    const bx = d.parts.map(pbox).filter(Boolean), out = [], trans = q => q.def.type === 'aero' || q.def.type === 'fairing' || /^(taper|poly|cone|ogive|trap)$/.test(q.def.shape || '') || q.def.type === 'engine';
    for (const a of bx) for (const b of bx) {
      if (a === b || a.y + a.h !== b.y) continue; const x0 = Math.max(a.x, b.x), x1 = Math.min(a.x + a.w, b.x + b.w); if (x1 <= x0) continue;
      const hi = Math.max(a.w, b.w), lo = Math.min(a.w, b.w), bad = hi / lo >= 2 && !trans(a) && !trans(b) && !(a.def.type === 'decoupler' || b.def.type === 'decoupler');
      out.push({ x0, x1, y: b.y, bad, ra: a.w, rb: b.w });
    }
    return out;
  }
  // ── seleção múltipla / movimento em grupo ──
  const EPS = 1e-6;
  const selList = () => { const d = design(); const l = ui.multi ? ui.ms.filter(i => d.parts[i]) : (ui.sel >= 0 && d.parts[ui.sel] ? [ui.sel] : []); return l; };
  const half = v => Math.round(v * 4) / 4; /* passo de ¼: o escudo térmico tem ¼ de célula de altura */
  function bboxOf(d, list) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const i of list) { const b = pbox(d.parts[i]); if (!b) continue; x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); } return { x0, y0, x1, y1 }; }
  /** a posição proposta (lista de [i,x,y,rot]) cabe? (sem sobrepor peças fora do grupo, sem entrar no chão) */
  function fitsGroup(d, moves) {
    const mv = new Map(moves.map(m => [m[0], m])), boxes = [];
    for (let i = 0; i < d.parts.length; i++) { const p = d.parts[i], def = partDef(p.pid); if (!def) continue; const m = mv.get(i), [w, h] = fp(def, m ? m[3] : (p.rot || 0)); boxes.push({ x: m ? m[1] : p.x, y: m ? m[2] : p.y, w, h, g: !!m }); }
    for (const a of boxes) { if (a.g && a.y < -EPS) return false; }
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const a = boxes[i], b = boxes[j]; if (!a.g && !b.g) continue; if (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > EPS && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > EPS) return false; }
    return true;
  }
  function applyMoves(d, moves, msg) {
    if (!moves.length) return false; if (!fitsGroup(d, moves)) { toast(msg || 'Não cabe: bate em outra peça'); return false; }
    pushUndo(d); for (const [i, x, y, r] of moves) { const p = d.parts[i]; p.x = x; p.y = y; p.rot = r; } persist(); drawBuild(); return true;
  }
  function nudge(dx, dy) {
    const d = design(), l = selList(); if (!l.length) return toast('Selecione uma peça (ou use Vários)'); const s = ui.fine ? 0.5 : 1;
    applyMoves(d, l.map(i => [i, d.parts[i].x + dx * s, d.parts[i].y + dy * s, d.parts[i].rot || 0]));
  }
  function centerSel() {
    const d = design(), l = selList(); if (!l.length) return toast('Selecione uma peça (ou use Vários)'); const b = bboxOf(d, l), dx = half(-(b.x0 + b.x1) / 2) ;
    if (Math.abs(dx) < EPS) return toast('Já está centralizado'); applyMoves(d, l.map(i => [i, d.parts[i].x + dx, d.parts[i].y, d.parts[i].rot || 0]));
  }
  function rotGroup() {
    const d = design(), l = selList(), b = bboxOf(d, l), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, moves = [];
    for (const i of l) { const p = d.parts[i], def = partDef(p.pid), bx = pbox(p), rk = ((p.rot || 0) + 1) % 4, [w, h] = fp(def, rk), rx = bx.x + bx.w / 2 - cx, ry = bx.y + bx.h / 2 - cy, nx = cx - ry, ny = cy + rx; moves.push([i, half(nx - w / 2), half(ny - h / 2), rk]); }
    const ys = Math.min(...moves.map(m => m[2])); if (ys < 0) for (const m of moves) m[2] -= ys; // não afunda no chão
    applyMoves(d, moves, 'Sem espaço para girar o grupo aqui');
  }
  function groupDragEnd(g, x, y) {
    const d = design(), [cx, cy] = cellAt(x, y); let dx = cx - g.c0[0], dy = cy - g.c0[1]; if (ui.fine) { /* passo inteiro no arrasto; ½ nas setas */ }
    if (!dx && !dy) return; applyMoves(d, g.list.map(i => [i, d.parts[i].x + dx, d.parts[i].y + dy, d.parts[i].rot || 0]));
  }
  /** encaixe automático: melhor posição colada nas peças existentes, perto de (cx,cy) */
  function snapFor(def, rk, cx, cy, excl, fl) {
    const d = design(), [w, h] = fp(def, rk); let best = null, bd = 1e9; const seen = new Set();
    const others = d.parts.map((p, i) => i === excl ? null : pbox(p)).filter(Boolean);
    if (!others.length) return cy >= 0 ? [-Math.floor(w / 2), Math.max(0, cy - Math.floor(h / 2))] : [-Math.floor(w / 2), 0];
    const tx = cx + 0.5, ty = cy + 0.5;
    const tryc = (x0, y0, pen) => { const k = x0 + ',' + y0; if (seen.has(k)) return; seen.add(k); if (!okAt(d, w, h, x0, y0, excl, def, rk, fl)) return; const dist = pen + Math.hypot(x0 + w / 2 - tx, y0 + h / 2 - ty); if (dist < bd) { bd = dist; best = [x0, y0]; } };
    for (const q of others) {
      const xs = [[q.x + (q.w - w) / 2, -0.7] /* centro exato (meia célula): paraquedas/antena de 1 célula sobre peça de 2 */, [Math.floor(q.x + (q.w - w) / 2), 0], [Math.ceil(q.x + (q.w - w) / 2), 0.2], [-Math.floor(w / 2), 0.1], [-Math.ceil(w / 2), 0.3], [q.x, 0.8], [q.x + q.w - w, 0.8], [cx - Math.floor(w / 2), 1.6]];
      const ys = [[q.y, 0.4], [q.y + q.h - h, 0.4], [Math.floor(q.y + (q.h - h) / 2), 0.2], [Math.ceil(q.y + (q.h - h) / 2), 0.3], [cy - Math.floor(h / 2), 0.9]];
      for (const [x0, pen] of xs) { tryc(x0, q.y + q.h, pen); tryc(x0, q.y - h, pen); }
      for (const [y0, pen] of ys) { tryc(q.x + q.w, y0, pen); tryc(q.x - w, y0, pen); }
    }
    if (best && bd <= 4.5) return best; // perto de outra peça: encaixa
    { // longe: fica onde o dedo soltou (peça solta cai no lançamento), mas alinha no eixo do foguete ou na borda/centro de uma peça se estiver a até 1,5 célula
      let fx = cx - Math.floor(w / 2), fy = Math.max(0, cy - Math.floor(h / 2)); const ax = [-w / 2, -Math.floor(w / 2)]; for (const q of others) ax.push(q.x, q.x + q.w - w, q.x + (q.w - w) / 2);
      let bx = null, bdx = 1.6; for (const a of ax) { const dd2 = Math.abs(a - fx); if (dd2 < bdx && freeAt(d, w, h, a, fy, excl)) { bdx = dd2; bx = a; } } if (bx != null) fx = bx;
      if (freeAt(d, w, h, fx, fy, excl)) return [fx, fy]; }
    return bd > 12 ? null : best;
  }
  /** a caixa (x0,y0,w,h) encosta em alguma peça (lado com lado, com trecho em comum)? */
  function touching(d, w, h, x0, y0, excl, def, rk, fl) { if (def) return joinedAt(d, def, rk, x0, y0, excl, fl); for (let i = 0; i < d.parts.length; i++) { if (i === excl) continue; const b = pbox(d.parts[i]); if (!b) continue; const ox = Math.min(x0 + w, b.x + b.w) - Math.max(x0, b.x), oy = Math.min(y0 + h, b.y + b.h) - Math.max(y0, b.y); if ((ox > 0 && Math.abs(oy) < 1e-6) || (oy > 0 && Math.abs(ox) < 1e-6)) return true; } return false; }
  /** espaço livre (sem sobrepor nada), encostado ou não */
  function freeAt(d, w, h, x0, y0, excl) { if (y0 < 0) return false; for (let i = 0; i < d.parts.length; i++) { if (i === excl) continue; const b = pbox(d.parts[i]); if (b && Math.min(x0 + w, b.x + b.w) - Math.max(x0, b.x) > 0 && Math.min(y0 + h, b.y + b.h) - Math.max(y0, b.y) > 0) return false; } return true; }
  const curRot = () => ui.toolRot || 0;
  function selectPart(i) { ui.sel = i; ui.tool = null; document.querySelectorAll('.pitem').forEach(e => e.classList.remove('on')); }
  function placeAt(def, rk, gx, gy) {
    const d = design(), [w, h] = fp(def, rk); pushUndo(d); const n0 = d.parts.length;
    d.parts.push({ pid: def.id, x: gx, y: gy, rot: rk, stage: def.stage != null ? def.stage : 99 });
    const mx = -(gx + w); if (ui.mirror && mx !== gx && okAt(d, w, h, mx, gy, -1)) d.parts.push({ pid: def.id, x: mx, y: gy, rot: (4 - rk) % 4, fx: anchOf(def, mx, (4 - rk) % 4) === undefined ? 1 : 0, stage: def.stage != null ? def.stage : 99 });
    ui.sel = n0; ui.tool = null; document.querySelectorAll('.pitem').forEach(e => e.classList.remove('on')); persist(); window.OFAudio && OFAudio.sfx('snap');
    { const bad = seams(d).filter(s => s.bad); if (bad.length) toast('Largura muda de ' + bad[0].ra + ' para ' + bad[0].rb + ': ponha um adaptador entre as peças'); }
  }
  // toque simples: selecionar / (com ferramenta, o arrasto já cuida)
  function buildTap(x, y) {
    if (ui.multi && !ui.tool) { const [cx, cy] = cellAt(x, y), hit = partAt(design(), cx, cy); if (hit >= 0) { const k = ui.ms.indexOf(hit); if (k >= 0) ui.ms.splice(k, 1); else ui.ms.push(hit); } return drawBuild(); }
    const [cx, cy] = cellAt(x, y), d = design(), hit = partAt(d, cx, cy);
    if (hit >= 0) { selectPart(hit); return drawBuild(); }
    ui.sel = -1; drawBuild();
  }
  /** arrastar uma peça da paleta direto para o foguete com o dedo (puxar para cima; deslizar para o lado continua rolando a lista) */
  function palDrag(items) {
    let st = null;
    const end = () => { if (st && st.fl) st.fl.remove(); st = null; };
    items.addEventListener('pointerdown', e => { const it = e.target.closest('.pitem'); if (!it || isLocked(it.dataset.part) || ui.multi) return; st = { id: it.dataset.part, x: e.clientX, y: e.clientY, pid: e.pointerId, on: false, it }; });
    items.addEventListener('pointermove', e => {
      if (!st || e.pointerId !== st.pid) return; const dx = e.clientX - st.x, dy = e.clientY - st.y;
      if (!st.on) { if (Math.hypot(dx, dy) < 12) return; if (!(dy < 0 && -dy > Math.abs(dx) * 1.1)) { st = null; return; } /* rolagem lateral: deixa o navegador rolar */
        st.on = true; try { items.setPointerCapture(e.pointerId); } catch (_) { } ui.tool = st.id; ui.sel = -1; ui.toolRot = 0; document.querySelectorAll('.pitem').forEach(x => x.classList.toggle('on', x.dataset.part === ui.tool));
        const src = st.it.querySelector('canvas'), fl = document.createElement('canvas'); fl.width = src.width; fl.height = src.height; fl.getContext('2d').drawImage(src, 0, 0); fl.className = 'pdrag'; fl.style.width = '96px'; document.body.appendChild(fl); st.fl = fl; }
      const cv = $('#bc'); if (!cv) return end(); const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top - 34; /* a peça fica um pouco acima do dedo, para dar para ver onde encaixa */
      const pr = $('#pal').getBoundingClientRect(), over = e.clientY < pr.top - 4;
      st.fl.style.left = e.clientX + 'px'; st.fl.style.top = e.clientY + 'px'; st.fl.style.display = over ? 'none' : '';
      const def = partDef(st.id); if (over && def) { const [cx, cy] = cellAt(x, y); B.ghost = { def, rk: curRot(), pos: snapFor(def, curRot(), cx, cy, -1) }; } else B.ghost = null;
      drawBuild();
    });
    const up = e => {
      if (!st || e.pointerId !== st.pid) return; const was = st.on; if (was) { ui.palDragT = Date.now(); const g = B.ghost; B.ghost = null; if (g && g.pos) placeAt(g.def, g.rk, g.pos[0], g.pos[1]); else if (g) toast('Sem espaço aqui'); drawBuild(); } end();
    };
    items.addEventListener('pointerup', up); items.addEventListener('pointercancel', e => { if (st && st.on) { B.ghost = null; drawBuild(); } end(); });
  }
  function bDragStart(x, y) {
    const d = design(), [cx, cy] = cellAt(x, y);
    if (ui.multi && !ui.tool) { const hit = partAt(d, cx, cy); if (hit >= 0) { B.mdrag = { hit, c0: [cx, cy], list: ui.ms.includes(hit) ? ui.ms.slice() : [hit], on: false, cur: [cx, cy] }; } else B.box = { a: [x, y], b: [x, y] }; return true; }
    if (ui.tool) { const def = partDef(ui.tool); if (!def) return false; const s = snapFor(def, curRot(), cx, cy, -1); B.ghost = { def, rk: curRot(), pos: s }; drawBuild(); return true; }
    const hit = partAt(d, cx, cy);
    if (hit >= 0) { selectPart(hit); const p = d.parts[hit]; B.drag = { idx: hit, gx: cx - p.x, gy: cy - p.y, pos: null }; drawBuild(); return true; }
    return false;
  }
  const LIFT = 34; // px: com o dedo, a peça arrastada fica um pouco acima dele, para dar para ver onde encaixa (igual ao arrasto da paleta)
  function bDragMove(x, y, moved) {
    const d = design(), ly = (B.ghost || B.drag) && ui.touchPtr && moved ? y - LIFT : y, [cx, cy] = cellAt(x, ly);
    if (B.mdrag) { B.mdrag.cur = [cx, cy]; B.mdrag.on = moved; return drawBuild(); }
    if (B.box) { B.box.b = [x, y]; return drawBuild(); }
    if (B.ghost) { B.ghost.pos = snapFor(B.ghost.def, B.ghost.rk, cx, cy, -1); return drawBuild(); }
    if (B.drag && moved) { const p = d.parts[B.drag.idx], def = partDef(p.pid); B.drag.pos = snapFor(def, p.rot || 0, cx - B.drag.gx + Math.floor(fp(def, p.rot || 0)[0] / 2), cy - B.drag.gy + Math.floor(fp(def, p.rot || 0)[1] / 2), B.drag.idx, p); B.drag.on = true; drawBuild(); }
  }
  function bDragEnd(x, y, moved) {
    const d = design();
    if (B.mdrag) { const g = B.mdrag; B.mdrag = null; if (!moved) { const k = ui.ms.indexOf(g.hit); if (k >= 0) ui.ms.splice(k, 1); else ui.ms.push(g.hit); return drawBuild(); } if (!ui.ms.includes(g.hit)) { ui.ms = [g.hit]; } groupDragEnd(g, x, y); return drawBuild(); }
    if (B.box) { const bx = B.box; B.box = null; if (moved) { const [ax, ay] = cellAt(bx.a[0], bx.a[1]), [bx2, by2] = cellAt(x, y), x0 = Math.min(ax, bx2), x1 = Math.max(ax, bx2) + 1, y0 = Math.min(ay, by2), y1 = Math.max(ay, by2) + 1; const add = []; d.parts.forEach((p, i) => { const q = pbox(p); if (q && q.x < x1 && q.x + q.w > x0 && q.y < y1 && q.y + q.h > y0 && !ui.ms.includes(i)) add.push(i); }); ui.ms = ui.ms.concat(add); } return drawBuild(); }
    if (B.ghost) { const g = B.ghost; B.ghost = null; if (g.pos) { placeAt(g.def, g.rk, g.pos[0], g.pos[1]); } else toast('Sem espaço aqui'); return drawBuild(); }
    if (B.drag) { const g = B.drag; B.drag = null; if (g.on && g.pos) { const p = d.parts[g.idx]; if (p.x !== g.pos[0] || p.y !== g.pos[1]) { pushUndo(d); p.x = g.pos[0]; p.y = g.pos[1]; window.OFAudio && OFAudio.sfx('snap'); persist(); } } else if (g.on) toast('Sem espaço aqui'); return drawBuild(); }
  }
  /** força de separação das portas de acoplamento selecionadas (m/s; padrão 1 = a parte de cima sobe devagar) */
  function openSep() {
    const d = design(), l = selList().filter(i => d.parts[i] && partDef(d.parts[i].pid).port);
    closeModal(); if (!l.length) return toast('Selecione uma porta de acoplamento');
    const vals = l.map(i => d.parts[i].sep != null ? d.parts[i].sep : 1), cur = vals.every(x => x === vals[0]) ? vals[0] : null;
    modal(`<h2>Força de separação</h2><p class="hint">Ao desacoplar, a parte de cima é empurrada para cima nessa velocidade (m/s) em relação à de baixo. 0 = só solta.</p>
      <div class="sepv" aria-live="polite"><button class="btn" data-act="psd" data-v="-0.5" aria-label="Diminuir">−</button><b>${cur == null ? 'vários' : cur.toFixed(1) + ' m/s'}</b><button class="btn" data-act="psd" data-v="0.5" aria-label="Aumentar">+</button></div>
      <div class="row" style="justify-content:center;gap:6px;flex-wrap:wrap;margin:8px 0">${[0, 0.5, 1, 2, 4, 8].map(x => `<button class="btn nchip ${cur === x ? 'on' : ''}" data-act="psv" data-v="${x}">${x}</button>`).join('')}</div>
      <div class="row" style="justify-content:center"><button class="btn pri" data-act="mclose">Pronto</button></div>`);
  }
  function setSep(fn) { const d = design(), l = selList().filter(i => d.parts[i] && partDef(d.parts[i].pid).port); if (!l.length) return; pushUndo(d); for (const i of l) { const c = d.parts[i].sep != null ? d.parts[i].sep : 1; d.parts[i].sep = Math.max(0, Math.min(10, Math.round(fn(c) * 2) / 2)); } persist(); openSep(); }
  function dupSel() {
    const d = design(), l = ui.multi && ui.ms.length ? ui.ms.filter(i => d.parts[i]) : (ui.sel >= 0 && d.parts[ui.sel] ? [ui.sel] : []);
    if (!l.length) return toast('Selecione uma peça para duplicar');
    const bx = l.map(i => pbox(d.parts[i])); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of bx) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x + q.w); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y + q.h); }
    const W = x1 - x0, Hh = y1 - y0, offs = []; for (let k = 1; k <= 3; k++) offs.push([W * k, 0], [-W * k, 0], [0, Hh * k], [0, -Hh * k]);
    // o grupo copiado precisa caber sem sobrepor e encostar no projeto por ALGUMA peça (antes cada peça da cópia tinha de encostar sozinha num original: cápsula sobre adaptador largo nunca duplicava)
    const free = (q, dx, dy) => q.y + dy >= 0 && d.parts.every(o => { const c = pbox(o); return !c || Math.min(q.x + dx + q.w, c.x + c.w) - Math.max(q.x + dx, c.x) <= EPS || Math.min(q.y + dy + q.h, c.y + c.h) - Math.max(q.y + dy, c.y) <= EPS; });
    const fits = (dx, dy) => bx.every(q => free(q, dx, dy)) && bx.some(q => okAt(d, q.w, q.h, q.x + dx, q.y + dy, -1));
    const o = offs.find(([dx, dy]) => fits(dx, dy)); if (!o) return toast('Sem espaço para duplicar');
    pushUndo(d); const n0 = d.parts.length;
    for (const i of l) { const p = Object.assign({}, d.parts[i]); if (p.col) p.col = Object.assign({}, p.col); p.x += o[0]; p.y += o[1]; d.parts.push(p); }
    ui.sel = l.length === 1 ? n0 : -1; if (ui.multi) ui.ms = l.map((_, k) => n0 + k);
    persist(); drawBuild(); toast('Peça duplicada');
  }
  function flipSel(vert) {
    const d = design(), l = ui.multi && ui.ms.length ? ui.ms.filter(i => d.parts[i]) : (ui.sel >= 0 && d.parts[ui.sel] ? [ui.sel] : []);
    if (!l.length) return toast('Selecione uma peça para inverter');
    const before = JSON.stringify(d.parts);
    if (l.length > 1) { // várias peças: o grupo inteiro vira, como num espelho (posições e desenhos)
      let a0 = 1e9, a1 = -1e9; for (const i of l) { const q = pbox(d.parts[i]); if (!q) continue; if (vert) { a0 = Math.min(a0, q.y); a1 = Math.max(a1, q.y + q.h); } else { a0 = Math.min(a0, q.x); a1 = Math.max(a1, q.x + q.w); } }
      for (const i of l) { const p = d.parts[i], q = pbox(p); if (!q) continue; if (vert) p.y = a0 + a1 - (p.y + q.h); else p.x = a0 + a1 - (p.x + q.w); }
      const sel = new Set(l), hit = l.some(i => { const q = pbox(d.parts[i]); return q && d.parts.some((o, j) => { if (sel.has(j)) return false; const b = pbox(o); return b && Math.min(q.x + q.w, b.x + b.w) - Math.max(q.x, b.x) > 0 && Math.min(q.y + q.h, b.y + b.h) - Math.max(q.y, b.y) > 0; }); });
      if (hit) { d.parts = JSON.parse(before); return toast('Sem espaço para inverter o grupo aqui'); }
    }
    for (const i of l) { const p = d.parts[i], def = partDef(p.pid), odd = (p.rot || 0) % 2 === 1, k = vert !== odd ? 'fy' : 'fx';
      if (k === 'fx' && def && def.id === 'fin' && anchOf(def, p.x, p.rot || 0)) { if (p.fa) delete p.fa; else p.fa = 1; continue; } // aleta: o lado vem do casco; inverter troca esse lado
      if (p[k]) delete p[k]; else p[k] = 1; } // com a peça girada 90°, o eixo da arte troca
    const after = JSON.stringify(d.parts); d.parts = JSON.parse(before); pushUndo(d); d.parts = JSON.parse(after);
    persist(); drawBuild();
  }
  function rotateSel() {
    const d = design();
    if (ui.sel >= 0 && d.parts[ui.sel]) {
      const p = d.parts[ui.sel], def = partDef(p.pid), old = p.rot || 0, nr = (old + 1) % 4, [w0, h0] = fp(def, old);
      pushUndo(d); p.rot = nr; const [w, h] = fp(def, nr); const cx = p.x + w0 / 2, cy = p.y + h0 / 2;
      const cand = [[Math.round(cx - w / 2), Math.round(cy - h / 2)], [p.x, p.y]];
      let ok = null; for (const c of cand) if (okAt(d, w, h, c[0], c[1], ui.sel)) { ok = c; break; }
      if (!ok) { const s = snapFor(def, nr, Math.round(cx), Math.round(cy), ui.sel); if (s) ok = s; }
      if (!ok) { p.rot = old; H(d).u.pop(); return toast('Sem espaço para girar aqui'); }
      p.x = ok[0]; p.y = ok[1]; persist(); return drawBuild();
    }
    ui.toolRot = (curRot() + 1) % 4; if (!ui.tool) toast('Selecione uma peça ou escolha uma na paleta para girar'); drawBuild();
  }
  const money = n => '$ ' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const HARD_K = 2, HARD_REW = 1.6; /* modo difícil: mundos ×2, recompensas ×1,6 */
  const career = () => save.mode !== 'free';
  /** categorias da paleta de peças (menu dinâmico: só aparecem as que têm peças) */
  const PART_CATS = [
    { id: 'all', n: 'Todas', ic: '▦' }, { id: 'pod', n: 'Cápsulas', ic: '🧑‍🚀' }, { id: 'eng', n: 'Motores', ic: '🔥' }, { id: 'tank', n: 'Tanques', ic: '⛽' },
    { id: 'beam', n: 'Vigas', ic: '📐' }, { id: 'hull', n: 'Casco', ic: '🛡' }, { id: 'sep', n: 'Separação', ic: '✂' }, { id: 'pow', n: 'Energia', ic: '⚡' },
    { id: 'ctl', n: 'Controle', ic: '🎛' }, { id: 'com', n: 'Antenas', ic: '📡' }, { id: 'gear', n: 'Pouso e rodas', ic: '🛞' }, { id: 'tool', n: 'Ferramentas', ic: '⛏' }];
  function partCat(p) {
    const t = p.type;
    if (t === 'pod') return 'pod'; if (t === 'engine' || t === 'srb') return 'eng'; if (t === 'tank') return 'tank';
    if (t === 'aero') return p.shape === 'truss' ? 'beam' : 'hull'; if (t === 'fairing' || t === 'fin' || t === 'shield') return 'hull';
    if (t === 'decoupler' || t === 'claw') return 'sep'; if (t === 'battery' || t === 'solar') return 'pow';
    if (t === 'rcs') return p.id === 'wheel' ? 'gear' : 'ctl'; if (t === 'antenna') return 'com'; if (t === 'leg' || t === 'chute') return 'gear';
    return 'tool';
  }
  const UNLOCK = { plug: 'm_alt10', charger: 'm_orbit', depot: 'm_luna_land', wheel_s: 'm_alt10', rover_cab: 'm_alt10', rover_mini: 'm_alt10', ant_rv: 'm_alt10', wheel_l: 'm_return', track: 'm_luna_land', tank_m: 'm_alt1', probe: 'm_alt1', eng_spark: 'm_alt1', ogive: 'm_alt1', rcs: 'm_alt1', rcs_mini: 'm_alt1', rcs_ring: 'm_alt10', rcs_tank: 'm_alt10', wheel: 'm_alt10', battery_l: 'm_alt10', solar_s: 'm_alt1', port: 'm_orbit', rtg: 'm_orbit', adapter: 'm_alt1', truss_h: 'm_alt1', ant_s: 'm_alt1', ant_l: 'm_orbit', truss_v: 'm_alt1', tank_w: 'm_alt10', solar_l: 'm_alt10', tank_xl: 'm_space', eng_big: 'm_space', eng_ion: 'm_orbit', shield: 'm_alt10', tank_xxl: 'm_alt200', adapter_xl: 'm_alt200', eng_giant: 'm_alt200', pod_flat: 'm_alt1', tank_slim: 'm_alt1', tank_foam: 'm_alt1', adp_21: 'm_alt1', collar_2: 'm_alt1', collar_4: 'm_alt1', eng_side: 'm_alt10', tank_steel: 'm_alt10', adp_up: 'm_alt10', eng_cluster: 'm_space', fair_base_2: 'm_alt10', fair_tip_2: 'm_alt10', fair_base_4: 'm_space', fair_tip_4: 'm_space' };
  const setLocked = id => { const d = partDef(id); if (!d) return false; if (d.set) return !(save.sets && save.sets[d.set]); if (d.contractOnly) return !(save.xparts && save.xparts[id]); return false; };
  const isLocked = id => career() && ((UNLOCK[id] && !save.missions[UNLOCK[id]]) || (isAlien(id) && !save.alien.owned[id]) || setLocked(id));
  const isAlien = id => { const d = partDef(id); return !!(d && d.alien); };
  const lockMsg = id => { const dd = partDef(id); if (dd && dd.contractOnly) return 'Peça rara: só sai de um contrato raro (ordem de serviço dourada)'; if (dd && dd.set && BODYSETS[dd.set]) return 'Complete o ' + BODYSETS[dd.set].name + ' (na tela Missões)'; if (isAlien(id) && !save.alien.owned[id]) return 'Item alienígena: compre na Loja do Joaquim (colônia na Luna)'; return lockMsg0(id); };
  const lockMsg0 = id => { const m = MISSIONS.find(x => x.id === UNLOCK[id]); return 'Bloqueado: complete a missão “' + (m ? m.name : '?') + '”'; };
  // economia: recompensas ≈ 40% das antigas; lançamento custa o valor das peças, 50% volta ao pousar inteiro
  const REWARD = { m_alt1: 1000, m_alt10: 2000, m_alt50: 3000, m_stage3: 1500, m_space: 5000, m_orbit: 10000, m_dock: 15000, m_return: 8000, m_alt200: 6000, m_luna_soi: 10000, m_luna_orbit: 18000, m_luna_land: 30000, m_mira_land: 40000, m_nix_orbit: 35000, m_nix_land: 55000, m_eos_land: 80000, m_mira_orbit: 22000, m_eos_orbit: 48000, m_luna_return: 45000,
    m_rv_terra: 3000, m_rv_luna: 12000, m_rv_nix: 20000, m_rv_rusta: 28000, m_rv_titan: 45000,
    m_vulc_orbit: 70000, m_vulc_land: 110000, m_rusta_orbit: 40000, m_rusta_land: 60000, m_foba_land: 50000, m_dimo_land: 55000, m_jovo_orbit: 100000, m_cinza_land: 90000, m_gelo_land: 100000, m_titan_land: 130000, m_glacia_orbit: 150000, m_nevo_land: 170000, m_sol_orbit: 220000 };
  REWARD.m_orbit_hi = 12000; REWARD.m_luna_orbit_hi = 16000;
  /* conjuntos por corpo: completar todas as missões do corpo libera peças exclusivas e paga um bônus */
  const BODYSETS = {
    fundacao: { name: 'Conjunto Fundação', body: 'terra', ms: ['m_orbit', 'm_orbit_hi', 'm_return'], bonus: 8000, parts: ['leg_t1', 'leg_t2', 'leg_t3', 'grid_fin', 'shield_infl'] },
    pioneiro: { name: 'Conjunto Pioneiro lunar', body: 'luna', ms: ['m_luna_orbit', 'm_luna_orbit_hi', 'm_luna_land', 'm_rv_luna', 'm_luna_return'], bonus: 20000, parts: ['drill_reg', 'isru', 'winch', 'rail'] },
    saltador: { name: 'Conjunto Saltador', body: 'foba', ms: ['m_foba_land', 'm_dimo_land'], bonus: 30000, parts: ['harpoon'] },
    aereo: { name: 'Conjunto Voo local', body: 'nix', ms: ['m_nix_land', 'm_titan_land'], bonus: 50000, parts: ['rotor'] },
    gigantes: { name: 'Conjunto Gigantes', body: 'jovo', ms: ['m_jovo_orbit', 'm_glacia_orbit'], bonus: 90000, parts: ['scoop'] }
  };
  const hardMul = () => (save.hard ? HARD_REW : 1);
  function setDone(k) { return BODYSETS[k].ms.every(id => save.missions[id]); }
  function drawPartTo(def) { return cv => { const c = cv.getContext('2d'), sc = Math.min((cv.width - 8) / def.w, (cv.height - 8) / def.h); c.clearRect(0, 0, cv.width, cv.height); c.save(); c.translate(cv.width / 2 - def.w * sc / 2, cv.height / 2 + def.h * sc / 2); c.scale(sc, -sc); try { window.OFGfx.drawPart(c, def, def.w, def.h, { paint: curPaint() }); } catch (e) { } c.restore(); }; }
  /** concede conjuntos completos; silent = sem prêmio/aviso (saves antigos que já cumpriram as missões) */
  function checkSets(silent) {
    save.sets = save.sets || {}; let any = false;
    for (const k in BODYSETS) {
      if (save.sets[k] || !setDone(k)) continue;
      save.sets[k] = Date.now(); any = true; const S = BODYSETS[k];
      if (!silent && career()) { const b = Math.round(S.bonus * hardMul()); save.funds += b; persist();
        if (window.OFNotify) OFNotify.big({ title: S.name, text: 'Novas peças na oficina' + (b ? ' · bônus + ' + money(b) : ''), parts: S.parts.map(partDef).filter(Boolean).slice(0, 5).map(d => ({ name: d.name, draw: drawPartTo(d) })) }); }
    }
    if (any) persist();
    if (career() && !save.hard && MISSIONS.every(m => save.missions[m.id]) && window.OFWorlds && !OFWorlds.profile().hardUnlocked) {
      OFWorlds.setProfile({ hardUnlocked: true }); if (!silent && window.OFNotify) OFNotify.show({ kind: 'set', head: 'Modo Difícil', title: 'Modo Difícil liberado', sub: 'Crie um mundo Difícil no menu', stamp: 'LIBERADO' });
    }
  }
  function partsValue(v) { return v.parts.reduce((a, p) => a + (p.def.cost || 0), 0); }
  function stats() {
    const d = design(); let m = 0, fuel = 0, F0 = 0, ispv = 0, n = 0, bat = 0, sol = 0, cost = 0;
    for (const p of d.parts) { const q = partDef(p.pid); if (!q) continue; m += (q.dryMass || 0) + (q.fuel || 0) * cfg.settings.fuelMul; fuel += (q.fuel || 0) * cfg.settings.fuelMul; cost += q.cost || 0; bat += q.battery || 0; sol += q.watts || 0; if (q.type === 'engine' || q.type === 'srb') { F0 += q.thrust * cfg.settings.thrustMul; ispv += q.ispVac; n++; } }
    const isp = n ? ispv / n : 0, dv = isp && m ? isp * cfg.settings.g0 * Math.log(m / Math.max(1, m - fuel)) : 0;
    const g = bw.bodies[bw.rootId].surfaceG * cfg.settings.gravityMul;
    // Empuxo, TWR e Δv de decolagem vêm da análise por estágio (só os motores que acendem primeiro); cai para a soma bruta se o projeto não puder ser lançado.
    let rows = [];
    try { const key = JSON.stringify([d.parts, cfg.settings]); if (stats.k !== key) { stats.k = key; stats.rows = Sim.stageAnalysis(bw, d) || []; } rows = stats.rows; } catch (e) { rows = []; }
    if (rows.length) return { m, fuel, F0: rows[0].F, twr: rows[0].twrSL * 9.81 / g, dv: rows.reduce((a, r) => a + r.dv, 0), cost, bat, sol, staged: true };
    return { m, fuel, F0, twr: m ? F0 / (m * g) : 0, dv, cost, bat, sol };
  }
  function drawBuild() {
    const cv = $('#bc'); if (!cv) return; const c = cv.getContext('2d'), d = fitCanvas(cv), cell = B.cell * d, W = cv.width, H = cv.height;
    window.OFGfx.buildBG(c, W, H, { ox: B.ox, oy: B.oy, cell }, cfg.settings.theme, performance.now());
    const dd = design(), pnt = dd.paint || { seed: dd.name }, mki = window.OFGfx.markIdx(dd.parts.map(q => partDef(q.pid)));
    const pnOf = p => p.col ? Object.assign({}, pnt, p.col) : pnt, MR = window.OFGfx.mergeRuns ? window.OFGfx.mergeRuns(dd.parts.map((p, i) => { const def = partDef(p.pid); if (!def) return { def: {}, no: true }; const [w, h] = fp(def, p.rot || 0);
      return { x: p.x, y: p.y, w, h, rotK: p.rot || 0, fx: p.fx, fy: p.fy, def, pk: JSON.stringify(p.col || null), mark: i === mki, no: !!spriteImg(def) || (B.drag && B.drag.on && B.drag.idx === i) }; })) : { lead: new Map(), hide: new Set() }; // tanques/vigas alinhados: um desenho só
    dd.parts.forEach((p, i) => {
      const def = partDef(p.pid); if (!def) { c.fillStyle = '#a00'; c.fillRect(B.ox + p.x * cell, B.oy - (p.y + 1) * cell, cell, cell); return; }
      const [fw, fh] = fp(def, p.rot || 0), moving = B.drag && B.drag.on && B.drag.idx === i;
      const ml = MR.lead.get(i); if (ml) { c.save(); c.translate(B.ox + ml.x * cell, B.oy - ml.y * cell); c.scale(cell, -cell); window.OFGfx.drawPartR(c, ml.def, ml.rotK, { fx: ml.fx, fy: ml.fy, paint: pnOf(p), mark: ml.mark }); c.restore(); } else if (!MR.hide.has(i)) { c.save(); if (moving) c.globalAlpha = 0.22; c.translate(B.ox + p.x * cell, B.oy - p.y * cell); c.scale(cell, -cell); window.OFGfx.drawPartR(c, def, p.rot || 0, { fx: p.fx, fy: p.fy, ext: ui.dep == null ? undefined : (def.type === 'solar' || (def.id === 'leg' || def.tele)) ? (ui.dep ? 1 : 0) : undefined, img: spriteImg(def), paint: p.col ? Object.assign({}, pnt, p.col) : pnt, mark: i === mki, anch: anchP(def, p) }); c.restore(); }
      if (ui.multi && ui.ms.includes(i)) { c.strokeStyle = '#5ec8ff'; c.fillStyle = 'rgba(94,200,255,.18)'; c.lineWidth = 2.5; c.fillRect(B.ox + p.x * cell, B.oy - (p.y + fh) * cell, fw * cell, fh * cell); c.strokeRect(B.ox + p.x * cell, B.oy - (p.y + fh) * cell, fw * cell, fh * cell); }
      if (!ui.multi && i === ui.sel) { c.strokeStyle = cfg.settings.theme.accent; c.lineWidth = 3; c.setLineDash(moving ? [6, 5] : []); c.strokeRect(B.ox + p.x * cell, B.oy - (p.y + fh) * cell, fw * cell, fh * cell); c.setLineDash([]); }
      if (def.type === 'tank' && !moving && cell >= 4.5) { // V8: etiqueta do estágio que queima este tanque (motor mais próximo abaixo na pilha)
        let best = null; for (const q of dd.parts) { const qb = pbox(q); if (!qb || qb.def.type !== 'engine' || q.stage >= 99 || q.y >= p.y) continue; if (q.x < p.x + fw && q.x + qb.w > p.x && (!best || q.y > best.y)) best = q; }
        if (best) { const tx = B.ox + p.x * cell + 3, ty = B.oy - (p.y + fh) * cell + 3, tw = cell * 1.5; c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(tx, ty, tw, cell * 0.5); c.fillStyle = '#ffd27a'; c.font = `bold ${cell * 0.36}px system-ui`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('S' + best.stage, tx + 3, ty + cell * 0.26); c.strokeStyle = 'rgba(255,210,122,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(B.ox + p.x * cell, B.oy - (p.y + fh) * cell + .5); c.lineTo(B.ox + (p.x + fw) * cell, B.oy - (p.y + fh) * cell + .5); c.stroke(); }
      }
      if (p.stage < 99 && !moving) { c.fillStyle = 'rgba(0,0,0,.65)'; const bx = B.ox + (p.x + fw / 2) * cell, by = B.oy - (p.y + fh / 2) * cell; c.beginPath(); c.arc(bx, by, cell * 0.32, 0, 7); c.fill(); c.fillStyle = cfg.settings.theme.accent; c.font = `bold ${cell * 0.4}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.stage, bx, by + 1); }
    });
    try { if (dd.parts.length) { c.save(); c.translate(B.ox, B.oy); c.scale(cell, -cell); window.OFGfx.skirts(c, Sim.joints(Sim.instParts(bw, dd)), { xray: save.xray !== false }); c.restore(); } } catch (e) { } // carenagem de junção (larguras diferentes)
    if (dd.parts.length) { const sm = seams(dd); c.save(); for (const s of sm) { const y = B.oy - s.y * cell, xa = B.ox + s.x0 * cell, xb = B.ox + s.x1 * cell; c.strokeStyle = s.bad ? 'rgba(240,170,50,.95)' : 'rgba(255,255,255,.28)'; c.lineWidth = s.bad ? 3 : 1.2; if (s.bad) c.setLineDash([5, 4]); c.beginPath(); c.moveTo(xa, y); c.lineTo(xb, y); c.stroke(); c.setLineDash([]);
        if (s.bad) { c.fillStyle = 'rgba(240,170,50,.95)'; c.font = `bold ${Math.max(10, cell * 0.5)}px system-ui`; c.textAlign = 'left'; c.fillText('⚠ ' + s.ra + '→' + s.rb, xb + 4, y + 4); } } c.restore(); }
    if (ui.multi) { ui.ms = ui.ms.filter(i => dd.parts[i]);
      if (B.mdrag && B.mdrag.on) { const g = B.mdrag, dx = g.cur[0] - g.c0[0], dy = g.cur[1] - g.c0[1]; c.save(); c.setLineDash([6, 5]); c.strokeStyle = '#5ec8ff'; c.lineWidth = 2; for (const i of g.list) { const q = pbox(dd.parts[i]); if (q) c.strokeRect(B.ox + (q.x + dx) * cell, B.oy - (q.y + dy + q.h) * cell, q.w * cell, q.h * cell); } c.restore(); }
      if (B.box) { const bx = B.box; c.save(); c.setLineDash([5, 4]); c.strokeStyle = '#5ec8ff'; c.fillStyle = 'rgba(94,200,255,.12)'; c.lineWidth = 1.5; const rx = Math.min(bx.a[0], bx.b[0]) * d, ry = Math.min(bx.a[1], bx.b[1]) * d, rw = Math.abs(bx.a[0] - bx.b[0]) * d, rh = Math.abs(bx.a[1] - bx.b[1]) * d; c.fillRect(rx, ry, rw, rh); c.strokeRect(rx, ry, rw, rh); c.restore(); } }
    try { if (dd.parts.length) { const ip = Sim.instParts(bw, dd), sh = Sim.fairingShells(ip); if (sh.length) { c.save(); c.translate(B.ox, B.oy); c.scale(cell, -cell); window.OFGfx.fairings(c, sh, { xray: save.xray !== false }); c.restore(); } } } catch (e) { }
    const an = dd.parts.length ? Sim.analyze(bw, dd) : null;
    if (an) {
      const X = gx => B.ox + gx * cell, Y = gy => B.oy - gy * cell, r = Math.max(4, cell * 0.28);
      c.save(); c.lineWidth = 1.5;
      if (an.cop) { const x = X(an.cop[0]), y = Y(an.cop[1]); c.fillStyle = 'rgba(90,170,255,.9)'; c.strokeStyle = '#06101f'; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); c.fill(); c.stroke(); }
      if (an.thrust) { const x = X(an.thrust[0]), y = Y(an.thrust[1] - 0.6); c.fillStyle = cfg.settings.theme.accent; c.strokeStyle = '#06101f'; c.beginPath(); c.moveTo(x, y + r); c.lineTo(x + r, y - r * 0.8); c.lineTo(x - r, y - r * 0.8); c.closePath(); c.fill(); c.stroke(); }
      { const x = X(an.com[0]), y = Y(an.com[1]); c.fillStyle = '#fff'; c.strokeStyle = '#06101f'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#06101f'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, 0, Math.PI / 2); c.closePath(); c.fill(); c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, Math.PI, Math.PI * 1.5); c.closePath(); c.fill(); }
      c.restore();
    }
    const ghostDraw = (def, rk, pos, alpha, fxg) => {
      const extg = ui.dep == null ? undefined : (def.type === 'solar' || (def.id === 'leg' || def.tele)) ? (ui.dep ? 1 : 0) : undefined;
      const [gw, gh] = fp(def, rk), ok = !!pos; const gx0 = ok ? pos[0] : 0, gy0 = ok ? pos[1] : 0; if (!ok) return;
      c.save(); c.globalAlpha = alpha; c.translate(B.ox + gx0 * cell, B.oy - gy0 * cell); c.scale(cell, -cell); window.OFGfx.drawPartR(c, def, rk, { fx: fxg, ext: extg, img: spriteImg(def), paint: pnt, anch: anchOf(def, gx0, rk) }); c.restore();
      const att = touching(dd, gw, gh, gx0, gy0, B.drag ? B.drag.idx : -1, def, rk, B.drag ? dd.parts[B.drag.idx] : { fx: fxg }); c.save(); c.strokeStyle = att ? '#7fd68a' : '#e0a240'; c.fillStyle = att ? 'rgba(127,214,138,.14)' : 'rgba(224,162,64,.12)'; c.lineWidth = 2; c.setLineDash(att ? [] : [7, 5]); c.fillRect(B.ox + gx0 * cell, B.oy - (gy0 + gh) * cell, gw * cell, gh * cell); c.strokeRect(B.ox + gx0 * cell, B.oy - (gy0 + gh) * cell, gw * cell, gh * cell); c.restore();
    };
    const hintY = (() => { const rd = document.getElementById('u2read'), r = rd && rd.getBoundingClientRect(); return r && r.height ? (r.bottom - cv.getBoundingClientRect().top + 18) * d : 62 * d; })(); // abaixo da barra de leitura (interface nova)
    if ((B.ghost && B.ghost.pos) || (B.drag && B.drag.on && B.drag.pos)) { const g = B.ghost || { def: partDef(dd.parts[B.drag.idx].pid), rk: dd.parts[B.drag.idx].rot || 0, pos: B.drag.pos }, [gw, gh] = fp(g.def, g.rk), gx = B.ox + g.pos[0] * cell, gy = B.oy - (g.pos[1] + gh) * cell, ax = B.ox; // eixo do foguete e aviso de peça solta
      c.save(); c.strokeStyle = 'rgba(157,178,202,.35)'; c.lineWidth = 1; c.setLineDash([4, 6]); c.beginPath(); c.moveTo(ax, 0); c.lineTo(ax, H); c.stroke(); c.restore();
      if (!touching(dd, gw, gh, g.pos[0], g.pos[1], B.drag ? B.drag.idx : -1, g.def, g.rk, B.drag ? dd.parts[B.drag.idx] : null) && dd.parts.length > (B.drag ? 1 : 0)) { c.save(); c.font = `600 ${11 * d}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillStyle = '#e0a240'; const tw = c.measureText('solta: cai no lançamento').width / 2 + 6 * d; c.fillText('solta: cai no lançamento', Math.min(W - tw, Math.max(tw, gx + gw * cell / 2)), gy - 4 * d); c.restore(); } }
    if (B.ghost && B.ghost.pos) { const g = B.ghost; ghostDraw(g.def, g.rk, g.pos, 0.7); const [gw] = fp(g.def, g.rk), mx = -(g.pos[0] + gw); if (ui.mirror && mx !== g.pos[0] && okAt(dd, ...fp(g.def, g.rk), mx, g.pos[1], -1)) ghostDraw(g.def, (4 - g.rk) % 4, [mx, g.pos[1]], 0.4, anchOf(g.def, mx, (4 - g.rk) % 4) === undefined ? 1 : 0); }
    else if (B.ghost) { c.fillStyle = 'rgba(217,83,79,.9)'; c.font = '13px system-ui'; c.textAlign = 'center'; c.fillText('Sem espaço aqui', W / 2, hintY + 8 * d); }
    if (B.drag && B.drag.on && B.drag.pos) { const p = dd.parts[B.drag.idx]; ghostDraw(partDef(p.pid), p.rot || 0, B.drag.pos, 0.9); }
    if (ui.tool && !B.ghost) { c.fillStyle = 'rgba(157,178,202,.85)'; c.font = `${12 * d}px system-ui`; c.textAlign = 'center'; c.fillText(`${(partDef(ui.tool) || {}).name}${curRot() ? ' · ' + curRot() * 90 + '°' : ''} — toque no foguete para pôr`, W / 2, hintY); }
    { const hasSel = ui.sel >= 0 || (ui.multi && ui.ms.length > 0); document.body.classList.toggle('u2sel', hasSel); document.body.classList.toggle('u2tool', !!ui.tool); }
    const s = stats(), errs = Sim.validateDesign(bw, dd), info = $('#binfo'), rd = $('#u2read');
    if (rd) rd.innerHTML = `<i class="hk-led ${errs.length ? 'a' : 'g'}"></i><span>Δv</span><b>${s.dv.toFixed(0)}</b><span>TWR</span><b class="${s.twr < 1 ? 'bad' : ''}">${s.twr.toFixed(2)}</b><span>t</span><b>${(s.m / 1000).toFixed(1)}</b>${career() ? `<span>$</span><b class="${s.cost > save.funds ? 'bad' : ''}">${money(s.cost).replace(/^\$\s?/, '')}</b>` : ''}<em>${document.body.classList.contains('u2det-on') ? '▴' : '▾'}</em>`;
    if (info) info.innerHTML = `${(s.m / 1000).toFixed(2)} t · comb. ${(s.fuel / 1000).toFixed(2)} t<br>${(s.F0 / 1000).toFixed(0)} kN · TWR ${s.twr.toFixed(2)} · Δv ${s.dv.toFixed(0)}<br>Bat ${s.bat} Wh · Solar ${s.sol} W` + (career() ? `<br>Custo ${money(s.cost)} · Fundos <span style="color:${s.cost > save.funds ? 'var(--bad,#ff6b6b)' : 'var(--good)'}">${money(save.funds)}</span>` : '') + (ui.sel >= 0 && dd.parts[ui.sel] ? `<br><span style="color:var(--acc)">${esc((partDef(dd.parts[ui.sel].pid) || {}).name)} · est. ${dd.parts[ui.sel].stage >= 99 ? '—' : dd.parts[ui.sel].stage}${(dd.parts[ui.sel].rot || 0) ? ' · ' + (dd.parts[ui.sel].rot * 90) + '°' : ''}</span>` : '') + (dd.parts.some(q => { const t = (partDef(q.pid) || {}).type; return t === 'engine' || t === 'srb'; }) && !dd.parts.some(q => { const t = (partDef(q.pid) || {}).type; return (t === 'engine' || t === 'srb') && q.stage < 99; }) ? '<br><span class="err">Nenhum motor está em um estágio: use Est + ou Auto est.</span>' : '') + (!s.staged && !errs.length && dd.parts.some(q => { const t = (partDef(q.pid) || {}).type; return (t === 'engine' || t === 'srb') && q.stage < 99; }) ? '<br><span class="err">Motor sem combustível: ligue um tanque a ele</span>' : '') + (s.staged ? (s.dv >= 4500 ? '<br><span style="color:var(--good)">Δv suficiente para órbita baixa</span>' : `<br><span style="color:var(--mut,#9db2ca)">Órbita baixa pede ≈4500 m/s: faltam ${Math.round(4500 - s.dv)}</span>`) : '') + (s.staged && s.twr < 1 ? '<br><span class="err">TWR abaixo de 1: não sai do chão</span>' : s.staged && s.twr < 1.25 ? '<br><span class="warn">TWR baixo: decolagem muito lenta</span>' : '') + (an ? (an.tips ? '<br><span class="err">Vai tombar (peso fora da base)</span>' : '') + (an.F && an.offset > 0.25 ? `<br><span class="warn">Empuxo ${an.offset.toFixed(1)} m fora do CM</span>` : '') + (an.cop && an.aeroMargin < -0.3 && !an.hasFin ? '<br><span class="warn">Instável: CP à frente do CM</span>' : '') + '<br><span class="lg"><i style="background:#fff"></i>CM <i style="background:#5aaaff;border-radius:0"></i>CP <i style="background:var(--acc);border-radius:0"></i>Empuxo</span>' : '') + (errs.length ? `<br><span class="err">${esc(errs[0])}</span>` : '<br><span class="ok">Pronto para lançar</span>');
  }

  // ═════════════════════════ VOO ═════════════════════════
  /** avisos antes de lançar (não impedem o lançamento): o jogador decide se vai assim mesmo */
  function launchWarnings(d) {
    const defs = d.parts.map(q => partDef(q.pid)).filter(Boolean), out = [], s = stats();
    try { Sim.designWarnings(bw, d).forEach(m => out.push(m)); } catch (e) { }
    if (!defs.some(q => q.type === 'chute' || q.chuteTip)) out.push('Seu foguete não tem paraquedas.');
    if (!defs.some(q => q.type === 'shield')) out.push('Seu foguete não tem escudo térmico.');
    if (defs.some(q => q.type === 'engine' || q.type === 'srb') && s.twr < 1) out.push('Empuxo insuficiente para decolar (TWR ' + s.twr.toFixed(2) + ').');
    try { const an = Sim.analyze(bw, d); if (an && an.cop && an.aeroMargin < -0.3 && !an.hasFin) out.push('Instável: CP à frente do CM.'); } catch (e) { }
    return out;
  }
  /** detrito = qualquer coisa sem cápsula, cabine de rover ou núcleo robótico (estágios usados, partes de carenagem, ruínas, satélites sem controle) */
  function isDebris(v) { return v.dead || !v.parts.some(p => p.def.type === 'pod'); }
  function flightAlive() { return !!(F && F.w && F.w.vessels.some(q => !q.dead && q.parts.length)); } /* qualquer nave viva no mundo conta (mesmo se a ativa acabou de ser destruída) */
  /** lança a nave do editor na plataforma do mundo atual (estações e satélites em órbita continuam) */
  function addToFlight() {
    try { if (F.w.vessels.filter(v => !v.dead).length >= (F.w.S.maxVessels || 12)) throw new Error('Limite de naves no mundo atingido (use Limpar detritos)'); Sim.launch(F.w, design()); } catch (e) { toast(e.message); return false; }
    F.warpI = 0; F.map = false; F.paused = false; F.over = null; F.focus = null; F.mz = 0; F.zoom = clamp((((F.w.active.b ? F.w.active.b.y1 - F.w.active.b.y0 : 12) + 6) * 1.25) / Math.max(200, window.innerHeight - 70), 0.02, 2); saveFlight(); return true;
  }
  function startFlight() {
    refundJoaquim('Joaquim voltou à colônia (reembolso)');
    const errs = Sim.validateDesign(bw, design());
    if (errs.length) { toast(errs[0]); return false; }
    const w = Sim.makeWorld(clone(cfg)); // congela a configuração durante o voo
    try { Sim.launch(w, design()); } catch (e) { toast(e.message); return false; }
    F = { w, zoom: clamp((((w.active.b ? w.active.b.y1 - w.active.b.y0 : 12) + 6) * 1.25) / Math.max(200, window.innerHeight - 70), 0.02, 2), map: false, mz: 0, focus: null, showPath: true, S: { maxAlt: 0, stages: 0, orbitedHome: false, landedHome: false, orbited: {}, landedOn: {}, visited: {} }, mT: 0, warpI: 0, input: { rot: 0 }, paused: false, last: 0, hudT: 0, msgs: [], over: null, stars: Array.from({ length: 160 }, (_, i) => [(Math.sin(i * 12.9898) * 43758.5453) % 1, (Math.sin(i * 78.233) * 12345.678) % 1, 0.4 + (i % 5) / 6]) };
    if (w.scripts.length) toast('Scripts de mods ativos: ' + w.scripts.map(s => s.mod).join(', '));
    return true;
  }
  function applyGfx() { ui.q = save.gfx === 'low' ? 1 : save.gfx === 'high' ? 2 : 0; ui.qFixed = !!ui.q; if (!ui.q) delete ui.q; document.querySelectorAll('canvas').forEach(c => { if (c.id === 'fc' || c.id === 'bc') fitCanvas(c); }); }
  const TOUR = [
    ['1 · Monte', 'Na aba MONTAR escolha peças na barra de baixo e toque na grade. Motor embaixo, tanques acima, cápsula no topo. O círculo branco (CM) deve ficar acima do triângulo âmbar (empuxo) e abaixo do losango azul (CP) para o foguete voar reto.'],
    ['2 · Estágios', 'Selecione uma peça e use Est −/+ para decidir quando ela ativa. Motores acendem, desacopladores soltam o que está acima, paraquedas armam. Use ANÁLISE para ver o Δv de cada estágio: você precisa de ≈ 4150 m/s no melhor caso; mire em 4500 para a órbita.'],
    ['3 · Decole', 'Em VOAR, toque no botão ESTÁGIO para acender o motor. Depois de 1 km incline devagar para o horizonte com as setas de giro e deixe o SAS segurar o ângulo. Corte o motor quando o apoastro chegar a ~100 km.'],
    ['4 · Órbita', 'No apoastro aponte para o horizonte e queime até o periastro passar de 80 km. Use o MAPA e o botão Nó para planejar manobras; o Δv para a Luna aparece no cartão da órbita.'],
    ['5 · Volte', 'Para voltar, freie até o periastro entrar na atmosfera. Use escudo térmico e paraquedas. Missões pagam fundos e liberam peças novas.']
  ];
  function showTour(i) {
    closeModal(); if (i >= TOUR.length) { save.tour = 1; persist(); return; }
    const [h, p] = TOUR[i]; modal(`<h2>${h}</h2><p>${p}</p><div class="row" style="justify-content:center"><button class="btn" data-act="mclose">Pular</button><button class="btn pri" data-act="tournext" data-i="${i + 1}">${i + 1 >= TOUR.length ? 'Começar!' : 'Próximo'}</button></div>`);
  }
  /** foguete ainda na rampa, nunca decolou e é a única nave: pode ser recolhido sem gastar dinheiro */
  const ABI = { a_solar: '<rect x="3" y="7" width="18" height="10" rx="1"/><path d="M9 7v10M15 7v10M3 12h18M12 17v4"/>', a_legs: '<path d="M12 3v9M12 12L5 20M12 12l7 8M3 20h5M16 20h5"/>', a_rcs: '<circle cx="12" cy="12" r="2.5"/><path d="M12 7V3M12 17v4M7 12H3M17 12h4"/>', a_astro: '<circle cx="12" cy="7" r="4"/><path d="M5 21v-4a4 4 0 014-4h6a4 4 0 014 4v4"/>', a_recall: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>', a_recover: '<path d="M12 4v10M8 10l4 4 4-4M5 20h14"/>', a_fair: '<path d="M12 3c4 4 5 9 5 15H7c0-6 1-11 5-15z"/>', a_pump: '<path d="M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z"/>', a_beam: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>', a_jet: '<path d="M12 3l7 3v6c0 5-3 8-7 9-4-1-7-4-7-9V6z"/>', a_anchor: '<path d="M12 3v15M7 8h10M5 14a7 7 0 0014 0"/>', a_assist: '<path d="M12 3v11M8 10l4 4 4-4"/><circle cx="12" cy="19" r="2"/>', a_claw: '<path d="M6 4v8a6 6 0 0012 0V4"/>', a_rail: '<path d="M4 20L20 4M4 14l6 6M14 4l6 6"/>', a_harpoon: '<path d="M12 3v13M8 12l4 5 4-5M12 17v4"/>' };
  /** relatório de falha: causa + como evitar (a partir da caixa-preta gravada pela simulação) */
  function failReport(v) {
    if (!v || !v.dead || !Sim.diagnose) return '';
    let d; try { d = Sim.diagnose(v.reason, v.bb); } catch (e) { return ''; }
    if (!d || !d.cause) return '';
    return '<p class="failcause">' + esc(d.cause) + '</p>' + (d.tips.length ? '<div class="failtips"><b>Como evitar</b><ul>' + d.tips.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul></div>' : '');
  }
  function canRecall() { if (!F || !F.w || F.over) return false; const vs = F.w.vessels.filter(q => !q.dead && q.parts.length); return vs.length === 1 && vs[0] === F.w.active && !!vs[0].landed && !vs[0].flew && F.w.vessels.length === 1; }
  /** pousado e parado no planeta de origem, único veículo: pode ser recuperado (50% do valor na carreira) */
  function canRecover() { if (!F || !F.w || F.over || canRecall()) return false; const v = F.w.active; if (!v || v.dead || !v.parts.length || !v.landed || v.body !== F.w.rootId) return false; const B = F.w.bodies[v.body]; return Math.hypot(v.vx + (B.omega || 0) * v.y, v.vy - (B.omega || 0) * v.x) < 3; }
  /** recuperar pousado no planeta de origem: metade do valor das peças que voltaram (não depende de quanto foi pago neste voo, que se perde ao retomar) */
  const recoverValue = v => Math.round(0.5 * v.parts.reduce((s, p) => s + ((p.def && p.def.cost) || 0), 0)); // a nave ativa pousada e parada no planeta de origem (estágios soltos por perto não impedem mais)
  let PAID = 0; const FKEY = WR ? WR.flightKeyFor(W0.id) : 'orbitforge.flight';
  function saveFlight() {
    try {
      if (!F || !F.w.active) { localStorage.removeItem(FKEY); return; }
      const prev = F.w.active; let sv = prev;
      if (F.over || prev.dead) { sv = F.w.vessels.find(q => !q.dead && q !== prev && q.parts.length); if (!sv) { localStorage.removeItem(FKEY); return; } } // a nave ativa acabou: o mundo continua com outra viva (satélites e estações não somem)
      F.w.active = sv;
      try { const txt = JSON.stringify({ v: 1, ver: 1, w: Sim.serialize(F.w), S: F.S, zoom: F.zoom, saved: Date.now() }); try { const pv = localStorage.getItem(FKEY); if (pv) localStorage.setItem(FKEY + '.bak', pv); } catch (e2) { } localStorage.setItem(FKEY, txt); } finally { F.w.active = prev; }
    } catch (e) { }
  }
  function savedFlight() { for (const k of [FKEY, FKEY + '.bak']) { try { const o = JSON.parse(localStorage.getItem(k) || 'null'); if (o && o.v === 1 && o.w) return o; } catch (e) { } } return null; }
  function clearFlight() { try { localStorage.removeItem(FKEY); localStorage.removeItem(FKEY + '.bak'); } catch (e) { } }
  function resumeFlight() {
    const o = savedFlight(); if (!o) return false;
    try {
      const w = Sim.restore(clone(cfg), o.w); if (!w.active) throw new Error('sem nave');
      F = { w, zoom: o.zoom || 0.5, map: false, mz: 0, focus: null, showPath: true, S: o.S || { maxAlt: 0, stages: 0, orbitedHome: false, landedHome: false, orbited: {}, landedOn: {}, visited: {} }, mT: 0, warpI: 0, input: { rot: 0 }, paused: false, last: 0, hudT: 0, msgs: [], over: null, stars: Array.from({ length: 160 }, (_, i) => [(Math.sin(i * 12.9898) * 43758.5453) % 1, (Math.sin(i * 78.233) * 12345.678) % 1, 0.4 + (i % 5) / 6]) };
      F.paused = true; return true; // abre pausado: o loop mostra o menu de pausa
    } catch (e) { clearFlight(); toast('Voo salvo corrompido'); return false; }
  }
  function viewFlight(m) {
    if (!F) {
      const o = savedFlight();
      m.innerHTML = '<div class="scroll"><div class="card">' + (o ? '<h2>Voo salvo</h2><p>Você tem um voo em andamento (salvo em ' + new Date(o.saved).toLocaleString() + ').</p><div class="row"><button class="btn pri" data-act="fresume">Continuar voo</button><button class="btn dng" data-act="fdiscard2">Descartar</button></div>' : 'Nenhum voo ativo.') + '</div></div>'; return;
    }
    m.innerHTML = `<canvas id="fc"></canvas><div class="hud" id="hud"></div><canvas id="dial" width="176" height="176"></canvas>
      <div class="panel rotpan" style="left:8px;bottom:8px;padding:4px;display:flex;gap:8px">
        <button class="btn fbtn" style="position:static" data-hold="1"><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v5h5"/></svg></button><button class="btn fbtn" style="position:static" data-hold="-1"><svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-3-6.2"/><path d="M20 4v5h-5"/></svg></button></div>
      <div class="slider" id="thr"><span>GÁS</span><div class="fill" id="thrf"></div></div>
      <div class="panel" id="ctl" style="right:12px;top:8px;padding:4px;display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;max-width:calc(100% - 262px)">
        <button class="btn ib" data-act="pause" aria-label="${hudLean() ? 'Menu' : 'Pausar'}" title="${hudLean() ? 'Menu' : 'Pausar'}">${hudLean() ? '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>' : IC.pause}</button><button class="btn ib" data-act="map" id="bmap" aria-label="Mapa" title="Mapa">${IC.map}</button>
        <button class="btn ib" data-act="pop_man" data-popbtn="1" id="bnode" aria-label="Manobra" title="Manobra">${IC.maneuver}</button><button class="btn" data-act="pop_sas" data-popbtn="1" id="bsas" aria-label="Piloto automático">SAS</button>
        <button class="btn ib" data-act="wdn" aria-label="Tempo mais lento" title="Tempo mais lento">${IC.slow}</button><button class="btn" id="bwarp" data-act="w1" aria-label="Velocidade normal">x1</button><button class="btn ib" data-act="wup" aria-label="Tempo mais rápido" title="Tempo mais rápido">${IC.fast}</button>
        <button class="btn ib ${save.hide && save.hide.f ? '' : 'on'}" data-act="infof" id="binf" aria-label="Mostrar ou ocultar informações" title="Informações">${IC.info}</button><button class="btn ib" data-act="pop_fmore" data-popbtn="1" id="bmore" aria-label="Mais" title="Mais">${IC.more}</button></div>
      <div class="fuelbar" id="fuelbar"><span>COMB.</span><div class="ff" id="fuelf"></div></div>
      <div class="mapbar" id="mapbar"></div>
      <div class="panel nodepan" id="nodepan" style="display:none"></div>
      <button class="btn pri fbtn" style="right:12px;bottom:12px;width:84px;height:84px;font-size:15px" data-act="stage" id="bstage">ESTÁGIO</button>
      <button class="btn ib" style="position:absolute;right:108px;bottom:10px;min-width:40px;min-height:40px;width:40px;height:40px" data-act="tmax" aria-label="Aceleração máxima" title="Aceleração máxima">${IC.max}</button><button class="btn ib" style="position:absolute;right:108px;bottom:54px;min-width:40px;min-height:40px;width:40px;height:40px" data-act="tcut" aria-label="Cortar aceleração" title="Cortar aceleração">${IC.cut}</button>
      <button class="btn pri" style="position:absolute;right:108px;bottom:100px;display:none" data-act="dock" id="bdock">ACOPLAR</button>
      <div id="danger" role="alert" aria-live="assertive"></div><div id="leanmsg" aria-live="polite"></div><button class="btn" id="leanless" data-act="leanfull">▲ Menos dados</button><div id="abar" style="position:absolute;left:8px;bottom:84px;display:flex;flex-direction:column;gap:3px;align-items:flex-start;max-width:150px"></div>
      <div id="drvp" class="panel" style="display:none;left:8px;bottom:8px;padding:4px;gap:8px"><button class="btn fbtn" style="position:static" data-drv="-1" aria-label="Dirigir para a esquerda"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button class="btn fbtn" style="position:static" data-drv="1" aria-label="Dirigir para a direita"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button><span id="drvi" style="align-self:center;font-size:11px;min-width:64px"></span></div>
      <div id="rcsp" class="rcsp" style="display:none"><button class="btn" data-hold="1" style="grid-area:q" aria-label="Girar anti-horário">↺</button><button class="btn" data-rcs="ty:1" style="grid-area:u">▲</button><button class="btn" data-hold="-1" style="grid-area:e" aria-label="Girar horário">↻</button><button class="btn" data-rcs="tx:-1" style="grid-area:l">◀</button><span style="grid-area:c">RCS</span><button class="btn" data-rcs="tx:1" style="grid-area:r">▶</button><button class="btn" data-rcs="ty:-1" style="grid-area:d">▼</button></div>`;
    const cv = $('#fc');
    gestures(cv, {
      zoom: k => { k = Math.pow(k, 0.8); if (F.map) { if (!F.focus) F.follow = true; } if (F.map) F.mz = clamp(F.mz * k, F.mzMin || 0.05, F.mzMax || 1e9); else F.zoom = clamp(F.zoom * k, 0.01, 6000); },
      pan: (dx, dy) => { if (F.map) { F.pan = F.pan || [0, 0]; F.pan[0] += dx * dpr(); F.pan[1] += dy * dpr(); } }
    });
    const thr = $('#thr'), setT = e => { const r = thr.getBoundingClientRect(); if (F.w.active) F.w.active.throttle = clamp(1 - (e.clientY - r.top) / r.height, 0, 1); };
    let tdown = false; thr.onpointerdown = e => { tdown = true; thr.setPointerCapture(e.pointerId); setT(e); }; thr.onpointermove = e => { if (tdown) setT(e); }; thr.onpointerup = () => { tdown = false; };
    m.querySelectorAll('[data-drv]').forEach(b => { const v = +b.dataset.drv; b.onpointerdown = e => { b.setPointerCapture(e.pointerId); F.input.drive = v; }; b.onpointerup = b.onpointercancel = () => { F.input.drive = 0; }; });
    m.querySelectorAll('[data-hold]').forEach(b => { const v = +b.dataset.hold; b.onpointerdown = e => { b.setPointerCapture(e.pointerId); F.input.rot = v; }; b.onpointerup = b.onpointercancel = () => { F.input.rot = 0; }; });
    m.querySelectorAll('[data-rcs]').forEach(b => { const [k, val] = b.dataset.rcs.split(':'); b.onpointerdown = e => { b.setPointerCapture(e.pointerId); F.input[k] = +val; }; b.onpointerup = b.onpointercancel = () => { F.input[k] = 0; }; });
    F.last = performance.now(); raf = requestAnimationFrame(loop);
  }
  const SAS = ['hold', 'pro', 'retro', 'radial', 'antiradial', 'target', 'node', 'off'], SASN = { node: 'MANOBRA', target: 'ALVO', hold: 'MANTER', pro: 'PRÓGRADO', retro: 'RETRÓGRADO', radial: 'RADIAL +', antiradial: 'RADIAL −', off: 'DESLIGADO' };
  // interface nova (teste 0.35): centro espacial no lugar das abas, luz 3D nas peças, tripulação própria, montador com um foguete + lista de salvos.
  // Vale para o aparelho (não para o mundo): fica no localStorage.
  const UI2_DEFAULT = false;
  const ui2 = () => { try { const v = localStorage.getItem('of.ui2'); return v == null ? UI2_DEFAULT : v === '1'; } catch (e) { return UI2_DEFAULT; } };
  function applyUi2() { document.body.classList.toggle('ui2', ui2()); if (window.OFGfx && OFGfx.setLight) OFGfx.setLight(ui2()); }
  const HUD_DEFAULT = 'completa'; // interface de voo enxuta (teste 0.34): poucos botões, 2 números grandes, avisos no meio da tela; 'completa' = a de antes
  const hudModeLbl = () => hudLean() ? 'Painel de voo: Enxuto' : 'Painel de voo: Completo';
  const hudLean = () => (save.hudMode || HUD_DEFAULT) === 'limpa'; // padrão: completa (também na interface nova); a enxuta é escolha em Ajuda/Pausa
  function warpLevels() { return cfg.settings.warp || [1]; }
  function fmtWarp(x) { return x >= 1e6 ? +(x / 1e6).toFixed(1) + 'M' : x >= 1e5 ? Math.round(x / 1e3) + 'k' : String(x); } // ×2 000 000 vira x2M: cabe no botão
  const HINTS = [
    ['h_maxq', (v, el) => !v.landed && v.heatTol && el.alt > 2000 && el.alt < 22000 && Math.hypot(v.vx, v.vy) > 350 && v.throttle > 0.85 && v.T > 0.45 * v.heatTol && v.T > 350, 'Pressão máxima: o ar esquenta a cápsula. Reduza um pouco a aceleração até passar de ~25 km, depois volte ao máximo.'],
    ['h_heat', (v, el) => !v.landed && v.heatTol && v.T > 0.75 * v.heatTol && v.T > 600, 'Superaquecendo! Reduza a aceleração (barra ACEL.) até a TEMP. cair, ou a nave será destruída.'],
    ['h_land', (v, el) => { if (v.landed || el.alt > 2500 || el.alt < 30 || v.parts.some(p => (p.def.type === 'chute' || !!p.def.chuteTip))) return false; const r = Math.hypot(v.x, v.y) || 1; return (v.vx * v.x + v.vy * v.y) / r < -30 && v.parts.some(p => p.def.type === 'engine' && p.active !== false); }, 'Chão chegando rápido: use SAS “RETRÓGRADO”, acenda o motor e freie até ficar abaixo de ~8 m/s antes de tocar o solo.'],
    ['h_empty', (v, el) => !v.landed && v.stageIdx < 99 && v.age > 5 && Sim.currentDv(F.w, v) === 0, 'Combustível do estágio acabou: toque em ESTÁGIO para soltar o estágio vazio e seguir para o próximo.'],
    ['h_nosig', (v, el) => v.age > 4 && v.body !== F.w.rootId && F.w.S.commsMode !== false && !Sim.hasSignal(F.w, v), 'SEM SINAL: o alcance entre duas naves é √(alcance A × alcance B). Longe da Terra, ponha um relé em órbita com antena grande (Antena parabólica) e uma antena grande nesta nave. Corpos no meio bloqueiam o sinal.'],
    ['h_stage', (v, el) => v.landed && v.age < 3 && v.stageIdx < 99, 'Toque em ESTÁGIO (botão redondo) para acender o motor e decolar.'],
    ['h_turn', (v, el) => !v.landed && el.alt > 800 && el.alt < 30000, 'Acima de 1 km, incline devagar com os botões de giro (↺ ↻) rumo ao horizonte. SAS “MANTER” segura o ângulo.'],
    ['h_ap', (v, el) => el.bound && el.apAlt > 60000 && el.peAlt < 0 && v.throttle > 0, 'Quando o APOASTRO passar de ~100 km, corte o motor (CORTA) e deixe a nave subir.'],
    ['h_circ', (v, el) => el.bound && el.apAlt > 90000 && el.peAlt < 0 && v.throttle === 0 && el.alt > 70000, 'Perto do apoastro, aponte para o horizonte (SAS “PROGRADE”) e acenda o motor até o PERIASTRO passar de 80 km.'],
    ['h_dock', (v, el) => !!Sim.dockCandidate(F.w, v), 'Portas alinhadas e devagar: toque em ACOPLAR para unir as naves.'],
    ['h_near', (v, el) => { const o = Sim.nearestVessel(F.w, v, 300); return !!o && !v.landed && v.parts.some(p => p.def.port) && o.parts.some(p => p.def.port); }, 'Outra nave com porta por perto: use SAS “ALVO” para alinhar e o direcional RCS (▲◀▶▼) para aproximar devagar.'],
    ['h_orbit', (v, el) => el.stable, 'Órbita estável! Abra MISSÕES para coletar recompensas, ou use MAPA para planejar a viagem à Lua.'],
    ['h_chute', (v, el) => !v.landed && el.alt < 9000 && v.vy * v.y / Math.max(1, Math.hypot(v.x, v.y)) + v.vx * v.x / Math.max(1, Math.hypot(v.x, v.y)) < -40 && v.parts.some(p => (p.def.type === 'chute' || !!p.def.chuteTip)), 'Descendo rápido: o paraquedas abre sozinho abaixo da altitude dele. Reduza a velocidade para pousar a menos de 8 m/s.']
  ];
  // tutorial guiado: anel de destaque no controle certo e avanço automático quando o jogador faz a ação
  const GUIDE = [
    { sel: '#bstage', t: 'Toque em ESTÁGIO para acender o motor e decolar.', ok: v => !v.landed },
    { sel: '.rotpan', t: 'Acima de 1 km, gire devagar para o horizonte com estes dois botões.', ok: v => Math.abs(v.ang) > 0.25 },
    { sel: '#thr', t: 'Arraste a barra GÁS para baixo para reduzir a potência.', ok: v => !v.landed && v.throttle < 0.85 },
    { sel: '#bmap', t: 'Abra o MAPA para ver a sua órbita.', ok: () => F.map },
    { sel: '#bmap', t: 'Muito bem! Toque em MAPA de novo para voltar. As MISSÕES dão as próximas metas.', ok: () => !F.map, last: true }
  ];
  function guideTick(v) {
    let g = $('#guide');
    const active = !save.guide && ui.screen === 'flight' && F && !F.over && (!navigator.webdriver || /[?&]guide=1/.test(location.search));
    if (!active) { if (g) g.remove(); const r = $('#gring'); if (r) r.remove(); return false; }
    F.guideI = F.guideI || 0; const st = GUIDE[F.guideI];
    if (!st) { save.guide = 1; persist(); return false; }
    if (!g) { $('#main').insertAdjacentHTML('beforeend', '<div id="gring"></div><div id="guide" class="panel"><div id="gtxt"></div><div class="row" style="justify-content:flex-end;margin-top:6px"><button class="btn" data-act="gskip">Pular treino</button></div></div>'); g = $('#guide'); }
    if (g.dataset.i !== String(F.guideI)) { g.dataset.i = F.guideI; $('#gtxt').textContent = st.t; }
    const el = document.querySelector(st.sel), ring = $('#gring');
    if (el && el.offsetWidth) { const q = el.getBoundingClientRect(), m = $('#main').getBoundingClientRect(); Object.assign(ring.style, { display: 'block', left: q.left - m.left - 6 + 'px', top: q.top - m.top - 6 + 'px', width: q.width + 12 + 'px', height: q.height + 12 + 'px' }); } else ring.style.display = 'none';
    if (st.ok(v, F)) { if (st.last) { save.guide = 1; persist(); toast('Treino concluído'); } else F.guideI++; }
    return true;
  }
  // telemetria: amostras a cada 0,5 s de simulação (decimadas se passar de 1200), mostradas em gráficos depois do voo
  // força G sentida pela tripulação (aceleração própria = variação da velocidade menos a gravidade do corpo), média de 0,5 s. Acima do limite
  // do piloto (8 G; 10 G com o traje Piloto G) por 1,5 s, a tripulação desmaia 5 s: os comandos de giro e RCS não respondem (o SAS segue)
  const NOIN = { rot: 0, drive: 0, tx: 0, ty: 0 };
  function gTrack(w, v, h) { const B = w.bodies[v.body], r = Math.hypot(v.x, v.y) || 1, k = B.mu / (r * r * r); let g = F.gst; if (!g || g.id !== v.id || g.body !== v.body) { F.gst = { id: v.id, body: v.body, vx: v.vx, vy: v.vy, e: 0, over: 0, faint: (g && g.faint) || 0 }; return; }
    const ax = (v.vx - g.vx) / h + k * v.x, ay = (v.vy - g.vy) / h + k * v.y; g.vx = v.vx; g.vy = v.vy; const G = Math.min(40, Math.hypot(ax, ay) / 9.81); g.e += (G - g.e) * Math.min(1, h / 0.5);
    if (g.faint > 0) { g.faint -= h; if (g.faint <= 0) { g.faint = 0; toast('A tripulação acordou'); } return; }
    const crewed = !!F.crewOn, tol = F.gTol || 8; if (crewed && g.e > tol) { g.over += h; if (g.over > 1.5) { g.over = 0; g.faint = 5; F.input.rot = 0; F.input.tx = 0; F.input.ty = 0; toast('Tripulação desmaiou com ' + g.e.toFixed(1).replace('.', ',') + ' G: sem controle por 5 s'); window.OFAudio && OFAudio.sfx('alarm'); buzz('boom'); } } else g.over = Math.max(0, g.over - h); }
  // uma vez por segundo: quem está a bordo (cápsula com tripulação), limite de G do piloto e antena longa (+40% no alcance básico do rádio da nave)
  function crewTick(w, now) { const a = w.active; if (!a) return; if (!F.crewT || now - F.crewT > 1000) { F.crewT = now; const C = window.OFCrew, pod = !!(window.OFAstro && OFAstro.hasPod(a)), on = pod && !!C && C.count() > 0; F.crewOn = on; const W = on && C.walker ? C.walker() : null; F.gTol = W ? W.gear.gTol : 8; const ant = on && C.anyAcc && C.anyAcc('ant'); if (ant) a.crewRadio = 1.4; else if (a.crewRadio) delete a.crewRadio;
      const sk = on && C.skills ? C.skills() : {}, ids = Object.keys(sk); F.sk = sk; if (ids.length) { a.sk = {}; for (const k of ids) a.sk[k] = true; } else if (a.sk) delete a.sk;
      if (ids.length && !F.skSaid) { F.skSaid = true; F.msgs.push({ t: now, text: 'Tripulação a bordo: ' + ids.map(k => sk[k]).join(', ') }); }
      if (on && !a.dead) { const Bd = w.bodies[a.body]; if (a.body !== w.rootId || Math.hypot(a.x, a.y) - Bd.radius > (Bd.atmo.height || 0)) F.spaceUp = true; } // para o XP de voo
      F.dvRows = sk[7] && !a.dead && Sim.stageDvLeft ? Sim.stageDvLeft(w, a) : null; F.wins = sk[25] && Sim.planetWindows ? Sim.planetWindows(w, a) : null; }
    let el = document.getElementById('gfaint'); const g = F.gst, tol = F.gTol || 8, k = !g || !F.crewOn ? 0 : g.faint > 0 ? 0.88 : clamp((g.e - 0.7 * tol) / (0.3 * tol), 0, 1) * 0.5; if (!el && k > 0) { el = document.createElement('div'); el.id = 'gfaint'; el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:25;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 25%,rgba(0,0,0,.95) 75%);opacity:0;transition:opacity .25s'; document.body.appendChild(el); } if (el) { const o = k.toFixed(2); if (el.style.opacity !== o) el.style.opacity = o; } }
  function sampleTel(w, v) {
    const T = F.tel = F.tel || { t: [], alt: [], spd: [], g: [], last: -1e9, step: 0.5, t0: w.t };
    if (w.t - T.last < T.step) return; T.last = w.t; const Bd = w.bodies[v.body];
    T.t.push(w.t - T.t0); T.alt.push(Math.hypot(v.x, v.y) - Bd.radius); T.spd.push(Math.hypot(v.vx + (Bd.omega || 0) * v.y, v.vy - (Bd.omega || 0) * v.x)); T.g.push((v.thrustN || 0) / (v.m || 1) / 9.81);
    if (T.t.length > 1200) { for (const k of ['t', 'alt', 'spd', 'g']) T[k] = T[k].filter((_, i) => i % 2 === 0); T.step *= 2; }
  }
  function drawChart(cv, xs, ys, col, fmtY) {
    const c = cv.getContext('2d'), W = cv.width, H = cv.height, pl = 46, pr = 8, pt = 6, pb = 16; c.clearRect(0, 0, W, H);
    const x0 = xs[0] || 0, x1 = Math.max(xs[xs.length - 1] || 1, x0 + 1), ymax = Math.max(...ys, 1e-9), ymin = Math.min(0, ...ys), sx = x => pl + (x - x0) / (x1 - x0) * (W - pl - pr), sy = y => H - pb - (y - ymin) / (ymax - ymin || 1) * (H - pb - pt);
    c.strokeStyle = 'rgba(120,150,190,.22)'; c.lineWidth = 1; c.font = '10px system-ui'; c.fillStyle = '#8a97a8'; c.textAlign = 'right';
    for (let k = 0; k <= 3; k++) { const y = ymin + (ymax - ymin) * k / 3, yy = sy(y); c.beginPath(); c.moveTo(pl, yy); c.lineTo(W - pr, yy); c.stroke(); c.fillText(fmtY(y), pl - 4, yy + 3); }
    c.textAlign = 'center'; c.fillText(fmtT(x0), pl, H - 3); c.fillText(fmtT(x1), W - pr - 10, H - 3);
    if (xs.length < 2) return; c.beginPath(); xs.forEach((x, i) => (i ? c.lineTo(sx(x), sy(ys[i])) : c.moveTo(sx(x), sy(ys[i])))); c.strokeStyle = col; c.lineWidth = 2; c.stroke();
    c.lineTo(sx(x1), sy(ymin)); c.lineTo(sx(x0), sy(ymin)); c.closePath(); c.fillStyle = rgba2(col, 0.14); c.fill();
  }
  const rgba2 = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
  function openTel() {
    const T = F && F.tel; if (!T || T.t.length < 2) return toast('Sem dados de telemetria ainda');
    const mx = a => Math.max(...a), rows = [['Altitude', T.alt, '#6fbf73', v => fmtD(v)], ['Velocidade', T.spd, '#d9a441', v => v.toFixed(0) + ' m/s'], ['Aceleração do motor', T.g, '#e8602c', v => v.toFixed(1) + ' g']];
    modal('<h2>Telemetria</h2><p>Máx. altitude <b>' + fmtD(mx(T.alt)) + '</b> · máx. velocidade <b>' + mx(T.spd).toFixed(0) + ' m/s</b> · máx. aceleração <b>' + mx(T.g).toFixed(1) + ' g</b> · duração <b>' + fmtT(T.t[T.t.length - 1]) + '</b></p>' + rows.map((r, i) => '<h3>' + r[0] + '</h3><canvas id="tc' + i + '" width="320" height="104" style="position:static;width:100%;height:104px;background:#0b1017;border-radius:6px"></canvas>').join('') + '<div class="row" style="justify-content:center;margin-top:8px"><button class="btn pri" data-act="mclose">Fechar</button></div>');
    rows.forEach((r, i) => drawChart($('#tc' + i), T.t, r[1], r[2], r[3]));
  }
  function trackHints(now, w) {
    const v = w.active; if (!v || v.dead || F.over) return; if (guideTick(v)) return;
    if (F.map) { const cc = $('#coach'); if (cc && cc.classList.contains('show')) cc.classList.remove('show'); return; }
    save.hints = save.hints || {}; if (F.coachId === 'h_stage' && !v.landed) { $('#coach').classList.remove('show'); F.coachUntil = 0; F.coachId = null; }
    if (F.coachUntil && now < F.coachUntil) return;
    const el = Sim.elements(w, v), B = w.bodies[v.body]; el.alt = Sim.groundAlt ? Sim.groundAlt(w, v) : Math.hypot(v.x, v.y) - B.radius; // altitude acima do chão (com relevo)
    if (F.map) return; // dicas não cobrem a barra do mapa
    for (const [id, cond, text] of HINTS) {
      if (save.hints[id]) continue; let ok = false; try { ok = cond(v, el); } catch (e) { }
      if (ok) { save.hints[id] = 1; persist(); const c = $('#coach'); c.textContent = text; c.classList.add('show'); F.coachUntil = now + 7000; F.coachId = id; clearTimeout(trackHints.t); trackHints.t = setTimeout(() => c.classList.remove('show'), 7000); return; }
    }
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (ui.screen !== 'flight' || !F) return;
    const w = F.w, dtRaw = Math.max(0, (now - F.last) / 1000), dt = Math.min(0.05, dtRaw); F.last = now;
    let restoreView = null, viewA = 0, viewDt = 0;
    // qualidade adaptativa: se o aparelho não sustenta ~30 fps, reduz a resolução de desenho
    F.ema = (F.ema || 0.016) * 0.95 + Math.min(0.2, dt) * 0.05;
    if (!ui.qFixed && F.ema > 0.036 && (ui.q || QDEF) > 1 && now - (F.qT || 0) > 3000) { ui.q = (ui.q || QDEF) > 1.5 ? 1.5 : 1; F.qT = now; F.ema = 0.016; const cv = document.querySelector('canvas'); document.querySelectorAll('canvas').forEach(fitCanvas); }
    { const co = $('#coach'); if (co && co.classList.contains('show') && (F.over || F.pauseModal || document.querySelector('#main .overlay'))) co.classList.remove('show'); }
    if (F.paused && !F.over && !F.pauseModal && !$('.overlay')) {
      F.pauseModal = true; saveFlight();
      modal(pauseHtml());
    }
    if (F.paused || F.over) { if (F.stp) OFStep.reset(F.stp); }
    if (!F.paused && !F.over) {
      const a = w.active;
      if (a && a.sas === 'node') { // SAS MANOBRA: aponta para a direção da queima do nó (prógrado*pro + radial*rad na posição do nó)
        const ni = F.node ? nodeInfo(a) : null;
        if (!ni) { a.sas = 'hold'; a.nodeAng = null; toast('Sem nó de manobra: SAS em MANTER'); }
        else { const st = Sim.stateAtNu(ni.el, F.node.nu), sp = Math.hypot(st.vx, st.vy) || 1, dx = (st.vx / sp) * F.node.pro + (st.x / st.r) * F.node.rad, dy = (st.vy / sp) * F.node.pro + (st.y / st.r) * F.node.rad; if (Math.hypot(dx, dy) > 1e-6) a.nodeAng = Math.atan2(-dx, dy); }
      }
      if (F.autoWarp) { // "Ir ao Ap/Pe": escolhe o maior nível que ainda deixa ~2 s de tempo real até o evento e desliga ao chegar
        const aw = F.autoWarp; let et = a && !a.landed && !a.dead ? Sim.eventTimes(w, a) : null;
        if (aw.kind === 'nd') { const ni = a && !a.landed && !a.dead ? nodeInfo(a) : null; et = ni && ni.eta != null ? { nd: ni.eta - (ni.burn || 0) / 2 - 15 } : null; } // chega 15 s antes do início da queima
        if (!et || Sim.fine(w, a) || a.throttle > 0) { F.autoWarp = null; F.warpI = 0; toast('Salto de tempo cancelado'); }
        else { const t = et[aw.kind]; if (t < 2.5 || (aw.t0 !== undefined && t > aw.t0 + 5)) { F.autoWarp = null; F.warpI = 0; toast(aw.kind === 'ap' ? 'Chegou ao apoastro' : aw.kind === 'nd' ? 'Hora de começar a manobra' : 'Chegou ao periastro'); } else { aw.t0 = t; const lv = warpLevels(); let i = 0; for (let k = 0; k < lv.length; k++) if (lv[k] <= t / 2) i = k; F.warpI = i; } }
      }
      let warp = warpLevels()[F.warpI] || 1;
      // Paraquedas aberto e inflado, sem empuxo: a descida é lenta e estável, então o tempo pode ser acelerado até ×100 (a física não muda: só o limite de warp).
      const chuteOpen = !!(a && !a.dead && !a.landed && !(a.throttle > 0) && a.parts.some(p => (p.def.type === 'chute' || !!p.def.chuteTip) && p.deployed && (p.infl == null || p.infl > 0.99)));
      const chuteMax = Math.max(...warpLevels().filter(x => x <= 100));
      if (a && warp > 5 && (Sim.fine(w, a) || a.throttle > 0) && !(chuteOpen && warp <= chuteMax)) { F.warpI = chuteOpen ? warpLevels().indexOf(chuteMax) : Math.max(0, warpLevels().findIndex(x => x > 5) - 1); warp = warpLevels()[F.warpI]; toast('Warp alto só no espaço, sem empuxo (ou com paraquedas aberto)'); }
      if (warp > 10 && a) { a.throttle = 0; }
      // Aproximação do solo/atmosfera: limita o salto de tempo por quadro a 1/4 do tempo restante até a zona de passo fino (evita atravessar a atmosfera num único quadro).
      if (a && warp > 5 && !a.landed) {
        const Bd = w.bodies[a.body], r = Math.hypot(a.x, a.y) || 1, alt = Sim.groundAlt ? Sim.groundAlt(w, a) : r - Bd.radius, fineAlt = Math.max((Bd.atmo.height || 0) + 3000, 4000), vr = (a.x * a.vx + a.y * a.vy) / r;
        if (vr < -1 && alt > fineAlt) { const lim = Math.max(5, 0.25 * ((alt - fineAlt) / -vr) / Math.max(dt, 1e-3)); if (warp > lim) { warp = lim; if (!F.warpLim || now - F.warpLim > 15000) toast('Aceleração reduzida: aproximando do solo'); F.warpLim = now; } }
      }
      // Descendo de paraquedas: o salto de tempo por quadro nunca passa de 20% do tempo restante até o chão (chega ao solo no máximo a ×5).
      if (chuteOpen && warp > 5) {
        const Bd = w.bodies[a.body], r = Math.hypot(a.x, a.y) || 1, alt = Sim.groundAlt ? Sim.groundAlt(w, a) : r - Bd.radius, vr = (a.x * a.vx + a.y * a.vy) / r;
        if (vr < -0.5) { const lim = Math.max(5, 0.2 * (Math.max(alt, 0) / -vr) / Math.max(dt, 1e-3)); if (warp > lim) { warp = lim; if (!F.warpLim || now - F.warpLim > 15000) toast('Aceleração reduzida: aproximando do solo'); F.warpLim = now; } }
      }
      // Passo fixo (1/60 s) com acumulador: a física avança em passos idênticos qualquer que seja o FPS; o desenho interpola entre o passo anterior e o atual.
      const stp = F.stp || (F.stp = OFStep.create());
      crewTick(w, now); const adv = OFStep.advance(stp, w, dtRaw, h => { Sim.stepWorld(w, h * warp, F.gst && F.gst.faint > 0 ? NOIN : F.input); if (warp <= 1.5 && w.active && !w.active.dead) gTrack(w, w.active, h); if (w.active && !w.active.dead) sampleTel(w, w.active); });
      if (!(w.active && !w.active.dead) || warp > 5) stp.haveNext = false; // sem interpolação em warp alto ou sem nave viva
      else { viewA = adv.alpha; viewDt = stp.h * warp; }
      if (w.active) { // efeitos e partículas usam a vista interpolada (posição suave); a lógica de jogo abaixo usa o estado real
        const X = gx(now), rv = OFStep.view(stp, w, viewA, viewDt);
        try { window.OFGfx.emit(X, dt, warp); window.OFGfx.fxUpdate(X, dt * (warp > 1.5 ? 0 : 1)); } finally { rv(); }
      }
      for (const e of w.events.splice(0)) { F.msgs.push({ t: now, text: e.msg }); if (e.kind === 'crash' && w.active && e.vid === w.active.id) F.over = { title: 'Nave destruída', text: e.msg }; if (e.kind === 'land' && e.vid === (w.active && w.active.id)) { toast(e.msg); if (career() && !F.recovered && w.active.body === w.rootId && !w.active.dead) { F.recovered = true; const rec = Math.round(partsValue(w.active) * 0.5); save.funds += rec; persist(); F.msgs.push({ t: now, text: 'Recuperado: +' + money(rec) }); toast('Nave recuperada: +' + money(rec)); } if (F.crewOn && window.OFCrew && OFCrew.flightXp && !w.active.dead) { F.xpB = F.xpB || {}; const bid = w.active.body, home = bid === w.rootId, n = home ? (F.spaceUp && !F.xpB[bid] ? 30 : 0) : (!F.xpB[bid] ? 40 : 0); if (n) { F.xpB[bid] = 1; const ms = OFCrew.flightXp(n); F.msgs.push({ t: now, text: 'Tripulação: +' + n + ' XP' + (F.sk && F.sk[41] ? ' (Líder: +25%)' : '') }); ms.forEach(m => F.msgs.push({ t: now, text: m })); } }
          if (w.active.body === w.rootId && !w.active.dead && window.OFAstro && OFAstro.deliver) { const r = OFAstro.deliver(w.active); if (r) { save.funds += r.pay; persist(); const t2 = (r.n > 1 ? r.n + ' amostras de solo entregues' : 'Amostra de solo entregue') + ': +' + money(r.pay); F.msgs.push({ t: now, text: t2 }); setTimeout(() => toast(t2), 1600); window.OFAudio && OFAudio.sfx('coin'); } } window.OFAudio && OFAudio.sfx('land'); } if (e.kind === 'stage') F.S.stages++; if (e.kind === 'dock') F.S.docked = true; if (e.snd && w.active && e.vid === w.active.id && window.OFAudio) OFAudio.sfx(e.snd); }
      { const ca = w.active, A = save.alien;
        if (ca && !ca.dead) {
          const Bc = w.bodies[ca.body];
          if (ca.landed && Bc && Bc.colony) { // a colônia fica sob uma cúpula de vidro: só se entra pela eclusa, a pé (astronauta) ou de rover
            let dd = ca.surf - Bc.colony.surf; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); const dist = Math.abs(dd) * Bc.radius, door = roverAtDoor(ca);
            if (door && !F.colDoorSeen && !ui.modal) { F.colDoorSeen = true; F.colSeen = true; enterColony(); }
            else if (!door) { F.colDoorSeen = false; if (dist < Bc.colony.radius && !F.colSeen) { F.colSeen = true; toast(isRover(ca) ? 'Leve o rover até a eclusa, na borda da cúpula.' : 'A colônia fica dentro de uma cúpula. Entre pela eclusa, a pé ou de rover.'); } else if (dist > Bc.colony.radius * 1.6) F.colSeen = false; }
          } else if (!ca.landed) { F.colSeen = false; F.colDoorSeen = false; }
          if (ca.landed && ca.body === w.rootId) { if (ca.joaquim && !A.joaquim) { A.joaquim = true; A.pending = 0; persist(); renderNav(); F.msgs.push({ t: now, text: 'Joaquim chegou à Terra! Veja a aba JOAQUIM' }); toast('Joaquim chegou à Terra! Nova aba: JOAQUIM'); ca.joaquim = false; } if (ca.rocks > 0) { A.rocks += Math.floor(ca.rocks); ca.rocks = 0; persist(); F.msgs.push({ t: now, text: 'Pedras entregues: ' + Math.round(A.rocks) + ' kg no total' }); } }
        }
        const jv = w.vessels.find(q => q.joaquim && !q.dead); if (jv) F.jid = jv.id; else if (F.jid != null || A.pending > 0) { F.jid = null; if (A.pending > 0 && !A.joaquim) refundJoaquim('A nave com o Joaquim foi destruída: ele voltou à colônia. Reembolso feito.'); }
      }
      for (const q of w.vessels) if (q.dead && !q._snd) { q._snd = true; window.OFAudio && OFAudio.sfx('boom'); }
      trackMissions(now); trackHints(now, w);
      if (now - (F.sv || 0) > 5000) { F.sv = now; saveFlight(); }
      if (w.active && w.active.dead && !F.over) F.over = { title: 'Nave destruída', text: w.active.reason };
    }
    if (F.over && !F.paused && w.active && window.OFGfx) { const X = gx(now); window.OFGfx.emit(X, dt, 1); window.OFGfx.fxUpdate(X, dt, true); } // só efeitos: a explosão continua animando depois da destruição (a física fica parada)
    if (F.over && !F.overT) { F.overT = now; if (F.w.vessels.some(q => !q.dead && q !== F.w.active && q.parts.length)) saveFlight(); else clearFlight(); if (career() && save.funds < 8000) { save.funds = 8000; persist(); F.msgs.push({ t: now, text: 'Subsídio de emergência: fundos repostos para ' + money(8000) }); } }
    if (F.over && now - F.overT > 1600 && !$('.overlay')) modal(`<h2>${esc(F.over.title)}</h2>${failReport(F.w.active) || '<p>' + esc(F.over.text) + '</p>'}<div class="row" style="justify-content:center"><button class="btn pri" data-act="retry">Repetir voo</button><button class="btn" data-act="tel">Telemetria</button><button class="btn" data-act="tobuild">Voltar à montagem</button></div>`);
    if (window.OFAudio && w.active) {
      const a = w.active, Bd = w.bodies[a.body], alt = Math.hypot(a.x, a.y) - Bd.radius, rho = Sim.densityAt(Bd, alt), sp = Math.hypot(a.vx, a.vy), warp = warpLevels()[F.warpI] || 1;
      const qd = 0.5 * rho * sp * sp, heat = sp > 50 ? Math.max(clamp((a.T - 520) / 1500, 0, 1), clamp((qd - 25000) / 90000, 0, 1)) : 0; // mesmo brilho da capa de plasma desenhada
      OFAudio.update({ rcs: (F.input.tx || F.input.ty) ? 1 : (a.rcsBurn || 0), active: !F.paused && !F.over && warp <= 1.5 && !a.dead, thr: a.thrustN > 0 ? a.throttle : 0, air: clamp(rho / 1.2, 0, 1), q: qd, heat });
      if (a.parts.some(p => p.def.legDrop)) { // pernas: som do atuador quando começam a abrir ou recolher (só pelo botão)
        const ga = Sim.groundAlt(w, a), lt = a.legsWant ? 1 : 0;
        // dica (uma vez por nave): descendo perto do chão com as pernas recolhidas — elas não abrem sozinhas
        if (!lt && !a.landed && ga < 1500 && ga > 30 && !a.legTip && (a.vx * a.x + a.vy * a.y) / Math.max(1, Math.hypot(a.x, a.y)) < -2) { a.legTip = true; toast('Pernas recolhidas: toque no botão das pernas antes de pousar'); }
        if (F.legV === a && F.legT != null && F.legT !== lt && warp <= 1.5) OFAudio.sfx('legs'); F.legV = a; F.legT = lt; }
    }
    if (viewA > 0) restoreView = OFStep.view(F.stp, w, viewA, viewDt);
    try { drawFlight(now); } finally { if (restoreView) restoreView(); }
  }
  function nodeInfo(v) {
    const nd = F.node; if (!nd) return null; const w = F.w, B = w.bodies[v.body]; if (nd.body !== v.body) { F.node = null; return null; }
    const el = nd.el0 || Sim.elements(w, v), e2 = Sim.applyNode(B, el, nd), dv = Math.hypot(nd.pro, nd.rad);
    let eta = null; if (el.bound) { const sg = el.ccw ? 1 : -1, ME = (e, nu) => { const E = 2 * Math.atan2(Math.sqrt(1 - e) * Math.sin(nu / 2), Math.sqrt(1 + e) * Math.cos(nu / 2)); return E - e * Math.sin(E); }; let nu0 = sg * (Math.atan2(v.y, v.x) - el.argPe); nu0 = ((nu0 % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); const n = 2 * Math.PI / el.period; eta = ((((ME(el.e, ((nd.nu % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - ME(el.e, nu0)) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / n; }
    const acc = v.m > 0 && v.thrustN > 0 ? v.thrustN / v.m : (() => { let F0 = 0; for (const p of v.parts) if (p.def.type === 'engine' || p.def.type === 'srb') F0 += (p.def.thrust || 0) * (w.S.thrustMul || 1); return v.m ? F0 / v.m : 0; })();
    const pk = [v.body, Math.round(nd.pro), Math.round(nd.rad), nd.nu.toFixed(3), F.tgtBody || '', Math.round(w.t / 20)].join('|');
    if (!F.predK || F.predK !== pk) { F.predK = pk; try { F.nodePred = Sim.predictNode(w, v, nd, F.tgtBody, eta); } catch (err) { F.nodePred = null; } }
    return { el, e2, dv, eta, burn: acc > 0 ? dv / acc : null, pred: F.nodePred };
  }
  const predSig = pr => !pr ? '-' : [pr.atm, pr.tgt, pr.enc ? 'E' + Math.round(pr.enc.peAlt / 1000) + pr.enc.atm : 'n' + (pr.minAlt == null ? '' : Math.round(pr.minAlt / 5000))].join(',') + '|' + (F.focus || '');
  function predHtml(pr) {
    if (!pr) return ''; const w = F.w, S = t => `<span>${t}</span>`, ch = (cls, ic, inner) => `<div class="npc ${cls}"><i>${ic}</i><div>${inner}</div></div>`; let h = '';
    if (pr.atm === 2) h += ch('bad', '⚠', S('Bate no chão') + ' <b>' + S('Periastro') + ' ' + fmtD(pr.peAlt) + '</b>'); else if (pr.atm === 1) h += ch('warn', '⚠', S('Passa pela atmosfera') + ' <b>' + S('Periastro') + ' ' + fmtD(pr.peAlt) + '</b>');
    const T = pr.tgt && w.bodies[pr.tgt];
    if (T) {
      if (pr.enc) { const e = pr.enc; h += ch(e.atm ? 'warn' : 'ok', '🎯', '✔ ' + S('Encontro com') + ' <b>' + esc(T.name) + '</b> · ' + fmtT(e.dt) + '<br>' + S('Periastro') + ' ' + fmtD(e.peAlt) + (e.atm === 2 ? ' · ' + S('Bate no chão') : e.atm === 1 ? ' · ' + S('Passa pela atmosfera') : '')); }
      else if (pr.minAlt != null) h += ch('miss', '🎯', '✖ ' + S('Não chega em') + ' <b>' + esc(T.name) + '</b><br>' + S('Passa a') + ' ' + fmtD(Math.max(0, pr.minAlt)));
      else h += ch('miss', '🎯', '<b>' + esc(T.name) + '</b> · ' + S('Previsão só da órbita do planeta dela'));
    }
    { const vb = w.active && w.active.body, moons = w.list.filter(b => b.parent === vb);
      if (moons.length) h = `<div class="ntg"><span class="ntl">🎯 ${S('Alvo')}</span>` + moons.map(b => `<button class="btn nchip ${F.tgtBody === b.id ? 'on' : ''}" data-act="mtgt" data-id="${b.id}" aria-pressed="${F.tgtBody === b.id}">${esc(b.name)}</button>`).join('') + '</div>' + h; }
    return h;
  }
  function nodePanelUpdate(v) {
    const p = $('#nodepan'); if (!p) return; const show = F.map && F.node && !F.nodeHide; p.style.display = show ? 'flex' : 'none'; document.body.classList.toggle('nodeedit', !!show); if (!show) return;
    const ni = nodeInfo(v); if (!ni) { p.style.display = 'none'; return; }
    const sig = (F.nodeCol ? 'c' : 'o') + Math.round(F.node.pro) + '|' + Math.round(F.node.rad) + '|' + F.node.nu.toFixed(3) + '|' + (ni.eta == null ? 'x' : Math.round(ni.eta / 5)) + '|' + predSig(ni.pred);
    if (p.dataset.sig === sig) return; p.dataset.sig = sig;
    const stp = F.nstep || 10, cur = ni.el, fmtA = x => (isFinite(x) ? fmtD(x) : '—');
    const delta = (a0, a1) => !isFinite(a1) ? ['▲', 'up'] : !isFinite(a0) ? ['▼', 'dn'] : Math.abs(a1 - a0) < 500 ? ['=', 'eq'] : a1 > a0 ? ['▲', 'up'] : ['▼', 'dn'];
    const dAp = delta(cur.apAlt, ni.e2.bound ? ni.e2.apAlt : Infinity), dPe = delta(cur.peAlt, ni.e2.peAlt);
    const headH = `<span class="ndv"><b>${ni.dv.toFixed(0)}</b> m/s</span><span class="nsub" title="Tempo de queima">${ni.burn ? '🔥 ' + (ni.burn < 90 ? ni.burn.toFixed(0) + ' s' : fmtT(ni.burn)) : ''}</span><span class="nsub" title="Tempo até o nó">${ni.eta != null ? '⏳ ' + fmtT(ni.eta) : ''}</span><span class="nfold">▾</span><button class="nclose" data-act="nhide" aria-label="Fechar painel (o nó continua no mapa)">✕</button>`;
    const resH = `<div class="${dAp[1]}"><small>Apoastro</small><b>${fmtA(ni.e2.bound ? ni.e2.apAlt : Infinity)}</b><em>${dAp[0]}</em></div><div class="${dPe[1]}"><small>Periastro</small><b>${fmtA(ni.e2.peAlt)}</b><em>${dPe[0]}</em></div>`;
    if (F.nsliding && p.querySelector('.nslide')) { p.querySelector('.nhead').innerHTML = headH; p.querySelector('.nres').innerHTML = resH; { const pp = p.querySelector('.npred'); if (pp) pp.innerHTML = predHtml(ni.pred); } return; }
    const pad = (k, val, ic, lab, cls) => `<button class="btn nbtn ${cls}" data-act="ndv" data-k="${k}" data-v="${val}" aria-label="${lab}"><i>${ic}</i><span>${lab}</span></button>`;
    const chip = s => `<button class="btn nchip ${stp === s ? 'on' : ''}" data-act="nstep" data-v="${s}">${s}</button>`;
    const posDeg = Math.round(F.node.nu * 180 / Math.PI);
    p.innerHTML = `<div class="nhead" data-act="ncol">${headH}</div>` +
      `<div class="nres">${resH}</div><div class="npred">${predHtml(ni.pred)}</div>` +
      `<div class="nlab">Empurrar o foguete <span class="nstep">passo ${chip(1)}${chip(10)}${chip(100)}${chip(500)}</span></div>` +
      `<div class="ndpad">${pad('pro', stp, '▲', 'Acelerar', 'acc')}${pad('rad', -stp, '◀', 'Para dentro', 'rin')}${pad('zero', 0, '●', 'Zerar', 'zer')}${pad('rad', stp, '▶', 'Para fora', 'rout')}${pad('pro', -stp, '▼', 'Frear', 'brk')}</div>` +
      `<div class="nlab">Onde na órbita</div><div class="nrow nwr"><button class="btn nchip" data-act="ndv" data-k="at" data-v="0" aria-label="Ponto baixo">Baixo</button><input class="nslide" type="range" min="-180" max="180" step="1" value="${posDeg}" aria-label="Posição do nó na órbita"><button class="btn nchip" data-act="ndv" data-k="at" data-v="1" aria-label="Ponto alto">Alto</button></div>` +
      `<div class="nrow nquick"><button class="btn" data-act="ndv" data-k="circ" data-v="1">Circularizar no alto</button><button class="btn" data-act="ndv" data-k="circ" data-v="0">Circularizar no baixo</button></div>` +
      `<div class="nrow nquick"><button class="btn" data-act="wnd">Ir ao nó (acelerar tempo)</button><button class="btn" data-act="sasnode">Piloto segue</button><button class="btn dng" data-act="ndv" data-k="del" data-v="0">Remover</button></div>`;
  }
  function mapBarUpdate(h, v) {
    nodePanelUpdate(v);
    const mb = $('#mapbar'), dl2 = $('#dial'); h.style.display = F.map ? 'none' : '';
    const ctl = $('#ctl'), fcv = $('#fc'); if (ctl && fcv) { F.mTop = ctl.getBoundingClientRect().bottom - fcv.getBoundingClientRect().top + 6; const sl = $('#thr'); if (sl) sl.style.top = Math.round(F.mTop + 14) + 'px'; }
    document.body.classList.toggle('inmap', !!F.map);
    if (!mb) return;
    F.mBot = F.map ? mb.offsetHeight + (parseFloat(getComputedStyle(mb).bottom) || 8) + 8 : 0; document.documentElement.style.setProperty('--mbot', (F.mBot || 96) + 'px'); mb.style.display = F.map ? 'flex' : 'none'; if (dl2) dl2.style.display = F.map ? 'none' : ''; const rp = document.querySelector('.rotpan'); if (rp) rp.style.display = 'flex';
    { const np = $('#nodepan'); if (F.map && np && np.style.display !== 'none' && window.innerWidth <= 700 && window.innerHeight > window.innerWidth) F.mBot = Math.max(F.mBot, np.offsetHeight + (parseFloat(getComputedStyle(np).bottom) || 0) + 10); }
    if (!F.map) return;
    const fid = F.focus && F.w.bodies[F.focus] ? F.focus : v.body, key = fid + '|' + v.body + '|' + (F.tgtBody || '') + '|' + (F.node && F.nodeHide ? 'h' : '');
    if (mb.dataset.k !== key) {
      mb.dataset.k = key;
      mb.innerHTML = F.w.list.map(b => `<button class="btn ${b.id === fid ? 'on' : ''}" data-act="mfocus" data-id="${b.id}">${esc(b.name)}</button>`).join('') + (fid !== v.body ? '<button class="btn ' + (F.tgtBody === fid ? 'on' : '') + '" data-act="mtgt" data-id="' + fid + '" aria-label="Marcar como alvo">🎯 ' + (F.tgtBody === fid ? 'Alvo marcado' : 'Marcar alvo') + '</button>' : '') + (F.node && F.nodeHide ? '<button class="btn pri" data-act="nopen">✎ Editar nó</button>' : '') + '<button class="btn pri" data-act="mship">Minha nave</button><button class="btn" data-act="mfit">Enquadrar</button><label class="mzl">−<input type="range" id="mzs" min="0" max="1000" value="500">+</label>';
      { const on = mb.querySelector('.btn.on'); if (on) mb.scrollLeft = Math.max(0, on.offsetLeft - (mb.clientWidth - on.offsetWidth) / 2); } // mostra o corpo em foco
      const zs = $('#mzs'); zs.oninput = () => { zs.dataset.drag = 1; if (F.mzMin && F.mzMax) F.mz = F.mzMax * Math.pow(F.mzMin / F.mzMax, zs.value / 1000); }; zs.onchange = () => { delete zs.dataset.drag; };
    }
    const zs = $('#mzs'); if (zs && !zs.dataset.drag && F.mzMin && F.mzMax && F.mz) zs.value = Math.round(1000 * Math.log(F.mz / F.mzMax) / Math.log(F.mzMin / F.mzMax));
  }
  function hudUpdate() {
    const w = F.w, v = w.active, h = $('#hud'); if (!v || !h) return;
    const B0 = w.bodies[v.body], el = Sim.elements(w, v), alt = el.alt;
    let tk = v.parts.filter(p => p.def.type === 'tank' && !p.def.mono); const act = v.parts.filter(p => p.active && p.def.type === 'engine');
    if (act.length) { const set = new Set(); for (const e of act) for (const t of Sim.feedTanks(v, e)) set.add(t); if (set.size) tk = [...set]; }
    const liquid = tk.reduce((s, p) => s + p.fuel, 0), cap = tk.reduce((s, p) => s + (p.def.fuel || 0) * cfg.settings.fuelMul, 0) || v.tankCap || 1;
    const orb = v.landed ? ['POUSADO', 'g'] : el.stable ? ['ÓRBITA', 'g'] : el.bound ? (el.peAlt < 0 ? ['SUBORBITAL', 'a'] : (alt < (B0.atmo.height || 0) && (v.vx * v.x + v.vy * v.y) < 0) ? ['REENTRADA', 'a'] : ['ÓRBITA INSTÁVEL', 'a']) : ['FUGA', 'a'];
    const vs = (v.vx * v.x + v.vy * v.y) / Math.max(1, el.r), warp = warpLevels()[F.warpI] || 1, stg = v.stageIdx >= 99 ? '—' : v.stageIdx;
    const chutes = v.parts.filter(p => (p.def.type === 'chute' || !!p.def.chuteTip)), chs = !chutes.length ? '—' : chutes.some(p => p.deployed) ? 'ABERTO' : chutes.some(p => p.fired || cfg.settings.autoChutes !== false) ? 'ARMADO' : 'OFF';
    let aoa = '—'; { const Bq = w.bodies[v.body], rvx = v.vx + Bq.omega * v.y, rvy = v.vy - Bq.omega * v.x, sq = Math.hypot(rvx, rvy); if (sq > 20 && Sim.densityAt(Bq, el.alt) > 1e-4) { const dif = Math.abs(((v.ang + Math.PI / 2 - Math.atan2(rvy, rvx)) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI); aoa = (dif * 180 / Math.PI).toFixed(0) + '°'; } }
    let mach = '—', qdyn = '—'; { const Bq = w.bodies[v.body]; if (Bq.atmo && Bq.atmo.height) { const rv = Sim.relVel(w, Bq, v.x, v.y, v.vx, v.vy), sq = Math.hypot(rv[0], rv[1]), rho = Sim.densityAt(Bq, el.alt); if (rho > 1e-5) { mach = (sq / Sim.speedOfSound(el.alt)).toFixed(2); qdyn = (0.5 * rho * sq * sq / 1000).toFixed(1) + ' kPa'; } } }
    const fp = liquid / cap * 100, bp = v.batCap ? v.charge / v.batCap * 100 : 0, hot = v.T / v.heatTol > 0.8;
    const blind = !Sim.hasSignal(w, v), chain = blind ? null : Sim.commsChain(w, v);
    if (blind && !v.sigLost) { v.sigLost = true; F.msgs.push({ t: performance.now(), text: v.noLink ? 'Sem enlace: comandos bloqueados até haver sinal. Coloque um relé (satélite com antena e energia) no caminho.' : 'Sinal perdido: sem enlace com a Terra. Coloque um relé (satélite com antena e energia) no caminho.' }); } else if (!blind && v.sigLost) { v.sigLost = false; F.msgs.push({ t: performance.now(), text: 'Sinal restabelecido.' }); }
    if (v.batCap && bp < 15 && v.powerW < 0 && !v.lowBatWarn && !blind) { v.lowBatWarn = true; F.msgs.push({ t: performance.now(), text: 'Bateria fraca: desligue o SAS (OFF) ou use painel solar/RTG, senão a nave perde o controle.' }); } else if (bp > 40) v.lowBatWarn = false;
    let tgt = ''; { let bo = null, bd = 5000; for (const o of w.vessels) { if (o === v || o.dead || o.body !== v.body) continue; const d = Math.hypot(o.x - v.x, o.y - v.y); if (d < bd) { bd = d; bo = o; } } if (bo) { const rv = Math.hypot(bo.vx - v.vx, bo.vy - v.vy); tgt = '<div class="msgs" style="color:var(--acc,#f0a830)">ALVO ' + esc(bo.name) + ' · ' + (bd < 1000 ? bd.toFixed(0) + ' m' : (bd / 1000).toFixed(1) + ' km') + ' · Δv ' + rv.toFixed(1) + ' m/s</div>'; } }
    for (const c of save.contracts || []) if (c.kind === 'land') { const same = v.body === c.body, d = same ? landDelta(c, v, w) : 0, ad = Math.abs(d), ok = same && landOk(c, v, w);
      tgt += `<div class="msgs ctgt" style="color:${ok ? 'var(--good,#4cd08a)' : 'var(--acc,#f0a830)'}">◎ OS ${String(c.n || 0).padStart(4, '0')} · ${same ? (ok ? 'NO PONTO ✓' : (d > 0 ? '◀ ' : '') + (ad >= 1000 ? (ad / 1000).toFixed(1) + ' km' : Math.round(ad) + ' m') + (d > 0 ? '' : ' ▶')) : esc(bodyName(c.body))}</div>`; }
    const r = (k, val, c) => `<span>${k}</span><b class="${c || ''}">${val}</b>`;
    h.classList.toggle('leanhud', hudLean() && !F.hudFull); document.body.classList.toggle('hudfull', hudLean() && !!F.hudFull);
    if (hudLean()) { // 2 números grandes, sem cartão; tocar abre/fecha o painel completo. Avisos: frase grande no meio da tela
      const Bl = w.bodies[v.body], inAir = v.landed || el.alt < (Bl.atmo.height || 0) + 5000, spd = inAir ? Sim.surfaceSpeed(w, v) : Math.hypot(v.vx, v.vy);
      const lm = $('#leanmsg'); if (lm) { const now = performance.now(), m = F.msgs.length ? F.msgs[F.msgs.length - 1] : null, on = m && now - m.t < 3500; if (on && lm._t !== m.t) { lm._t = m.t; lm.textContent = m.text; } lm.classList.toggle('show', !!on && !F.map); }
      if (!F.hudFull) { // monta uma vez e só troca os textos (recriar a cada quadro fazia o toque se perder no celular)
        let L = h.querySelector('.lean:not(.lean0)'); if (!L || h.querySelector('.tl')) { h.innerHTML = '<div class="lean" data-act="leanfull" title="Toque para ver todos os dados"><div><span>ALTITUDE</span><b class="la"></b></div><div><span>VELOCIDADE</span><b class="lv"></b></div><div class="lw"></div></div><div class="leantgt"></div>'; L = h.querySelector('.lean'); }
        const st = (sel, t) => { const e = L.querySelector(sel); if (e.textContent !== t) e.textContent = t; };
        st('.la', blind ? '—' : fmtD(Sim.groundAlt(w, v))); st('.lv', spd.toFixed(0) + ' m/s'); st('.lw', warp > 1 ? 'TEMPO x' + fmtWarp(warp) : '');
        const tg = h.querySelector('.leantgt'); if (tg._h !== tgt) { tg._h = tgt; tg.innerHTML = tgt; } }
    }
    if (!hudLean() || F.hudFull) h.innerHTML = `<div class="tl"><div class="ttl">${esc(B0.name)} · ${esc(v.name)}</div>` +
      r('ALTITUDE', fmtD(Sim.groundAlt(w, v))) + r('VEL. SUP.', Sim.surfaceSpeed(w, v).toFixed(0) + ' m/s') + r('VEL. VERT.', fix(vs, 0) + ' m/s') + r('VEL. ORB.', Math.hypot(v.vx, v.vy).toFixed(0) + ' m/s') + (v.driveF > 0 && v.landed ? r('ROVER', Math.abs(v.drvV || 0).toFixed(1) + ' m/s (' + (Math.abs(v.drvV || 0) * 3.6).toFixed(0) + ' km/h)', 'g') : '') +
      r('APOASTRO', blind ? '—' : el.bound ? fmtD(el.apAlt) : '—') + r('PERIASTRO', blind || (v.landed && el.peAlt < 0) ? '—' : fmtD(el.peAlt)) + r('ESTADO', blind ? (v.noLink ? 'SEM ENLACE' : 'SEM SINAL') : orb[0], blind ? 'r' : orb[1]) + '</div>' +
      `<div class="tl tl4">` + r('COMB.', blind ? '—' : fp.toFixed(0) + '%', !blind && fp < 10 ? 'r' : '') + r('BAT.', blind ? '—' : bp.toFixed(0) + '%', !blind && bp < 10 && v.batCap ? 'r' : '') +
      r('ACEL.', (v.throttle * 100).toFixed(0) + '%') + r('ENERG.', blind ? '—' : (fix(v.powerW || 0, 0)[0] === '-' ? '' : '+') + fix(v.powerW || 0, 0) + 'W') + r('EST.', stg) + r('SAS', SASN[v.sas]) + r('TEMP.', v.T.toFixed(0) + (v.heatTol && v.T > 0.5 * v.heatTol ? '/' + v.heatTol.toFixed(0) : '') + 'K', hot ? 'r' : '') + (v.aeroG > 0.05 ? r('DESACEL.', v.aeroG.toFixed(v.aeroG < 10 ? 1 : 0) + ' g', v.aeroG > 4 ? 'r' : '') : '') +
      r('SINAL', blind ? 'NENHUM' : (chain && chain.length > 2 ? chain.length - 2 + ' relé' + (chain.length > 3 ? 's' : '') : 'direto'), blind ? 'r' : 'g') + r('PQD', chs, chs === 'ABERTO' ? 'g' : '') + r('AOA', aoa) + r('Δv', blind ? '—' : (() => { const dv = Sim.currentDv(w, v); return dv == null ? '—' : dv.toFixed(0) + ' m/s'; })()) + (F.dvRows && F.dvRows.length > 1 && !blind ? r('Δv TOTAL', (F.dvRows.reduce((a, x) => a + x.dv, 0)).toFixed(0) + ' m/s · ' + F.dvRows.length + ' est.') : '') + (F.wins && F.wins.length && !blind ? r('JANELA', F.wins[0].name + ' ' + fmtT(F.wins[0].t)) : '') + r('MACH', mach) + r('Q', qdyn) + r('TEMPO', fmtT(v.age) + (warp > 1 ? ' x' + fmtWarp(warp) : '') + (F.paused ? ' ||' : ''), warp > 1 ? 'a' : '') +
      tgt + (F.msgs.length ? '<div class="msgs">' + F.msgs.slice(-2).map(m => esc(m.text)).join('<br>') + '</div>' : '') + '</div>';
    { let dg = null; 
      if (!v.dead && v.T / v.heatTol > 0.85) dg = 'SUPERAQUECENDO';
      else if (!v.landed && vs < -45 && alt < 600 && !chutes.some(p => p.deployed)) dg = 'QUEDA RÁPIDA';
      else if (v.throttle > 0 && fp < 5 && cap > 1) dg = 'COMBUSTÍVEL ACABANDO';
      const dn = $('#danger'); if (dn) { if (dg && save.alarm !== 'off') { dn.textContent = dg; if (dg === 'SUPERAQUECENDO') { const sp = document.createElement('span'); sp.style.cssText = 'display:block;font-size:13px;letter-spacing:0'; sp.textContent = v.T.toFixed(0) + ' / ' + v.heatTol.toFixed(0) + ' K (' + Math.round(v.T / v.heatTol * 100) + '%)'; dn.appendChild(sp); } dn.className = 'on'; const t = performance.now(); if (!F.alT || t - F.alT > 2500) { F.alT = t; save.alarm !== 'vis' && window.OFAudio && OFAudio.sfx('alarm'); } } else dn.className = ''; } }
    { const ff = $('#fuelf'); if (ff) { ff.style.height = Math.max(0, Math.min(100, fp)) + '%'; ff.style.background = fp < 10 ? 'var(--bad)' : ''; } }
    $('#bsas').textContent = SASN[v.sas]; $('#bwarp').textContent = 'x' + fmtWarp(warp); $('#bmap').classList.toggle('on', F.map); mapBarUpdate(h, v);
    $('#thrf').style.height = `calc(${v.throttle * 100}% - ${v.throttle * 8}px)`; $('#bstage').textContent = v.stageIdx >= 99 ? '—' : 'ESTÁGIO ' + v.stageIdx;
    { const co = $('#coach'); if (co) co.style.visibility = F.map ? 'hidden' : ''; } { const ab0 = $('#abar'); if (ab0) ab0.style.visibility = F.map ? 'hidden' : ''; } // dica de voo não cobre o mapa
    v._rcsUi = v.rcsLin > 0 && !v.rcsOff && !(v.driveF > 0 && v.landed); { const rp = $('#rcsp'); if (rp) rp.style.display = v._rcsUi ? '' : 'none'; } document.body.classList.toggle('rcsui', !!v._rcsUi); { const ab = $('#abar'); if (ab) { const cs = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cs')) || 1; ab.style.bottom = Math.round(v._rcsUi ? 16 + 136 * cs : 16 + 68 * cs) + 'px'; } }
    { const dp = $('#drvp'), rt = document.querySelector('.rotpan'), on = !!(v.driveF > 0 && v.landed); if (dp) { dp.style.display = on ? 'flex' : 'none'; if (rt) rt.style.display = on || v._rcsUi ? 'none' : 'flex'; const di = $('#drvi'); if (di && on) di.innerHTML = Math.abs(v.drvV || 0).toFixed(1) + ' m/s<br>' + (v.drvNoSig ? '<b style="color:var(--bad,#ff6b6b)">SEM SINAL</b>' : v.charge > 0 ? 'Bat ' + Math.round(100 * v.charge / Math.max(1, v.batCap)) + '%' : '<b style="color:var(--bad,#ff6b6b)">SEM ENERGIA</b>'); } }
    { const ab = $('#abar'); if (ab) {
        const bt = [], has = f => v.parts.some(f), Bv = F.w.bodies[v.body];
        if (canRecall()) bt.push(['a_recall', 'Recolher foguete', false]); else if (canRecover()) bt.push(['a_recover', 'Recuperar foguete', false]);
        if (has(p => p.def.type === 'solar')) { const open = v.solarTarget !== false && v.parts.some(p => p.def.type === 'solar' && (p.ext == null ? 1 : p.ext) > 0.02); bt.push(['a_solar', open ? 'Recolher painéis' : 'Abrir painéis', false, open]); }
        if (v.landed && window.OFAstro && window.OFCrew && OFAstro.hasPod(v) && OFCrew.count() > 0) bt.push(['a_astro', 'Sair da nave', false]);
        if (has(p => p.def.legDrop)) { const lo = !!v.legsWant; bt.push(['a_legs', lo ? 'Recolher pernas' : 'Abrir pernas', false, lo]); }
        if (has(p => p.def.type === 'rcs' && (p.def.rcsTorque || p.def.rcsThrust))) bt.push(['a_rcs', v.rcsOff ? 'Ligar RCS' : 'Desligar RCS', false, !v.rcsOff]);
        if (Sim.fairingShells(v.parts).length) bt.push(['a_fair', 'Abrir carenagem', false]);
        if (has(p => p.def.pump)) bt.push(['a_pump', v.pump ? '■ Bombeando' : 'Bombear', v.pump]);
        if (v.beamMax > 0) bt.push(['a_beam', v.beam ? '■ Raio ligado' : 'Raio', v.beam]);
        if (has(p => p.def.ablative)) bt.push(['a_jet', 'Soltar escudo']);
        if (has(p => p.def.anchor) && (v.landed || v.anchored)) bt.push(['a_anchor', v.anchored ? 'Soltar âncora' : 'Ancorar', v.anchored]);
        if (v.hasAssist && !v.landed) bt.push(['a_assist', v.assist ? '■ Pouso assistido' : 'Pouso assistido', v.assist]);
        if (has(p => p.def.type === 'rail')) bt.push(['a_rail', 'Lançar (trilho)', false]);
        if (has(p => p.def.type === 'harpoon') && !v.landed) bt.push(['a_harpoon', 'Arpoar o solo', false]);
        if (has(p => p.def.type === 'claw')) bt.push(['a_claw', has(p => p.held) ? 'Soltar nave' : 'Capturar nave', has(p => p.held)]);
        let cd = null; if (Bv && Bv.colony) { let ds = Bv.colony.surf + (Bv.omega || 0) * F.w.t - Math.atan2(v.y, v.x); ds = Math.atan2(Math.sin(ds), Math.cos(ds)); cd = { km: Math.abs(ds) * Bv.radius / 1000, dir: ds > 0 ? '◀' : '▶' }; F.colD = cd.km * 1000; if (roverAtDoor(v)) bt.push(['colshop', 'Entrar na colônia']); }
        const key = bt.map(b => b[0] + b[1]).join('|') + (cd ? (cd.dir + (cd.km < 10 ? cd.km.toFixed(1) : Math.round(cd.km))) : '');
        if (key !== ab._k) { ab._k = key; ab.innerHTML = (cd ? `<span class="pill">Colônia ${cd.dir} ${cd.km < 10 ? cd.km.toFixed(1) : Math.round(cd.km)} km</span>` : '') + bt.map(b => ABI[b[0]] ? `<button class="btn abi ${b[2] ? 'pri' : ''} ${b[3] === false ? 'off' : ''}" data-act="${b[0]}" title="${b[1]}"><svg viewBox="0 0 24 24" aria-hidden="true">${ABI[b[0]]}</svg><span class="sr">${b[1]}</span></button>` : `<button class="btn ${b[2] ? 'pri' : ''}" data-act="${b[0]}">${b[1]}</button>`).join(''); }
      } }
    { const bd = $('#bdock'), c = Sim.dockCandidate(F.w, v), du = v.parts.some(p => p.docked && !p.fired); bd.style.display = (c || du) ? '' : 'none'; if (c) { bd.textContent = 'ACOPLAR'; bd.dataset.mode = 'dock'; } else if (du) { bd.textContent = 'DESACOPLAR'; bd.dataset.mode = 'undock'; } }
  }
  function drawFlight(now) {
    const cv = $('#fc'); if (!cv) return; const c = cv.getContext('2d'), d = fitCanvas(cv);
    if (now - F.hudT > 120) { F.hudT = now; hudUpdate(); }
    if (F.map) drawMap(c, cv, d); else drawWorld(c, cv, d, now);
    const dl = $('#dial'); if (dl && F.w.active) { const S = dl.width; window.OFGfx.dial(dl.getContext('2d'), S, F.w.active); }
  }
  function gx(now) { return { F, w: F.w, v: F.w.active, cfg, Sim, now, fmtD, fmtT, imgFor: spriteImg }; }
  function drawWorld(c, cv, d, now) { if (F.w.active) window.OFGfx.world(c, cv.width, cv.height, d, gx(now)); }
  function drawMap(c, cv, d) { F.marks = (save.contracts || []).filter(c => c.kind === 'land').map(c => ({ body: c.body, th: c.th + ((F.w.bodies[c.body] || {}).omega || 0) * F.w.t, label: 'OS ' + String(c.n || 0).padStart(4, '0') })); if (F.w.active) window.OFGfx.map(c, cv.width, cv.height, d, gx(performance.now())); }
  function nextSas(v) { let n = v.sas; for (let i = 0; i < SAS.length; i++) { n = SAS[(SAS.indexOf(n) + 1) % SAS.length]; if ((n !== 'target' || Sim.nearestVessel(F.w, v, 5000)) && (n !== 'node' || F.node)) break; } v.sas = n; }
  function fireStage() { const v = F.w.active; if (v && !v.dead) { if (v.noLink) { window.OFAudio && OFAudio.sfx('deny'); return toast('Sem enlace: a nave sem tripulação não obedece. Ponha um relé no caminho.'); } const nf = Sim.fairingShells(v.parts).length; if (!Sim.stage(F.w, v)) toast('Nada neste estágio'); else if (window.OFAudio) { OFAudio.sfx('stage'); if (Sim.fairingShells(v.parts).length < nf) OFAudio.sfx('fairing'); } } } // carenagem solta no estágio: estouro próprio
  window.addEventListener('keydown', e => {
    if (ui.screen !== 'flight' || !F || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return; const v = F.w.active; if (!v) return; const k = e.key;
    if ((k === 'a' || k === 'd' || k === 'ArrowLeft' || k === 'ArrowRight') && v.landed && v.driveF > 0) F.input.drive = (k === 'a' || k === 'ArrowLeft') ? -1 : 1;
    else if (k === 'a' || k === 'ArrowLeft') F.input.rot = 1; else if (k === 'd' || k === 'ArrowRight') F.input.rot = -1;
    else if (k === 'i') F.input.ty = 1; else if (k === 'k') F.input.ty = -1; else if (k === 'j') F.input.tx = -1; else if (k === 'l') F.input.tx = 1;
    else if (k === 'w') v.throttle = clamp(v.throttle + 0.1, 0, 1); else if (k === 's') v.throttle = clamp(v.throttle - 0.1, 0, 1);
    else if (k === 'Shift') v.throttle = 1; else if (k === 'Control') v.throttle = 0; else if (k === ' ') { e.preventDefault(); fireStage(); }
    else if (k === 'm') { F.map = !F.map; } else if (k === 't') nextSas(v); else if (k === '.') F.warpI = Math.min(warpLevels().length - 1, F.warpI + 1); else if (k === ',') F.warpI = Math.max(0, F.warpI - 1);
    else if (k === '+' || k === '=') F.zoom /= 1.3; else if (k === '-') F.zoom *= 1.3;
  });
  window.addEventListener('keyup', e => { if (F && (e.key === 'i' || e.key === 'k')) F.input.ty = 0; if (F && (e.key === 'j' || e.key === 'l')) F.input.tx = 0; if (F && (e.key === 'a' || e.key === 'd' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')) F.input.rot = 0, F.input.drive = 0; });

  // ═════════════════════════ MISSÕES ═════════════════════════
  const atmoH = (w, id) => (w.bodies[id || w.rootId].atmo.height || 0);
  const MISSIONS = [
    { id: 'm_alt1', name: 'Decolagem', desc: 'Alcance 1 km de altitude.', chk: S => S.maxAlt >= 1000 },
    { id: 'm_alt50', name: 'Quase lá', desc: 'Alcance 50 km de altitude.', chk: S => S.maxAlt >= 50000 },
    { id: 'm_alt10', name: 'Acima das nuvens', desc: 'Alcance 10 km de altitude.', chk: S => S.maxAlt >= 10000 },
    { id: 'm_stage3', name: 'Três estágios', desc: 'Acione 3 estágios em um mesmo voo.', chk: S => S.stages >= 3 },
    { id: 'm_space', name: 'Espaço', desc: 'Ultrapasse o limite da atmosfera.', chk: (S, w) => S.maxAlt >= atmoH(w) && atmoH(w) > 0 },
    { id: 'm_orbit', name: 'Órbita', desc: 'Entre em órbita estável do planeta de origem.', chk: S => S.orbitedHome },
    { id: 'm_dock', name: 'Encontro orbital', desc: 'Acople duas naves em órbita (use a Porta de acoplamento).', chk: S => !!S.docked },
    { id: 'm_return', name: 'Retorno seguro', desc: 'Volte do espaço e pouse inteiro no planeta de origem (use escudo térmico e paraquedas).', chk: S => S.landedHome },
    { id: 'm_alt200', name: 'Altitude extrema', desc: 'Alcance 200 km de altitude.', chk: S => S.maxAlt >= 200000 },
    { id: 'm_luna_soi', name: 'Rumo à Luna', desc: 'Entre na esfera de influência da Luna.', chk: S => S.visited.luna },
    { id: 'm_orbit_hi', name: 'Órbita alta', desc: 'Entre em órbita estável da Terra com apoastro acima de 2.000 km e periastro acima de 1.000 km (a órbita inteira alta, não só um lado).', chk: S => !!(S.hiOrb || {}).terra },
    { id: 'm_luna_orbit_hi', name: 'Órbita lunar alta', desc: 'Entre em órbita estável da Luna com apoastro acima de 600 km e periastro acima de 300 km (a órbita inteira alta, não só um lado).', chk: S => !!(S.hiOrb || {}).luna },
    { id: 'm_luna_orbit', name: 'Órbita lunar', desc: 'Entre em órbita estável da Luna.', chk: S => S.orbited.luna },
    { id: 'm_luna_land', name: 'Pouso lunar', desc: 'Pouse na Luna.', chk: S => S.landedOn.luna },
    { id: 'm_nix_orbit', name: 'Órbita de Nix', desc: 'Entre em órbita estável de Nix, a lua alaranjada.', chk: S => S.orbited.nix },
    { id: 'm_nix_land', name: 'Pouso em Nix', desc: 'Pouse em Nix (tem atmosfera: use paraquedas).', chk: S => S.landedOn.nix },
    { id: 'm_eos_land', name: 'Pouso em Eos', desc: 'Pouse em Eos, a lua gelada e distante.', chk: S => S.landedOn.eos },
    { id: 'm_mira_orbit', name: 'Órbita de Mira', desc: 'Entre em órbita estável de Mira.', chk: S => S.orbited.mira },
    { id: 'm_eos_orbit', name: 'Órbita de Eos', desc: 'Entre em órbita estável de Eos.', chk: S => S.orbited.eos },
    { id: 'm_luna_return', name: 'Retorno da Luna', desc: 'Visite a Luna e volte para pousar inteiro no planeta de origem.', chk: S => S.landedHome && S.visited.luna },
    { id: 'm_mira_land', name: 'Pouso em Mira', desc: 'Pouse na pequena lua Mira.', chk: S => S.landedOn.mira },
    { id: 'm_rv_terra', name: 'Primeiro rover', desc: 'Dirija 1 km pelo chão da Terra com rodas (pouse, depois use ◀ ▶).', chk: S => ((S.driven || {}).terra || 0) >= 1000 },
    { id: 'm_rv_luna', name: 'Rover lunar', desc: 'Dirija 3 km na Luna.', chk: S => ((S.driven || {}).luna || 0) >= 3000 },
    { id: 'm_rv_nix', name: 'Rover em Nix', desc: 'Dirija 5 km em Nix.', chk: S => ((S.driven || {}).nix || 0) >= 5000 },
    { id: 'm_rv_rusta', name: 'Rover em Rusta', desc: 'Dirija 8 km no deserto de Rusta.', chk: S => ((S.driven || {}).rusta || 0) >= 8000 },
    { id: 'm_rv_titan', name: 'Rover em Titã', desc: 'Dirija 6 km em Titã, a lua de bruma de Jovo.', chk: S => ((S.driven || {}).titan || 0) >= 6000 },
    { id: 'm_vulc_orbit', name: 'Órbita de Vulcano', desc: 'Entre em órbita estável de Vulcano, o mundo de lava.', chk: S => S.orbited.vulc },
    { id: 'm_vulc_land', name: 'Pouso em Vulcano', desc: 'Pouse em Vulcano (calor extremo: use escudo).', chk: S => S.landedOn.vulc },
    { id: 'm_rusta_orbit', name: 'Órbita de Rusta', desc: 'Entre em órbita estável de Rusta, o planeta deserto.', chk: S => S.orbited.rusta },
    { id: 'm_rusta_land', name: 'Pouso em Rusta', desc: 'Pouse em Rusta (atmosfera fina: use paraquedas).', chk: S => S.landedOn.rusta },
    { id: 'm_foba_land', name: 'Pouso em Foba', desc: 'Pouse em Foba, lua de Rusta.', chk: S => S.landedOn.foba },
    { id: 'm_dimo_land', name: 'Pouso em Dimo', desc: 'Pouse em Dimo, a lua gelada de Rusta.', chk: S => S.landedOn.dimo },
    { id: 'm_jovo_orbit', name: 'Órbita de Jovo', desc: 'Entre em órbita estável do gigante gasoso Jovo.', chk: S => S.orbited.jovo },
    { id: 'm_cinza_land', name: 'Pouso em Cinza', desc: 'Pouse em Cinza, lua vulcânica de Jovo.', chk: S => S.landedOn.cinza },
    { id: 'm_gelo_land', name: 'Pouso em Gelo', desc: 'Pouse em Gelo, lua de gelo de Jovo.', chk: S => S.landedOn.gelo },
    { id: 'm_titan_land', name: 'Pouso em Titã', desc: 'Pouse em Titã (atmosfera densa: paraquedas e escudo).', chk: S => S.landedOn.titan },
    { id: 'm_glacia_orbit', name: 'Órbita de Glacia', desc: 'Entre em órbita estável do gigante de gelo Glacia.', chk: S => S.orbited.glacia },
    { id: 'm_nevo_land', name: 'Pouso em Nevo', desc: 'Pouse em Nevo, lua de Glacia.', chk: S => S.landedOn.nevo },
    { id: 'm_sol_orbit', name: 'Órbita do Sol', desc: 'Entre em órbita estável ao redor da estrela Solis (sem chegar perto demais).', chk: S => S.orbited.sol },
  ];
  // contratos aleatórios: sempre 3 ativos, trocados por novos ao concluir; reaproveitam as estatísticas do voo (S)
  const CTYPES = {
    alt: { vals: [20, 40, 80, 150], text: c => `Alcance ${c.v} km de altitude.`, chk: (c, S) => S.maxAlt >= c.v * 1000, rew: c => 600 + c.v * 50 },
    pe: { vals: [80, 100, 120, 150], text: c => `Entre em órbita estável com o periastro acima de ${c.v} km.`, chk: (c, S) => (S.bestPe || -1e9) >= c.v * 1000, rew: c => 6000 + c.v * 60 },
    spd: { vals: [600, 1200, 2000, 3000], text: c => `Atinja ${c.v} m/s de velocidade em relação ao solo.`, chk: (c, S) => (S.maxSpd || 0) >= c.v, rew: c => 1200 + c.v * 2 },
    light: { vals: [6, 8, 10], x: [20, 40, 60], text: c => `Alcance ${c.x} km de altitude com um foguete de até ${c.v} t na decolagem.`, chk: (c, S) => S.maxAlt >= c.x * 1000 && (S.m0 || 1e9) <= c.v * 1000, rew: c => 2500 + c.x * 80 + (12 - c.v) * 300 }
  };
  function newContract(taken) {
    const kinds = Object.keys(CTYPES);
    if (!taken.some(t => t.kind === 'land') && rnd() < 0.4) { const lc = newLandContract(taken); if (lc) return lc; }
    for (let k = 0; k < 40; k++) {
      const kind = kinds[Math.floor(rnd() * kinds.length)], T = CTYPES[kind], i = Math.floor(rnd() * T.vals.length), c = { kind, v: T.vals[i] }; if (T.x) c.x = T.x[Math.floor(rnd() * T.x.length)];
      if (!taken.some(t => t.kind === c.kind && t.v === c.v && t.x === c.x)) return c;
    }
    return { kind: 'alt', v: 20 };
  }
  /* ordem de serviço de pouso: ponto fixo na superfície de uma lua (o ângulo é fixo no corpo; a posição inercial gira com ele) */
  const LAND_BODIES = { luna: { gate: 'm_luna_orbit', base: 26000 }, mira: { gate: 'm_mira_orbit', base: 42000 } };
  function newLandContract(taken) {
    const opts = Object.keys(LAND_BODIES).filter(b => save.missions[LAND_BODIES[b].gate]); if (!opts.length) return null;
    const body = opts.length > 1 && rnd() < 0.3 ? opts[1] : opts[0], L = LAND_BODIES[body];
    const th = Math.round(rnd() * Math.PI * 2 * 100) / 100, fuel = rnd() < 0.5 ? [200, 400, 800][Math.floor(rnd() * 3)] : 0, pf = Math.round((0.25 + rnd() * 0.15) * 100) / 100;
    const rare = rnd() < 0.05 && !(save.xparts && save.xparts.ant_mirror) ? 1 : 0;
    save.cnum = (save.cnum || 0) + 1;
    return { kind: 'land', v: th, th, body, r: 280, fuel, pf: rare ? pf + 0.25 : pf, rare, n: save.cnum, base: L.base };
  }
  const landRew = c => Math.round((c.base + (c.fuel || 0) * 40) * (1 + c.pf) / 50) * 50;
  const bodyName = id => { const b = F && F.w ? F.w.bodies[id] : (window.OF_DEFAULTS.bodies.find(x => x.id === id)); return b ? b.name : id; };
  const wrapPi = a => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
  /** distância (m, com sinal: + = anti-horário) do ponto marcado ao veículo, ao longo da superfície */
  function landDelta(c, v, w) { const B = w.bodies[c.body]; return wrapPi(c.th + (B.omega || 0) * w.t - Math.atan2(v.y, v.x)) * B.radius; }
  function landOk(c, v, w) { if (!v || v.dead || !v.landed || v.body !== c.body) return false; if (Math.abs(landDelta(c, v, w)) > c.r) return false; return !c.fuel || v.parts.reduce((a, p) => a + (p.def.type === 'tank' && !p.def.mono ? p.fuel : 0), 0) >= c.fuel; }
  const ctrText = c => c.kind === 'land' ? 'Pouse em ' + bodyName(c.body) + ' a até ' + c.r + ' m do ponto marcado' + (c.fuel ? ', com ' + c.fuel + ' kg de combustível sobrando' : '') + '.' : CTYPES[c.kind].text(c);
  const ctrRew = c => c.kind === 'land' ? landRew(c) : CTYPES[c.kind].rew(c);
  function ensureContracts() {
    const ok = x => x && (CTYPES[x.kind] || (x.kind === 'land' && LAND_BODIES[x.body] && isFinite(x.th) && isFinite(x.pf))) && isFinite(x.v); save.contracts = (Array.isArray(save.contracts) ? save.contracts : []).filter(ok);
    while (save.contracts.length < 3) save.contracts.push(newContract(save.contracts));
  }
  function trackContracts(S, v, w) {
    ensureContracts();
    save.contracts.forEach((c, i) => {
      if (c.kind === 'land' ? !landOk(c, v, w) : !CTYPES[c.kind].chk(c, S)) return;
      let rw = c.kind === 'land' ? Math.round(landRew(c) * hardMul() / 50) * 50 : Math.round(CTYPES[c.kind].rew(c) * hardMul() * clamp(1 - 0.025 * (save.cdone || 0), 0.6, 1) / 50) * 50; /* contratos repetidos pagam cada vez menos */ const neg = F && F.sk && F.sk[43] && F.crewOn; if (neg) rw = Math.round(rw * 1.1 / 50) * 50; /* Negociador a bordo: +10% */ if (career()) { save.funds += rw; }
      if (c.rare && career()) { save.xparts = save.xparts || {}; save.xparts.ant_mirror = 1; const d = partDef('ant_mirror'); if (window.OFNotify && d) OFNotify.big({ title: 'Contrato raro cumprido', text: 'Peça exclusiva: ' + d.name, parts: [{ name: d.name, draw: drawPartTo(d) }] }); }
      else if (window.OFNotify) OFNotify.show({ kind: 'contract', head: 'OS Nº ' + String(c.n || (save.cdone || 0) + 1).padStart(4, '0'), title: 'Contrato cumprido', sub: career() ? '+ ' + money(rw) + (neg ? ' · Negociador +10%' : '') : '', stamp: 'PAGO' }); else toast('Contrato cumprido' + (career() ? ' · +' + money(rw) : ''));
      save.contracts[i] = newContract(save.contracts); save.cdone = (save.cdone || 0) + 1; persist();
    });
  }
  function trackMissions(now) {
    if (now - F.mT < 400) return; F.mT = now; const w = F.w, v = w.active; if (!v || v.dead) return;
    const S = F.S, B0 = w.bodies[v.body], el = Sim.elements(w, v);
    if (B0.id === w.rootId) { S.maxAlt = Math.max(S.maxAlt, el.alt); if (el.stable && !v.landed) S.orbitedHome = true; if (v.landed && S.maxAlt >= (B0.atmo.height || 0) + 1 && S.maxAlt > 1000) S.landedHome = true; }
    else if (el.stable && !v.landed) S.orbited[B0.id] = true;
    if (el.stable && !v.landed && isFinite(el.apAlt)) { S.apBy = S.apBy || {}; S.apBy[B0.id] = Math.max(S.apBy[B0.id] || 0, el.apAlt);  const HI = { terra: [2e6, 1e6], luna: [6e5, 3e5] }[B0.id]; if (HI && el.apAlt >= HI[0] && el.peAlt >= HI[1]) { S.hiOrb = S.hiOrb || {}; S.hiOrb[B0.id] = true; } }
    S.visited[B0.id] = true; if (v.landed) S.landedOn[B0.id] = true; S.driven = S.driven || {}; if (v.odo) for (const k in v.odo) S.driven[k] = Math.max(S.driven[k] || 0, v.odo[k]);
    if (S.m0 == null) S.m0 = v.m; S.maxSpd = Math.max(S.maxSpd || 0, Math.hypot(v.vx + (B0.omega || 0) * v.y, v.vy - (B0.omega || 0) * v.x)); if (B0.id === w.rootId && el.stable && !v.landed) S.bestPe = Math.max(S.bestPe == null ? -1e9 : S.bestPe, el.peAlt);
    trackContracts(S, v, w); S.driven = S.driven || {};
    for (const m of MISSIONS) if (!save.missions[m.id] && m.chk(S, w)) { save.missions[m.id] = Date.now(); persist(); { const rw = career() ? Math.round((REWARD[m.id] || 0) * hardMul()) : 0; if (rw) { save.funds += rw; persist(); } if (window.OFNotify) OFNotify.show({ kind: 'mission', head: 'Missão', title: m.name, sub: rw ? '+ ' + money(rw) : '', stamp: 'CONCLUÍDA' }); else toast('Missão concluída: ' + m.name + (rw ? ' · +' + money(rw) : '')); checkSets(false); } }
  }
  // árvore de progresso: ramos de missões; cada nó mostra o estado e as peças que libera
  const BRANCHES = [['Subida', ['m_alt1', 'm_alt10', 'm_alt50', 'm_space', 'm_alt200']], ['Estágios', ['m_stage3']], ['Órbita', ['m_orbit', 'm_orbit_hi', 'm_dock', 'm_return']], ['Lua', ['m_luna_soi', 'm_luna_orbit', 'm_luna_orbit_hi', 'm_luna_land', 'm_luna_return']], ['Mundos', ['m_mira_orbit', 'm_mira_land', 'm_nix_orbit', 'm_nix_land', 'm_eos_orbit', 'm_eos_land']], ['Rovers', ['m_rv_terra', 'm_rv_luna', 'm_rv_nix', 'm_rv_rusta', 'm_rv_titan']], ['Sistema solar', ['m_vulc_orbit', 'm_vulc_land', 'm_rusta_orbit', 'm_rusta_land', 'm_foba_land', 'm_dimo_land', 'm_jovo_orbit', 'm_cinza_land', 'm_gelo_land', 'm_titan_land', 'm_glacia_orbit', 'm_nevo_land', 'm_sol_orbit']]];
  function treeHtml() {
    return '<h2>Árvore de progresso</h2>' + BRANCHES.map(([nm, ids]) => {
      let nextFound = false;
      const nodes = ids.map(id => {
        const mi = MISSIONS.find(x => x.id === id); if (!mi) return '';
        const done = !!save.missions[id], st = done ? 'done' : !nextFound ? (nextFound = true, 'next') : 'lock';
        const un = Object.keys(UNLOCK).filter(k => UNLOCK[k] === id).map(k => (partDef(k) || {}).name || k);
        return `<div class="tn ${st}"><b>${done ? '<span>✓ </span>' : ''}<span>${esc(mi.name)}</span></b>${un.length ? '<small>' + un.map(n => '<i>' + esc(n) + '</i>').join(' · ') + '</small>' : ''}${career() && REWARD[id] ? '<em>' + money(REWARD[id]) + '</em>' : ''}</div>`;
      }).join('<span class="tarr">›</span>');
      return `<div class="tbr"><span class="tbn">${nm}</span><div class="trow">${nodes}</div></div>`;
    }).join('');
  }
  function viewMissions(m) {
    const done = MISSIONS.filter(x => save.missions[x.id]).length;
    ensureContracts();
    const ctr = '<h2>Contratos</h2>' + save.contracts.map((c, i) => `<div class="item"><div class="sw" style="background:#1b2430;border-color:var(--acc);color:var(--acc);display:flex;align-items:center;justify-content:center;font-size:15px;line-height:1">◎</div><div class="meta"><b>${c.kind === 'land' ? 'OS Nº ' + String(c.n || 0).padStart(4, '0') + ' · ' : ''}${esc(ctrText(c))}</b><small>${career() ? 'Recompensa ' + money(Math.round(ctrRew(c) * hardMul())) + (c.rare ? ' · peça rara: Antena-espelho' : '') : 'Modo livre: sem recompensa'}</small></div><button class="btn" data-act="cswap" data-i="${i}">Trocar</button></div>`).join('') + '<p class="hint">Cumpra no voo; um novo contrato aparece ao concluir. Concluídos: ' + (save.cdone || 0) + '</p>';
    const setsH = '<h2>Conjuntos de agência</h2>' + Object.keys(BODYSETS).map(k => {
      const S = BODYSETS[k], n = S.ms.filter(id => save.missions[id]).length, ok = !!(save.sets && save.sets[k]), bd = bodyName(S.body), open = ok || !career();
      const rows = S.ms.map(id => { const mi = MISSIONS.find(x => x.id === id), dn = !!save.missions[id]; return `<div class="item"><div class="sw" style="background:${dn ? 'var(--good)' : '#1b2430'}"></div><div class="meta"><b>${esc(mi ? mi.name : id)}</b><small>${esc(mi ? mi.desc : '')}</small></div></div>`; }).join('');
      const parts = S.parts.map(partDef).filter(Boolean).map(d => `<span class="pchip ${open ? '' : 'lk'}">${esc(d.name)}</span>`).join('');
      return `<div class="bset ${ok ? 'ok' : ''}"><div class="bset-h"><b>${esc(S.name)}</b><small>${esc(bd)} · ${n}/${S.ms.length}${career() ? ' · bônus ' + money(Math.round(S.bonus * hardMul())) : ''}${ok ? ' · completo' : ''}</small></div><div style="height:4px;background:#1b2430;border-radius:2px;margin:6px 0"><div style="height:4px;width:${n / S.ms.length * 100}%;background:${ok ? 'var(--good)' : 'var(--acc)'};border-radius:2px"></div></div>${rows}<div class="bset-p"><span>${open ? 'Peças liberadas' : 'Peças que libera'}</span><div class="pchips">${parts}</div></div></div>`;
    }).join('');
    const hu = window.OFWorlds && OFWorlds.profile().hardUnlocked;
    m.innerHTML = `<div class="scroll"><div class="card">${career() ? setsH + (save.hard ? '<p class="hint">Mundo difícil: mundos ×2 e recompensas ×1,6.</p>' : (hu ? '<p class="hint">Modo Difícil liberado: crie um mundo Difícil no menu ☰.</p>' : '<p class="hint">Conclua todas as missões para liberar o Modo Difícil.</p>')) : ''}${ctr}${treeHtml()}<h2>Missões · ${done}/${MISSIONS.length}</h2>${career() ? '<p>Fundos: <b>' + money(save.funds) + '</b></p>' : ''}<div style="height:4px;background:#1b2430;border-radius:2px;margin:4px 0 10px"><div style="height:4px;width:${done / MISSIONS.length * 100}%;background:var(--acc);border-radius:2px"></div></div>` +
      MISSIONS.map(x => `<div class="item"><div class="sw" style="background:${save.missions[x.id] ? 'var(--good)' : '#1b2430'}"></div><div class="meta"><b>${esc(x.name)}</b><small>${esc(x.desc)}${career() && REWARD[x.id] ? '<span> · Recompensa ' + money(REWARD[x.id]) + '</span>' : ''}${career() && Object.keys(UNLOCK).some(k => UNLOCK[k] === x.id) ? '<br><span>Desbloqueia:</span> ' + Object.keys(UNLOCK).filter(k => UNLOCK[k] === x.id).map(k => '<i>' + esc((partDef(k) || {}).name || k) + '</i>').join(' · ') : ''}</small></div><span style="color:${save.missions[x.id] ? 'var(--good)' : 'var(--mut)'};font:600 10px system-ui;letter-spacing:.1em">${save.missions[x.id] ? 'CONCLUÍDA' : 'PENDENTE'}</span></div>`).join('') +
      `<div class="row" style="margin-top:10px"><button class="btn dng" data-act="mreset">Reiniciar progresso</button></div><p class="hint">As missões são concluídas durante o voo e ficam salvas no aparelho.</p></div></div>`;
    if (window.OFCrew) OFCrew.mount(m, save, { money, persist }); // protótipo de tripulação
  }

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
  /* ═════════════ loja alienígena do Joaquim ═════════════ */
  const ALIEN_TAX = 100000; // preço de convidar o Joaquim para viver na Terra
  const aDisc = () => Math.min(25, Math.floor((save.alien.rocks || 0) / 100));
  const aPrice = d => Math.round(d.price * (1 - aDisc() / 100) / 100) * 100;
  function alienItemsHtml() {
    const A = save.alien, list = cfg.parts.filter(p => p.alien);
    return list.map(d => {
      const own = A.owned[d.id] || !career(), pr = aPrice(d);
      return `<div class="item"><div class="sw" style="background:${esc(d.color || '#667')}"></div><div class="meta"><b>${esc(d.name)}</b><small>${esc(d.desc || '')}</small><small>Custo por lançamento: ${money(d.cost || 0)} (50% volta se pousar na Terra)</small></div>${own ? '<span class="pill">' + (career() ? 'Comprado' : 'Livre') + '</span>' : `<button class="btn ${save.funds >= pr ? 'pri' : ''}" data-act="abuy" data-id="${esc(d.id)}">${money(pr)}</button>`}</div>`;
    }).join('');
  }
  function alienHeadHtml(msg) {
    const A = save.alien, d = aDisc();
    return `<div class="row" style="align-items:center;gap:10px"><canvas id="jq" width="80" height="96" style="width:60px;height:72px"></canvas><div><b>Joaquim</b><br><small>${esc(msg)}</small></div></div>
      <p class="hint">Fundos: <b>${money(save.funds)}</b>${A.rocks > 0 ? ' · Pedras entregues: ' + Math.round(A.rocks) + ' kg (desconto ' + d + '%)' : ''}. Traga pedras da Luna com a Pata-Âncora: cada 100 kg entregues na Terra = 1% de desconto (até 25%).</p>`;
  }
  function drawJq() { const cv = $('#jq'); if (!cv || !window.OFGfx) return; const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.save(); c.translate(0, cv.height); c.scale(1, -1); window.OFGfx.drawLua(c, 40, 4, 86, 'joaquim', 1); c.restore(); }
  function viewJoaquim(m) {
    m.innerHTML = `<div class="scroll"><div class="card"><h2>Loja do Joaquim</h2>${alienHeadHtml('“Pedras boas, preços justos. Quase.”')}${alienItemsHtml()}</div></div>`; setTimeout(drawJq, 0);
  }
  /** rover = nave com cabine de rover e rodas; "na eclusa" = pousado com a lateral a menos de door metros da borda da cúpula */
  const isRover = v => !!v && !v.dead && v.hasCab && v.wheels > 0;
  function roverAtDoor(v) {
    if (!F || !isRover(v) || !v.landed) return false; const w = F.w, B = w.bodies[v.body], D = Sim.domeOf(B); if (!D) return false;
    let near = Infinity; for (const q of Sim.contactCircles(v)) near = Math.min(near, Math.abs(Sim.domeLocal(w, B, q[0], q[1])[0]) - q[2]); return near - D.w < D.door;
  }
  function enterColony(how) { if (!F) return; const A = save.alien; if (!A.met) { A.met = true; persist(); } F.colHow = how || 'rover'; F.paused = true; F.pauseModal = true; window.OFAudio && OFAudio.sfx('click'); colonyModal(); }
  function colonyModal() {
    const A = save.alien, v = F && F.w.active, boarded = F && F.w.vessels.some(q => q.joaquim && !q.dead);
    let inv = '';
    if (A.joaquim) inv = '<p class="hint">Joaquim já mora na Terra: use a aba JOAQUIM.</p>';
    else if (boarded) inv = '<p class="hint">Joaquim está a bordo de uma nave. Pouse-a em segurança na Terra!</p>';
    else inv = `<div class="item"><div class="meta"><b>Convidar o Joaquim para a Terra</b><small>Ele embarca na sua nave (ou no rover). Se ela pousar na Terra, ele abre uma loja permanente na aba JOAQUIM. Se a nave for destruída, ele volta para casa e você recebe o dinheiro de volta.</small></div><button class="btn ${save.funds >= ALIEN_TAX || !career() ? 'pri' : ''}" data-act="ainvite">${career() ? money(ALIEN_TAX) : 'Livre'}</button></div>`;
    modal(`<h2>Colônia dos Luaginigenas</h2><p class="hint">${F && F.colHow === 'astro' ? 'Você entrou pela eclusa. O Joaquim abre o balcão.' : 'O rover entrou pela eclusa. O Joaquim abre o balcão.'}</p>${alienHeadHtml('“Bem-vindo à Lua! Mastigo pedra, vendo coisas.”')}${inv}<h3>Itens alienígenas</h3>${alienItemsHtml()}<div class="row" style="justify-content:center;margin-top:8px"><button class="btn pri" data-act="mclose">Fechar</button></div>`);
    setTimeout(drawJq, 0);
  }
  function refundJoaquim(msg) { const A = save.alien; if (A.pending > 0) { save.funds += A.pending; A.pending = 0; persist(); if (msg) toast(msg); } }
  /** Frota: todas as naves do mundo salvo. Nada some sozinho: só quando você apaga aqui. */
  function fleetModal() {
    const w = F.w, list = w.vessels.filter(q => !q.dead);
    const st = q => { const B = w.bodies[q.body], alt = Math.hypot(q.x, q.y) - B.radius; return q.landed || alt < 0 ? 'pousada em ' + B.name : 'voando perto de ' + B.name + ' (' + (alt / 1000).toFixed(0) + ' km)'; };
    modal('<h2>Frota</h2><p class="hint">Todas as naves ficam salvas. Só somem se você apagar aqui.</p>' + (list.map((q, i) => `<div class="item"><div class="meta"><b>${esc(q.name)}${q === w.active ? ' ★' : ''}</b><small>${esc(st(q))}</small></div><button class="btn" data-act="frn" data-i="${w.vessels.indexOf(q)}" aria-label="Renomear nave">✎</button><button class="btn" data-act="fgo" data-i="${w.vessels.indexOf(q)}">Controlar</button><button class="btn dng" data-act="fdel" data-i="${w.vessels.indexOf(q)}">${F.delAsk === q.id ? 'Confirmar?' : 'Apagar'}</button></div>`).join('') || '<p>Nenhuma nave.</p>') + '<div class="row" style="justify-content:center;margin-top:8px"><button class="btn pri" data-act="mclose">Fechar</button></div>');
  }
  function viewShop(m) {
    const tabs = [['parts', 'Peças'], ['bodies', 'Corpos'], ['physics', 'Física'], ['mods', 'Mods'], ['script', 'Scripts']];
    let body = '';
    if (ui.shop === 'parts' || ui.shop === 'bodies') {
      const kind = ui.shop, list = cfg[kind];
      if (ui.edit && ui.edit.kind === kind) {
        const item = list.find(x => x.id === ui.edit.id);
        if (!item) ui.edit = null;
        else body = `<div class="card"><h2>${esc(item.name || item.id)} <small style="color:var(--mut)">(${esc(item.id)})</small></h2>${fieldsHtml(item, '', ['id'])}
          <div class="row" style="margin-top:10px"><button class="btn" data-act="addfield">+ Campo</button><button class="btn" data-act="restore">Restaurar padrão</button><button class="btn pri" data-act="edone">Voltar</button></div>
          <p class="hint">As alterações são salvas na hora e valem no próximo voo. Qualquer campo numérico pode ser alterado; use "+ Campo" para criar campos novos (ex.: <code>genW</code>, <code>cdMul</code>, <code>torque</code>).</p></div>`;
      }
      if (!body) body = `<div class="card"><h2>${kind === 'parts' ? 'Peças' : 'Corpos celestes'}</h2>` + list.map(it => `<div class="item" data-act="eopen" data-id="${esc(it.id)}"><div class="sw" style="background:${esc(it.color || (it.colors && it.colors.ground) || '#667')}"></div><div class="meta"><b>${esc(it.name || it.id)}</b><small>${esc(it.id)} · ${kind === 'parts' ? esc(it.type) + ' · ' + (it.w + '×' + it.h) : 'raio ' + fmtD(it.radius) + ' · g ' + it.surfaceG}</small></div><span>›</span></div>`).join('') +
        `<div class="row" style="margin-top:8px"><button class="btn pri" data-act="enew">+ Novo (copia o último)</button></div></div>`;
    } else if (ui.shop === 'physics') {
      body = `<div class="card"><h2>Física e regras</h2>${fieldsHtml(cfg.settings, '')}<div class="row" style="margin-top:8px"><button class="btn" data-act="resetphys">Restaurar padrão</button></div></div>`;
    } else if (ui.shop === 'mods') {
      body = `<div class="card"><h2>Mods instalados</h2>` + save.mods.map((md, i) => `<div class="item"><div class="meta"><b>${esc(md.name || md.id)}</b><small>${(md.parts || []).length} peças · ${(md.bodies || []).length} corpos${md.script ? ' · script' : ''}</small></div>
        <input type="checkbox" data-mod="${i}" ${md.enabled !== false ? 'checked' : ''} ${md.id === 'user' ? '' : ''}><button class="btn" data-act="mcopy" data-i="${i}">Copiar</button>${md.scriptOff && md.script ? `<button class="btn" data-act="mscr" data-i="${i}">Ligar script</button>` : ''}${md.id === 'user' ? '' : `<button class="btn dng" data-act="mdel" data-i="${i}">🗑</button>`}</div>`).join('') +
        `<div class="row" style="margin-top:8px"><button class="btn pri" data-act="mimport">Importar mod (colar JSON)</button></div>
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
  const APP_VERSION = '0.36.2 (build 212)'; // manter igual ao app/build.gradle
  function viewHelp(m) { m.innerHTML = '<div class="scroll">' + helpHtml() + '</div>'; }
  function helpHtml() {
    return `<div class="card"><div class="row helprow" style="justify-content:flex-end"><button class="btn" data-act="mode">${career() ? 'Modo: Carreira' : 'Modo: Livre'}</button><button class="btn" data-act="gfxq">${save.gfx === 'low' ? 'Gráficos: Baixo' : save.gfx === 'high' ? 'Gráficos: Alto' : 'Gráficos: Auto'}</button><button class="btn" data-act="alarm">${save.alarm === 'off' ? 'Alarmes: Desligados' : save.alarm === 'vis' ? 'Alarmes: Só faixa' : 'Alarmes: Som + faixa'}</button><button class="btn" data-act="hudmode" data-o="1">${hudModeLbl()}</button><button class="btn" data-act="vib">${save.vib === false ? 'Vibração: Desligada' : 'Vibração: Ligada'}</button><button class="btn" data-act="lefty">${save.lefty ? 'Mão: Esquerda' : 'Mão: Direita'}</button><button class="btn" data-act="csz">${['Controles: Normais', 'Controles: Grandes', 'Controles: Pequenos'][save.cs || 0]}</button><button class="btn" data-act="cop">${['Opacidade: Total', 'Opacidade: Média', 'Opacidade: Baixa'][save.co || 0]}</button><button class="btn" data-act="btxt">${save.bigtext ? 'Texto: Grande' : 'Texto: Normal'}</button><button class="btn" data-act="cblind">${save.cb ? 'Cores: Daltonismo' : 'Cores: Padrão'}</button><button class="btn" data-act="sexp">Exportar progresso</button><button class="btn" data-act="simp">Importar progresso</button><button class="btn" data-act="tour">Tutorial</button><button class="btn" data-act="lang">Português / English</button></div><div class="row" style="align-items:center;gap:10px;margin:6px 0"><span>Volume</span><input type="range" id="volr" min="0" max="100" value="${Math.round((window.OFAudio ? OFAudio.getVolume() : 0.7) * 100)}" style="flex:1"><span id="volv">${Math.round((window.OFAudio ? OFAudio.getVolume() : 0.7) * 100)}%</span></div><h2>Orbitforge</h2><p>Simulador de foguetes 2D inspirado em jogos de órbita, com <b>tudo editável</b>: peças, planetas, física, regras e até scripts.</p></div>
    <div class="card"><p class="verline" style="opacity:.7;font-size:12px">Orbitforge · v${APP_VERSION}</p></div>
    <div class="card"><h2>Naves salvas</h2><p>Ao tocar em Lançar, a nova nave é adicionada ao voo e as suas naves continuam lá. Para começar do zero:</p><div class="row"><button class="btn dng" data-act="wipeask">Apagar todas as naves</button></div></div>
    <div class="card"><h2>Física que importa</h2><p><b>Peso e equilíbrio:</b> o círculo branco no editor é o <b>centro de massa (CM)</b>, o losango azul é o <b>centro de pressão (CP)</b> e o triângulo âmbar é o <b>empuxo</b>. Se o empuxo passa longe do CM a nave gira; se o CM fica fora da base de apoio ela <b>tomba</b> na plataforma (use pernas e equilibre os tanques).</p>
    <p><b>Aerodinâmica:</b> com o CP à frente do CM a nave é instável na atmosfera e tende a girar de lado. <b>Aletas</b> na base puxam o CP para trás e estabilizam. Ângulo de ataque grande em alta velocidade gera carga lateral enorme: acima de ~14 g a nave se desintegra.</p>
    <p><b>Combustível por estágio:</b> cada motor só gasta dos tanques ligados a ele, e o desacoplador corta a ligação. O primeiro estágio não esvazia os tanques do segundo.</p>
    <p><b>Vetoração:</b> motores como o Hawk movem o bocal e ajudam a controlar a nave enquanto queimam.</p></div>
    <div class="card"><h2>Como jogar</h2><p><b>Montar:</b> escolha uma peça na barra de baixo e toque na grade (a célula tocada é o centro da base). Peças longe do foguete ficam soltas e caem no lançamento. <b>Arraste</b> uma peça da paleta: uma sombra verde mostra onde ela vai encaixar; solte para colocar. <b>Arraste uma peça já colocada</b> para movê-la. <b>Girar ⟳</b> gira a peça selecionada (ou a da paleta) 90° — motores girados empurram para o lado. Dois dedos: mover e dar zoom. "Espelho" cria o par simétrico. <b>Booster sólido:</b> prenda-o ao lado com o <i>Desacoplador radial</i> (estágio maior que o do booster) e acione o estágio para soltá-lo. <b>Paraquedas:</b> coloque em cima da cápsula (ou use o pequeno e gire para o lado). Selecione uma peça e use <i>Est −/＋</i> para definir em que estágio ela ativa (motores acendem, desacopladores soltam, paraquedas armam). Estágio “—” = nunca.</p>
    <p><b>Voar:</b> arraste a barra GÁS, use as setas circulares para girar, <b>ESTÁGIO</b> para o próximo estágio. <b>SAS</b> alterna manter/prógrado/retrógrado/radial/alvo/manobra (ALVO e MANOBRA só aparecem quando há outra nave por perto / um nó criado). Mapa abre o mapa (órbita, Ap, Pe). Tempo + acelera o tempo (acima de x5 só no espaço, sem motor); em ⋯ há <b>Ir ao Apoastro / Ir ao Periastro</b>, que aceleram sozinhos e param perto do ponto. 🛰 troca de nave (estágios soltos). Teclado: A/D girar, W/S gás, Shift/Ctrl máx/corta, Espaço estágio, M mapa, T SAS, ,/. warp.</p>
    <p><b>Comunicações:</b> a telemetria (apoastro, periastro, combustível, Δv e energia) só aparece enquanto a nave tem sinal até o centro de controle na Terra. Toda nave com energia tem um rádio básico (~1 500 km); a Antena de rádio (2 500 km) e a Antena parabólica (30 000 km) ampliam o alcance e gastam bateria (6 W e 30 W). Naves com antena ligada servem de relé: monte uma estação em órbita (módulos acoplados pela porta), deixe um satélite perto da Luna e a sonda lunar fala com a Terra pela cadeia. Sem energia, ou com a Terra ou a Luna no meio do caminho, o elo cai e a tela mostra SEM SINAL (altitude e velocidade continuam, como instrumentos locais). O mapa desenha os elos; a regra pode ser desligada na Oficina (commsMode).</p>
    <p><b>Encontro e acoplamento:</b> peças <b>RCS</b> dão giro sem energia e um direcional ▲◀▶▼ (teclas I/J/K/L) para empurrar a nave sem ligar o motor. Com a <b>Porta de acoplamento</b> em duas naves alinhadas (mesma direção, uma sobre a outra, menos de 2,5 m/s) aparece <b>ACOPLAR</b>; <b>DESACOPLAR</b> separa de novo. A linha <b>ALVO</b> do painel mostra distância e Δv relativo da nave mais próxima.</p>
    <p><b>Extras:</b> <i>Desfazer/Refazer</i> na montagem; <i>Trajetória</i> mostra a órbita prevista (sem arrasto) e o ponto de impacto; <i>Som</i> liga/desliga o áudio; <i>Missões</i> acompanha seus objetivos. Pernas de pouso aumentam em 4 m/s a velocidade de pouso suportada, cada.</p>
    <p>Para a órbita: suba, incline para o leste, corte o motor ao chegar a ~100 km de apoastro, espere o apoastro e queime prógrado até o periastro passar de ${'45'} km.</p></div>
    <div class="card"><h2>Carreira e salvamento</h2><p><b>Fundos:</b> cada lançamento custa o valor das peças; ao pousar inteiro no planeta de origem você recupera 50% do valor. Missões pagam recompensas. Troque para o <b>Modo Livre</b> (sem custos) no botão no topo desta aba.</p><p><b>Salvamento:</b> o voo é salvo automaticamente (a cada 5 s, ao pausar e ao sair do app). Ao abrir o jogo, escolha <b>Continuar voo</b>.</p><p><b>Mapa:</b> mostra o Δv para circularizar e para a transferência à Luna (queime prógrado no periastro). O botão <b>Nó</b> cria um nó de manobra: ajuste o Δv e veja a órbita resultante tracejada.</p></div>
    <div class="card"><h2>Personalização</h2><p>Na <b>Oficina</b> cada peça tem dezenas de campos (massa, empuxo, ISP, formato, cor, bateria, painéis, paraquedas…), cada planeta tem raio, gravidade, atmosfera, rotação, órbita e cores, e a <b>Física</b> tem multiplicadores para quase tudo. Crie peças e corpos novos (copiando outros), importe/exporte mods em JSON e escreva scripts que rodam durante o voo.</p>
    <p class="hint">Formato do mod e dos campos: veja <code>README.md</code> do projeto. Tudo é salvo no aparelho.</p></div>`;
  }

  // ═════════════════════════ EVENTOS GLOBAIS ═════════════════════════
  /** mundo de teste superlotado (desempenho): o limite de naves do mundo (40) — 8 na plataforma, 14 em fila na mesma órbita em volta da nave ativa, 10 espalhadas em órbitas da Terra e 8 em volta da Luna */
  function crowdWorld() {
    const w = Sim.makeWorld(clone(Sim.buildConfig(D, [], { scale: 1 }))), H = w.bodies[w.rootId], ds = D.designs.filter(d => !Sim.validateDesign(w, d).length);
    if (!ds.length) throw new Error('sem projetos válidos'); let k = 0; const pick = () => clone(ds[k++ % ds.length]);
    const put = (v, B, r, th) => { const sp = Math.sqrt(B.mu / r); v.landed = false; v.body = B.id; v.x = r * Math.cos(th); v.y = r * Math.sin(th); v.vx = -sp * Math.sin(th); v.vy = sp * Math.cos(th); v.ang = th - Math.PI / 2; v.holdAng = v.ang; v.throttle = 0; };
    const NV = w.S.maxVessels || 40, nPad = Math.round(NV * 0.2), nQ = Math.round(NV * 0.35), nO = Math.round(NV * 0.25), nL = NV - nPad - nQ - nO;
    for (let i = 0; i < nPad; i++) Sim.launch(w, pick(), { angle: Math.PI / 2 + (i - nPad / 2) * 45 / H.radius });
    const r0 = H.radius + 120000; let act = null;
    for (let i = 0; i < nQ; i++) { const v = Sim.launch(w, pick()); put(v, H, r0 + (i % 2) * 60, Math.PI / 2 + (i - (nQ >> 1)) * 70 / r0); if (i === nQ >> 1) act = v; }
    for (let i = 0; i < nO; i++) put(Sim.launch(w, pick()), H, H.radius + 140000 + i * 9000, i * 0.7);
    const L = w.bodies.luna; if (L) for (let i = 0; i < nL; i++) put(Sim.launch(w, pick()), L, L.radius + 20000 + i * 1500, i * 0.4);
    w.active = act || w.vessels[0];
    const S = { maxAlt: 0, stages: 0, orbitedHome: false, landedHome: false, orbited: {}, landedOn: {}, visited: {} };
    return { name: 'Teste superlotado', mode: 'sandbox', hard: false, save: { designs: clone(D.designs), mods: [], cur: 0, ver: SAVE_VER, mode: 'free', tour: 1, guide: 1 }, flight: { v: 1, ver: 1, w: Sim.serialize(w), S, zoom: 0.4, saved: Date.now() } };
  }
  function copyText(t) { if (N && N.copy) N.copy(t); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast('Copiado'), () => modal(`<p>Copie manualmente:</p><textarea readonly style="min-height:160px">${esc(t)}</textarea>`)); else modal(`<textarea readonly style="min-height:160px">${esc(t)}</textarea>`); }
  const PAT_L = { band: 'Faixa', chev: 'Setas', check: 'Xadrez', dots: 'Pontos', none: 'Nenhum' }, EMB_L = { none: 'Nenhum', star: 'Estrela', bolt: 'Raio', ring: 'Anel', flag: 'Bandeira' };
  function paintPrev() {
    const cv = $('#pprev'); if (!cv) return; const c = cv.getContext('2d'), d = design(), paint = d.paint || { seed: d.name };
    c.clearRect(0, 0, cv.width, cv.height); const list = ['eng_hawk', 'tank_l', 'pod'].map(partDef).filter(Boolean), tot = list.reduce((a, x) => a + x.h, 0), sc = Math.min(30, (cv.height - 16) / tot);
    let y = cv.height - 8; for (const def of list) { c.save(); c.translate(cv.width / 2 - def.w * sc / 2, y); c.scale(sc, -sc); window.OFGfx.drawPart(c, def, def.w, def.h, { paint, mark: def.type === 'tank' }); c.restore(); y -= def.h * sc; }
  }
  function openPaint() {
    const d = design(), P = window.OFGfx.resolvePaint(d.paint || { seed: d.name }), G = window.OFGfx.PAINT;
    const sw = (k, arr) => '<div class="swr">' + arr.map(v => `<button class="swb ${P[k] === v ? 'on' : ''}" data-act="pp" data-k="${k}" data-v="${v}" style="background:${v}" aria-label="${v}"></button>`).join('') + '</div>';
    const opts = (k, arr, lab) => '<div class="swr">' + arr.map(v => `<button class="btn ${P[k] === v ? 'on' : ''}" data-act="pp" data-k="${k}" data-v="${v}">${lab[v]}</button>`).join('') + '</div>';
    const sp = ui.sel >= 0 && d.parts[ui.sel], sdef = sp && partDef(sp.pid), sc = sp && sp.col || {};
    const ssw = (k, arr) => '<div class="swr">' + arr.map(v => `<button class="swb ${sc[k] === v ? 'on' : ''}" data-act="ppp" data-k="${k}" data-v="${v}" style="background:${v}" aria-label="${v}"></button>`).join('') + '</div>';
    const selSec = sdef ? `<h3>Só a peça selecionada: ${esc(sdef.name)}</h3>${ssw('hull', G.hulls)}${ssw('acc', G.accs)}<div class="row"><button class="btn" data-act="pclr">Igual ao foguete</button></div>` : '<p class="hint">Selecione uma peça no construtor para pintá-la separadamente.</p>';
    modal(`<h2>Pintura</h2><p>Cada foguete tem a sua pintura. Letreiro e emblema aparecem uma só vez, no tanque principal.</p><div style="display:flex;align-items:flex-start;gap:12px"><canvas id="pprev" width="110" height="210" style="position:static;width:110px;height:210px;background:#0e131b;border-radius:8px;flex:none"></canvas><div style="flex:1;min-width:0"><h3>Casco</h3>${sw('hull', G.hulls)}<h3>Destaque</h3>${sw('acc', G.accs)}</div></div><h3>Padrão</h3>${opts('pat', G.pats, PAT_L)}<h3>Emblema</h3>${opts('emb', G.embs, EMB_L)}${selSec}<h3>Texto</h3><input id="ptext" maxlength="14" value="${esc(P.text)}" placeholder="Sem texto" style="width:100%"><div class="row" style="justify-content:center;margin-top:10px"><button class="btn" data-act="pauto">Automática</button><button class="btn pri" data-act="mclose">Pronto</button></div>`);
    paintPrev();
  }
  function paintSet(k, v) {
    const d = design(), b = window.OFGfx.resolvePaint(d.paint || { seed: d.name }); d.paint = { hull: b.hull, acc: b.acc, pat: b.pat, text: b.text, emb: b.emb }; d.paint[k] = v; persist();
  }
  function bpSummary() { const b = $('#bpbox'), s = $('#bpsum'); if (!b || !s) return; const r = OFBlueprint.decode(b.value, new Set(cfg.parts.map(q => q.id))); if (!b.value.trim()) { s.textContent = ''; return; }
    s.innerHTML = r.ok ? `<b>${esc(r.design.name)}</b> · ${r.design.parts.length} <span>peças</span>` + (r.dropped ? ` · <span class="bpwarn">${r.dropped} <span>peças ignoradas</span></span>` : '') : `<span class="bpwarn">${esc(r.error)}</span>`; }
  document.addEventListener('input', e => { if (e.target && e.target.id === 'bpbox') bpSummary(); });
  /** mods ligados que trazem script (código que roda dentro do jogo) */
  const scriptMods = ms => (Array.isArray(ms) ? ms : []).filter(m => m && typeof m === 'object' && m.enabled !== false && !m.scriptOff && m.script && String(m.script).trim());
  /** aviso antes de ativar scripts vindos de fora: o padrão (botão principal) importa com os scripts desligados */
  function askScripts(list, cb) {
    ui.scrCb = cb;
    modal(`<h2>Este arquivo traz scripts</h2><p>Scripts de mod rodam código dentro do jogo e podem alterar ou apagar seu progresso. Só ative se você confia em quem enviou.</p><ul class="scrlist">${list.map(m => `<li><b>${esc(String(m.name || m.id || 'mod'))}</b></li>`).join('')}</ul><p><small>Desligados, o resto do mod (peças, planetas, regras) continua valendo. Dá para ligar depois em Oficina › Mods.</small></p><div class="row" style="justify-content:center;margin-top:8px;flex-wrap:wrap"><button class="btn pri" data-act="scroff">Importar com scripts desligados</button><button class="btn" data-act="scron">Importar e ativar scripts</button><button class="btn" data-act="mclose">Cancelar</button></div>`);
  }
  function askPaste(title, cb) {
    ui.pasteCb = cb; const pre = N && N.paste ? N.paste() : '';
    modal(`<h2>${esc(title)}</h2><textarea id="pasteBox" style="min-height:160px" placeholder="Cole o JSON aqui">${esc(pre)}</textarea><div class="row" style="justify-content:center;margin-top:8px"><button class="btn pri" data-act="pok">Importar</button><button class="btn" data-act="mclose">Cancelar</button></div>`);
  }
  function uniqueId(base, list) { let id = slug(base), n = 2; while (list.some(x => x.id === id)) id = slug(base) + '_' + n++; return id; }
  document.addEventListener('click', e => {
    { const keep = document.querySelector('.popm'); if (!e.target.closest('.popm') && !e.target.closest('[data-popbtn]') && !(keep && keep._stay && e.target.closest('canvas,#bpal,.parts,[data-part]'))) closePop(); }
    const t = e.target.closest('[data-act],[data-go],[data-shop],[data-part],[data-cat]'); if (!t) return; { const pm = t.closest('.popm'); if (pm && !pm._stay) closePop(); }
    if (window.OFAudio && !t.classList.contains('overlay') && t.dataset.act !== 'stage' && t.dataset.act !== 'dock') OFAudio.sfx('click');
    if (t.classList.contains('overlay') || (t.dataset.act === 'mclose')) { if (t.classList.contains('overlay') && e.target.closest('[data-stop]')) return; closeModal(); return; }
    if (t.dataset.go) return go(t.dataset.go);
    if (t.dataset.shop) { ui.shop = t.dataset.shop; ui.edit = null; return render(); }
    if (t.dataset.cat) { ui.palCat = t.dataset.cat; ui.palReset = true; render(); return; }
    if (t.dataset.part) { if (ui.palDragT && Date.now() - ui.palDragT < 500) return; if (isLocked(t.dataset.part)) return toast(lockMsg(t.dataset.part)); ui.tool = ui.tool === t.dataset.part ? null : t.dataset.part; ui.sel = -1; ui.toolRot = 0; document.querySelectorAll('.pitem').forEach(x => x.classList.toggle('on', x.dataset.part === ui.tool)); return drawBuild(); }
    act(t.dataset.act, t, e);
  });
  document.addEventListener('change', e => { if (e.target.classList && e.target.classList.contains('nslide')) { if (F) F.nsliding = false; const p = $('#nodepan'); if (p) p.dataset.sig = ''; } });
  document.addEventListener('input', e => { if (e.target.classList && e.target.classList.contains('nslide') && F && F.node) { F.nsliding = true; F.node.nu = +e.target.value * Math.PI / 180; return; } if (e.target.id === 'ptext') { paintSet('text', e.target.value.slice(0, 14)); paintPrev(); drawBuild(); return; }
     if (e.target.id === 'volr' && window.OFAudio) { OFAudio.setVolume(e.target.value / 100); const v = $('#volv'); if (v) v.textContent = e.target.value + '%'; } });
  document.addEventListener('change', e => { if (ui.screen === 'shop') onShopChange(e.target); });
  function act(a, t) {
    const d = design();
    switch (a) {
      case 'hubcrew': if (window.OFCrew) OFCrew.open(); return;
      case 'hubres': if (F || savedFlight()) go('flight'); else toast('Nenhum voo em andamento'); return;
      case 'ui2': { try { localStorage.setItem('of.ui2', ui2() ? '0' : '1'); } catch (e) { } applyUi2(); if (window.OFGfx && OFGfx.clearArt) OFGfx.clearArt(); closeModal(); go(ui2() ? 'hub' : 'build'); toast(ui2() ? 'Interface nova ligada' : 'Interface antiga'); return; }
      case 'dlist': modal('<h2>Foguetes salvos</h2><p class="hint">Cada foguete fica salvo sozinho. Toque em Abrir para editar outro.</p><div class="u2list">' + save.designs.map((x, i) => `<div class="item${i === save.cur ? ' on' : ''}"><div class="meta"><b>${esc(x.name)}</b><small>${x.parts.length} peças${i === save.cur ? ' · aberto' : ''}</small></div><button class="btn${i === save.cur ? '' : ' pri'}" data-act="dopen" data-i="${i}">${i === save.cur ? 'Aberto' : 'Abrir'}</button></div>`).join('') + '</div><div class="row" style="justify-content:center;margin-top:10px"><button class="btn" data-act="mclose">Fechar</button></div>'); return;
      case 'dopen': { const i = +t.dataset.i; if (save.designs[i]) { save.cur = i; persist(); ui.sel = -1; closeModal(); render(); toast('Aberto: ' + save.designs[i].name); } return; }
      case 'dnew': if (ui2()) toast('“' + d.name + '” ficou em Salvos'); save.designs.push({ name: 'Novo projeto ' + (save.designs.length + 1), parts: [] }); save.cur = save.designs.length - 1; persist(); ui.sel = -1; return render();
      case 'dpaint': return openPaint();
      case 'xray': save.xray = save.xray === false; persist(); if (t && t.classList) t.classList.toggle('on', save.xray !== false); return drawBuild();
      case 'pp': { paintSet(t.dataset.k, t.dataset.v); closeModal(); openPaint(); return drawBuild(); }
      case 'ppp': { const pp = design().parts[ui.sel]; if (!pp) return; pp.col = Object.assign({}, pp.col, { [t.dataset.k]: t.dataset.v }); persist(); closeModal(); openPaint(); return drawBuild(); }
      case 'pclr': { const pp = design().parts[ui.sel]; if (pp) { delete pp.col; persist(); } closeModal(); openPaint(); return drawBuild(); }
      case 'pauto': { delete design().paint; persist(); closeModal(); openPaint(); return drawBuild(); }
      case 'dauto': { const d = design(); pushUndo(d); Sim.autoStage(bw, d); persist(); toast('Estágios atribuídos automaticamente'); return render(); }
      case 'dana': {
        const rows = Sim.stageAnalysis(Sim.makeWorld(cfg), d); let tot = 0;
        const fmtT = s => s >= 90 ? Math.floor(s / 60) + 'min ' + Math.round(s % 60) + 's' : s.toFixed(0) + 's';
        const body = rows.length ? rows.map(r => { tot += r.dv; return `<tr><td>${r.stage}</td><td>${(r.m0 / 1000).toFixed(2)} t</td><td>${(r.fuel / 1000).toFixed(2)} t</td><td>${r.twrSL.toFixed(2)}</td><td>${r.ispVac.toFixed(0)} s</td><td>${fmtT(r.burn)}</td><td><b>${r.dv.toFixed(0)}</b> m/s</td></tr>`; }).join('') : '<tr><td colspan="7">Sem motores com combustível acoplado.</td></tr>';
        modal(`<h2>Análise por estágio</h2><table class="tbl"><tr><th>Est.</th><th>Massa</th><th>Comb.</th><th>TWR</th><th>Isp vác.</th><th>Queima</th><th>Δv</th></tr>${body}</table><p>Δv total: <b>${tot.toFixed(0)} m/s</b> · chegar à órbita baixa de Terra exige ≈ 4150 m/s no melhor caso; mire em 4500 (2250 de velocidade orbital + perdas por gravidade e arrasto).</p><p style="opacity:.7;font-size:12px">Estimativa: motores do mesmo estágio queimam juntos até acabar o combustível.</p><div class="row" style="justify-content:center"><button class="btn pri" data-act="mclose">Fechar</button></div>`);
        return; }
      case 'ddup': save.designs.push({ name: d.name + ' (cópia)', parts: clone(d.parts), paint: d.paint ? clone(d.paint) : undefined }); save.cur = save.designs.length - 1; persist(); return render();
      case 'psep': return openSep();
      case 'psd': return setSep(c => c + +t.dataset.v);
      case 'psv': return setSep(() => +t.dataset.v);
      case 'drename': { askText('Nome do projeto', d.name, n => { n = (n || '').trim(); if (n) { d.name = n; persist(); render(); toast('Renomeado'); } }); return; }
      case 'askyes': { const cb = ui.askCb; ui.askCb = null; closeModal(); if (cb) cb(); return; }
      case 'askok': { const i = $('#asktxt'), n = i ? i.value : '', cb = ui.askCb; ui.askCb = null; closeModal(); if (cb) cb(n); return; }
      case 'frn': { const q = F.w.vessels[+t.dataset.i]; if (!q) return; closeModal(); askText('Nome da nave', q.name, n => { n = (n || '').trim(); if (n) { q.name = n.slice(0, 40); try { persist(); } catch (e) { } toast('Renomeado'); } fleetModal(); }); return; }
      case 'ddel': if (save.designs.length <= 1) { toast('Mantenha ao menos um projeto'); return; } { const i = save.cur; askYes('Excluir este projeto?', '“' + (save.designs[i] && save.designs[i].name || '') + '” será apagado. Não dá para desfazer.', 'Excluir', () => { if (!save.designs[i]) return; save.designs.splice(i, 1); save.cur = 0; persist(); render(); toast('Projeto excluído'); }); } return;
      case 'bpshare': { const st = stats(), code = OFBlueprint.encode(d), msg = 'Blueprint Orbitforge: ' + d.name + ' (' + d.parts.length + ' peças)\n' + code; ui.bpMsg = msg;
        modal(`<h2>Blueprint</h2><div class="bpcard"><b>${esc(d.name)}</b><div class="bpmeta"><span>${d.parts.length} <span>peças</span></span><span>${(st.m / 1000).toFixed(1)} t</span><span>Δv ${Math.round(st.dv)} m/s</span><span>${money(st.cost)}</span></div></div><p class="bpmeta">Envie o código a um amigo; ele usa Projeto → Importar blueprint.</p><textarea id="bpcode" readonly style="min-height:110px">${esc(msg)}</textarea><div class="row" style="justify-content:center;margin-top:8px"><button class="btn pri" data-act="bpsend">Compartilhar</button><button class="btn" data-act="bpcopy">Copiar código</button><button class="btn" data-act="mclose">Fechar</button></div>`); return; }
      case 'bpcopy': return copyText(ui.bpMsg || '');
      case 'bpsend': { const m = ui.bpMsg || ''; if (N && N.share) N.share(m); else if (navigator.share) navigator.share({ text: m }).catch(() => { }); else copyText(m); return; }
      case 'bpimport': { const pre = N && N.paste ? N.paste() : ''; modal(`<h2>Importar blueprint</h2><textarea id="bpbox" style="min-height:130px" placeholder="Cole aqui o código do blueprint">${esc(/OFBP1:/.test(pre) ? pre : '')}</textarea><div id="bpsum" class="bpmeta" aria-live="polite"></div><div class="row" style="justify-content:center;margin-top:8px"><button class="btn pri" data-act="bpok">Importar</button><button class="btn" data-act="mclose">Cancelar</button></div>`); bpSummary(); return; }
      case 'bpok': { const r = OFBlueprint.decode(($('#bpbox') || {}).value, new Set(cfg.parts.map(q => q.id))); if (!r.ok) return toast(r.error); if (r.legacy) Sim.shieldFix(r.design); save.designs.push(r.design); save.cur = save.designs.length - 1; persist(); closeModal(); render(); toast(r.dropped ? 'Importado (' + r.dropped + ' peça(s) ignorada(s))' : 'Blueprint importado'); return; }
      case 'dcopy': return copyText(JSON.stringify(d));
      case 'dpaste': return askPaste('Colar projeto', txt => { const r = OFBlueprint.decode(txt, new Set(cfg.parts.map(q => q.id))); if (!r.ok) throw new Error(r.error); if (r.legacy) Sim.shieldFix(r.design); save.designs.push(r.design); save.cur = save.designs.length - 1; persist(); render(); if (r.dropped) toast('Importado (' + r.dropped + ' peça(s) ignorada(s))'); });
      case 'rot': if (ui.multi && ui.ms.length) return rotGroup(); return rotateSel();
      case 'multi': ui.multi = !ui.multi; ui.ms = ui.multi && ui.sel >= 0 ? [ui.sel] : []; ui.tool = null; if (ui.multi) ui.sel = -1; return render();
      case 'mall': ui.ms = design().parts.map((p, i) => i); return render();
      case 'mnone': ui.ms = []; return render();
      case 'nu': return nudge(0, 1); case 'nd': return nudge(0, -1); case 'nl': return nudge(-1, 0); case 'nr': return nudge(1, 0);
      case 'nfine': ui.fine = !ui.fine; return render();
      case 'ncen': return centerSel();
      case 'mirror': ui.mirror = !ui.mirror; return render();
      case 'dup': return dupSel();
      case 'dep': ui.dep = !ui.dep; toast(ui.dep ? 'Painéis e pernas abertos' : 'Painéis e pernas recolhidos'); return render();
      case 'flipx': case 'flipy': return flipSel(a === 'flipy');
      case 'zoom+': B.cell = clamp(B.cell * 1.2, 10, 70); return drawBuild();
      case 'zoom-': B.cell = clamp(B.cell / 1.2, 10, 70); return drawBuild();
      case 'sinc': case 'sdec': { const sl = selList(), p = d.parts[sl[0]]; if (!p) return toast('Selecione uma peça (ou use Vários)'); pushUndo(d); const order = [99, 0, 1, 2, 3, 4, 5, 6, 7, 8]; let i = order.indexOf(p.stage); if (i < 0) i = 0; i = (i + (a === 'sinc' ? 1 : -1) + order.length) % order.length; for (const k of sl) d.parts[k].stage = order[i]; persist(); return drawBuild(); } // com Vários, todas vão juntas para o estágio da primeira
      case 'mode': if (save.hard) return toast('Mundo difícil: sempre Carreira'); save.mode = career() ? 'free' : 'career'; persist(); renderNav(); if (career() && ui.screen === 'shop') ui.screen = 'build'; rebuild(); toast(career() ? 'Modo Carreira: custos e recompensas' : 'Modo Livre: sem custos'); render(); return;
      case 'sexp': return copyText(JSON.stringify({ orbitforge: 1, save }));
      case 'simp': return askPaste('Importar progresso', txt => {
        const o = JSON.parse(txt), sv = o && o.orbitforge ? o.save : o;
        if (!sv || !Array.isArray(sv.designs) || !sv.designs.length || !sv.designs.every(d => d && Array.isArray(d.parts))) throw new Error('Não é um progresso do Orbitforge');
        const go = on => { if (!on) for (const m of scriptMods(sv.mods)) m.scriptOff = true;
          try { localStorage.setItem(KEY + '.bak', localStorage.getItem(KEY) || ''); localStorage.setItem(KEY, JSON.stringify(sv)); } catch (e) { throw new Error('Sem espaço para salvar'); }
          location.reload(); };
        const sm = scriptMods(sv.mods); if (sm.length) { closeModal(); askScripts(sm, go); return 'keep'; } // progresso com scripts: pergunta antes de rodar código de terceiros
        go(true);
      });
      case 'tel': closeModal(); return openTel();
      case 'gskip': save.guide = 1; persist(); guideTick(null); return;
      case 'lefty': save.lefty = !save.lefty; persist(); applyPrefs(); return render();
      case 'csz': save.cs = ((save.cs || 0) + 1) % 3; persist(); applyPrefs(); return render();
      case 'cop': save.co = ((save.co || 0) + 1) % 3; persist(); applyPrefs(); return render();
      case 'btxt': save.bigtext = !save.bigtext; persist(); applyPrefs(); return render();
      case 'cblind': save.cb = !save.cb; persist(); applyPrefs(); return render();
      case 'vib': save.vib = save.vib === false; persist(); if (save.vib) buzz('stage'); render(); return;
      case 'gfxq': { const order = ['auto', 'high', 'low']; save.gfx = order[(order.indexOf(save.gfx || 'auto') + 1) % 3]; persist(); applyGfx(); render(); return; }
      case 'tour': save.guide = 0; if (F) F.guideI = 0; persist(); return showTour(0);
      case 'tournext': return showTour(+t.dataset.i);
      case 'lang': window.OFI18n.set(window.OFI18n.lang === 'pt' ? 'en' : 'pt'); return;
      case 'cswap': { ensureContracts(); const i = +t.dataset.i; save.contracts[i] = newContract(save.contracts); persist(); return render(); }
      case 'mreset': askYes('Apagar o progresso das missões?', 'Não dá para desfazer.', 'Apagar', () => { save.missions = {}; persist(); render(); }); return;
      case 'undo': if (!undoRedo(d, true)) return toast('Nada para desfazer'); ui.sel = -1; ui.ms = []; persist(); return drawBuild();
      case 'redo': if (!undoRedo(d, false)) return toast('Nada para refazer'); ui.sel = -1; ui.ms = []; persist(); return drawBuild();
      case 'pdel': { const dl = selList(); if (!dl.length) return toast('Selecione uma peça'); pushUndo(d); dl.sort((x, y) => y - x).forEach(i => d.parts.splice(i, 1)); ui.sel = -1; ui.ms = []; persist(); return drawBuild(); }
      case 'launch': { const errs = Sim.validateDesign(bw, d); if (errs.length) return toast(errs[0]); const lk = design().parts.find(q => isLocked(q.pid)); if (lk) return toast(lockMsg(lk.pid)); const cst = stats().cost; if (career() && cst > save.funds) return toast('Fundos insuficientes: custo ' + money(cst) + ', você tem ' + money(save.funds)); { const skip = ui.noWarn; ui.noWarn = false; const wn = skip ? [] : launchWarnings(d); if (wn.length && !(navigator.webdriver && !/[?&]warn=1/.test(location.search))) { return modal('<h2>Aviso</h2><p>' + wn.map(x => '- ' + x).join('<br>') + '</p><div class="row" style="justify-content:center"><button class="btn" data-act="mclose">Cancelar</button><button class="btn pri" data-act="launchwarn">Lançar mesmo assim</button></div>'); } } const askAdd = !(navigator.webdriver && !/[?&]add=1/.test(location.search)); if (!F && askAdd) resumeFlight(); /* voo salvo em disco também conta */ if (flightAlive() && askAdd) { return act('launchadd', t); } F = null; clearFlight(); if (career()) { save.funds -= cst; persist(); } PAID = cst; return go('flight'); }
      case 'clrdeb': { if (!F) return; const w = F.w, list = w.vessels.filter(v => v !== w.active && isDebris(v)); closeModal();
        if (!list.length) return toast('Nenhum detrito para limpar');
        return modal('<h2>Limpar detritos?</h2><p>Serão removidos <b>' + list.length + '</b> objetos sem cápsula, cabine de rover ou núcleo robótico (estágios usados, carenagens, ruínas…):</p><p class="hint">' + esc(list.slice(0, 8).map(v => v.name).join(', ') + (list.length > 8 ? '…' : '')) + '</p><p class="hint">Só ficam as naves com cápsula, cabine de rover ou núcleo robótico.</p><div class="row" style="justify-content:center"><button class="btn" data-act="mclose">Cancelar</button><button class="btn dng" data-act="clrdebgo">Remover</button></div>'); }
      case 'clrdebgo': { if (!F) return; const w = F.w, n0 = w.vessels.length; w.vessels = w.vessels.filter(v => v === w.active || !isDebris(v)); closeModal(); const n = n0 - w.vessels.length; saveFlight(); return toast(n + ' detritos removidos'); }
      case 'launchwarn': closeModal(); ui.noWarn = true; return act('launch', t); // "mesmo assim" só ignora o aviso: NÃO apaga as naves salvas
      case 'launchadd': { closeModal(); const cst = stats().cost; if (career() && cst > save.funds) return toast('Fundos insuficientes: custo ' + money(cst) + ', você tem ' + money(save.funds)); if (!flightAlive() || !addToFlight()) return; if (career()) { save.funds -= cst; persist(); } PAID = 0; return go('flight'); }
      case 'wipeask': return modal('<h2>Apagar todas as naves?</h2><p>Isso remove <b>todas</b> as naves salvas do voo (satélites, estações, foguetes pousados…). Não dá para desfazer. Seus fundos, missões e projetos continuam.</p><p class="hint">Para apagar só algumas, use <b>Frota</b> no menu de voo.</p><div class="row" style="justify-content:center"><button class="btn pri" data-act="mclose">Cancelar</button><button class="btn dng" data-act="wipego">Apagar tudo</button></div>');
      case 'wipego': { closeModal(); F = null; clearFlight(); return toast('Todas as naves foram apagadas'); }
      case 'launchgo': { closeModal(); const cst = stats().cost; if (career() && cst > save.funds) return toast('Fundos insuficientes: custo ' + money(cst) + ', você tem ' + money(save.funds)); F = null; clearFlight(); if (career()) { save.funds -= cst; persist(); } PAID = cst; return go('flight'); }
      // voo
      case 'map': F.map = !F.map; if (F.map) { F.follow = false; F.mz = 0; F.pan = [0, 0]; F.focus = null; } return;
      case 'mtgt': { const id = t.dataset.id; F.tgtBody = F.tgtBody === id ? null : id; F.predK = null; const b = F.w.bodies[id]; toast(F.tgtBody ? 'Alvo: ' + b.name : 'Alvo removido'); const mb = $('#mapbar'); if (mb) mb.dataset.k = ''; const np = $('#nodepan'); if (np) np.dataset.sig = ''; return; }
      case 'mfocus': F.focus = t.dataset.id; F.follow = false; F.mz = 0; F.pan = [0, 0]; return;
      case 'mfit': F.follow = false; F.mz = 0; F.pan = [0, 0]; return;
      case 'mship': F.focus = null; F.follow = true; F.mz = 0; F.pan = [0, 0]; return;
      case 'u2det': document.body.classList.toggle('u2det-on'); drawBuild(); return;
      case 'railx': ui.railOpen = !ui.railOpen; { const r = document.querySelector('.u2rail'); if (r) r.classList.toggle('open', ui.railOpen); const x = document.querySelector('.rail-x'); if (x) x.textContent = ui.railOpen ? '›' : '‹'; } return;
      case 'infob': case 'infof': { save.hide = save.hide || {}; const k = a === 'infob' ? 'b' : 'f'; save.hide[k] = !save.hide[k]; persist(); applyInfoVis(); const bt = t.closest('button') || t; bt.classList.toggle('on', !save.hide[k]); return; }
      case 'pop_proj': case 'pop_man': case 'pop_sas': case 'pop_fmore': case 'pop_stg': case 'pop_bmore': return popMenu(t, popItems(a.slice(4)), a.slice(4));
      case 'sasset': { const v = F.w.active; if (v && t.dataset.m) v.sas = t.dataset.m; return; }
      case 'sasnode': { const v = F.w.active; if (!F.node) return toast('Crie um nó de manobra primeiro'); if (v) v.sas = 'node'; return; }
      case 'sas': { const v = F.w.active; if (v) nextSas(v); return; }
      case 'wap': case 'wpe': case 'wnd': { const v = F.w.active, ni = a === 'wnd' && v ? nodeInfo(v) : null; if (a === 'wnd' && (!ni || ni.eta == null || ni.eta - (ni.burn || 0) / 2 - 15 < 3)) return toast(ni ? 'Já é hora da manobra' : 'Crie um nó de manobra primeiro'); const et = a === 'wnd' ? { nd: 1 } : v && Sim.eventTimes(F.w, v); if (!et) return toast('Sem órbita fechada para saltar'); if (v.landed || Sim.fine(F.w, v) || v.throttle > 0) return toast('Salto de tempo só no espaço, sem empuxo'); F.autoWarp = { kind: a === 'wap' ? 'ap' : a === 'wnd' ? 'nd' : 'pe' }; toast(a === 'wap' ? 'Indo ao apoastro…' : a === 'wnd' ? 'Indo ao nó de manobra…' : 'Indo ao periastro…'); return; }
      case 'wup': F.autoWarp = null; F.warpI = Math.min(warpLevels().length - 1, F.warpI + 1); return;
      case 'wdn': F.autoWarp = null; F.warpI = Math.max(0, F.warpI - 1); return;
      case 'w1': F.autoWarp = null; F.warpI = 0; return;
      case 'fz+': if (F.map && !F.focus) F.follow = true; if (F.map) F.mz = Math.max(F.mzMin || 0.05, F.mz / 1.5); else F.zoom = Math.max(0.01, F.zoom / 1.5); return;
      case 'fz-': if (F.map && !F.focus) F.follow = true; if (F.map) F.mz = Math.min(F.mzMax || 1e9, F.mz * 1.5); else F.zoom = Math.min(6000, F.zoom * 1.5); return;
      case 'ctlmore': { const c = $('#ctl'); c.classList.toggle('more'); document.body.classList.toggle('hudmore', c.classList.contains('more')); return; }
      case 'stage': return fireStage();
      case 'dock': { const v = F.w.active; if (!v) return; if (Sim.dockCandidate(F.w, v)) { const r = Sim.dock(F.w, v); if (!r.ok) toast(r.msg); else { toast('Acoplamento concluído'); window.OFAudio && OFAudio.sfx('dock'); } } else if (Sim.undock(F.w, v)) { toast('Desacoplado'); window.OFAudio && OFAudio.sfx('dock'); } return; }
      case 'abuy': { const d = partDef(t.dataset.id), A = save.alien; if (!d || !d.alien || A.owned[d.id]) return; const pr = aPrice(d); if (career() && save.funds < pr) { window.OFAudio && OFAudio.sfx('deny'); return toast('Fundos insuficientes: custa ' + money(pr)); } if (career()) save.funds -= pr; A.owned[d.id] = Date.now(); persist(); toast(d.name + ' comprado! Já aparece na montagem.'); window.OFAudio && OFAudio.sfx('coin'); if (ui.screen === 'joaquim') render(); else { closeModal(); colonyModal(); } return; }
      case 'ainvite': { const A = save.alien, v = F && F.w.active; if (!v || v.dead || A.joaquim || A.pending > 0) return; if (career() && save.funds < ALIEN_TAX) return toast('Fundos insuficientes: custa ' + money(ALIEN_TAX)); if (career()) save.funds -= ALIEN_TAX; A.pending = career() ? ALIEN_TAX : 0.001; v.joaquim = true; persist(); closeModal(); toast('Joaquim embarcou! Leve-o em segurança até a Terra.'); return; }
      case 'colshop': if (F && roverAtDoor(F.w.active)) enterColony(); return;
      case 'a_pump': { const v = F.w.active; if (v) { v.pump = !v.pump; toast(v.pump ? 'Bomba ligada: aproxime outra nave (< 50 m)' : 'Bomba desligada'); } return; }
      case 'a_beam': { const v = F.w.active; if (v) { v.beam = !v.beam; toast(v.beam ? 'Raio ligado: precisa de outra nave a menos de 20 km' : 'Raio desligado'); } return; }
      case 'a_fair': { const v = F.w.active; if (v && Sim.jettisonFairing(F.w, v, true)) { toast('Carenagem aberta'); window.OFAudio && OFAudio.sfx('fairing'); } return; }
      case 'a_rcs': { const v = F.w.active; if (v) { v.rcsOff = !v.rcsOff; v.rcsBurn = 0; v.rcsRot = 0; toast(v.rcsOff ? 'RCS desligado' : 'RCS ligado'); window.OFAudio && OFAudio.sfx('click'); } return; }
      case 'a_recall': return act('recall', t);
      case 'a_recover': { if (!canRecover()) return toast('Só dá para recuperar pousado e parado no planeta de origem'); const v = F.w.active, g = recoverValue(v); if (career() && g > 0) { save.funds += g; persist(); toast('Foguete recuperado: ' + money(g) + ' (metade do valor)'); } else toast('Foguete recuperado'); PAID = 0;
        // só essa nave sai do voo: satélites e estações que ficaram no espaço continuam salvos
        F.w.vessels = F.w.vessels.filter(q => q !== v); const rest = F.w.vessels.find(q => !q.dead && q.parts.length); if (rest) { F.w.active = rest; saveFlight(); } else clearFlight(); F = null; closeModal(); return go('build'); }
      case 'a_astro': { const v = F.w.active; if (!v || !v.landed) return toast('Pouse a nave primeiro'); F._zoom0 = F.zoom; F.zoom = 0.035; F.map = false; OFAstro.camDy = -0.1; OFAstro.sx = 2.8; OFAstro.camSx = 2.8; OFAstro.onEnd = () => { if (F && F._zoom0) { F.zoom = F._zoom0; F._zoom0 = 0; } OFAstro.camDy = 0; OFAstro.camSx = 0; }; OFAstro.onDeath = () => { const ca = OFAstro.cause || 'oxigenio', Bd = F.w.bodies[v.body], n = window.OFCrew && OFCrew.lose ? OFCrew.lose({ cause: OFAstro.causeTxt(ca), body: v.body, bodyName: Bd ? Bd.name : '' }) : null; OFAstro.stop(); if (OFAstro.onEnd) OFAstro.onEnd(); window.OFAudio && OFAudio.sfx('deny'); buzz('boom'); toast((n || 'O astronauta') + ' morreu ' + OFAstro.causeTxt(ca) + '.'); renderNav(); }; OFAstro.onColony = () => { OFAstro.o2 = 100; OFAstro.dir = 0; OFAstro.hold = 0; enterColony('astro'); }; OFAstro.start(); return; }
      case 'a_legs': { const v = F.w.active; if (v) { const lo = !!v.legsWant; if (lo && v.landed) { toast('Pousada, a nave se apoia nas pernas: decole para recolher'); window.OFAudio && OFAudio.sfx('deny'); return; } Sim.setLegs(F.w, v, !lo); toast(v.legsWant ? 'Pernas abrindo…' : 'Pernas recolhendo…'); } return; }
      case 'a_solar': { const v = F.w.active; if (v) { const r = Sim.toggleSolar(F.w, v); toast(r ? 'Painéis abrindo…' : 'Painéis recolhendo…'); window.OFAudio && OFAudio.sfx('solar'); } return; }
      case 'a_jet': { const v = F.w.active; if (v && Sim.jettison(F.w, v)) { toast('Placas soltas: levaram o calor'); window.OFAudio && OFAudio.sfx('stage'); } return; }
      case 'a_anchor': { const v = F.w.active; if (!v) return; if (v.anchored) { v.anchored = false; toast('Âncoras soltas'); } else if (v.landed) { v.anchored = true; toast('Ancorado: sem tombar; minerando pedras'); } else toast('Só dá para ancorar pousado'); return; }
      case 'a_assist': { const v = F.w.active; if (v) { v.assist = !v.assist; v.assistBrake = false; toast(v.assist ? 'Pouso assistido ligado (abaixo de 30 km)' : 'Pouso assistido desligado'); } return; }
      case 'a_rail': { const v = F.w.active; if (!v) return; const r = Sim.railLaunch(F.w, v); if (r.ok) { window.OFAudio && OFAudio.sfx('stage'); toast('Lançado pelo trilho!'); } else { window.OFAudio && OFAudio.sfx('deny'); toast(r.msg); } return; }
      case 'a_harpoon': { const v = F.w.active; if (!v) return; const r = Sim.harpoonFire(F.w, v); if (r.ok) { window.OFAudio && OFAudio.sfx('chime'); toast('Arpão fixou a nave'); } else { window.OFAudio && OFAudio.sfx('deny'); toast(r.msg); } return; }
      case 'a_claw': { const v = F.w.active; if (!v) return; if (v.parts.some(p => p.def.type === 'claw' && p.held)) { Sim.releaseClaw(F.w, v); toast('Garra solta a nave'); } else { const r = Sim.capture(F.w, v); toast(r.ok ? 'Nave capturada!' : r.msg); } return; }
      case 'fleet': if (F) { F.paused = true; F.pauseModal = true; fleetModal(); } return;
      case 'fgo': { const q = F.w.vessels[+t.dataset.i]; if (q && !q.dead) { F.w.active = q; toast('Controlando: ' + q.name); } closeModal(); return; }
      case 'fdel': { const q = F.w.vessels[+t.dataset.i]; if (!q) return; if (F.delAsk !== q.id) { F.delAsk = q.id; closeModal(); F.paused = true; F.pauseModal = true; return fleetModal(); } F.delAsk = null; if (q === F.w.active) { const o = F.w.vessels.find(x => x !== q && !x.dead); if (!o) { toast('Esta é a única nave'); return; } F.w.active = o; } F.w.vessels = F.w.vessels.filter(x => x !== q); saveFlight(); closeModal(); F.paused = true; F.pauseModal = true; fleetModal(); return; }
      case 'tmax': if (F.w.active) F.w.active.throttle = 1; return;
      case 'tcut': if (F.w.active) F.w.active.throttle = 0; return;
      case 'path': F.showPath = F.showPath === false; return;
      case 'alarm': save.alarm = save.alarm === 'off' ? undefined : save.alarm === 'vis' ? 'off' : 'vis'; persist(); toast(save.alarm === 'off' ? 'Alarmes desligados' : save.alarm === 'vis' ? 'Alarmes sem som (só a faixa vermelha)' : 'Alarmes com som e faixa'); return render();
      case 'snd': window.OFAudio && OFAudio.setMuted(!OFAudio.isMuted()); return;
      case 'ves': { const ctl = x => !x.dead && (x.hasPod || x.parts.some(p => p.def.type === 'pod')), live = F.w.vessels.filter(ctl); if (!ctl(F.w.active)) live.unshift(F.w.active); /* só naves com comando; destroços não entram no revezamento */ if (live.length < 2) return toast('Só há uma nave'); const i = live.indexOf(F.w.active); F.w.active = live[(i + 1) % live.length]; toast('Controlando: ' + F.w.active.name); return; }
      case 'node': { const v = F.w.active; if (!v || v.body !== (F.focus || v.body) && F.focus) return toast('Selecione a nave no mapa'); if (F.node) { if (F.nodeHide) { F.nodeHide = false; const np = $('#nodepan'); if (np) np.dataset.sig = ''; return; } F.node = null; return; } if (!F.map) F.map = true; const el = Sim.elements(F.w, v); const sg = el.ccw ? 1 : -1; let nu0 = sg * (Math.atan2(v.y, v.x) - el.argPe); nu0 = ((nu0 % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; F.nodeCol = window.innerHeight < 420; F.mz = 0; F.nodeHide = false; F.node = { nu: el.bound && el.e > 0.002 ? 0 : clamp(nu0 + 1.2, -3, 3), pro: 0, rad: 0, body: v.body, el0: Object.assign({}, el) }; /* nó fixo: ancorado na órbita do momento da criação */ return; }
      case 'nstep': F.nstep = +t.dataset.v || 10; { const p = $('#nodepan'); if (p) p.dataset.sig = ''; } return;
      case 'nhide': F.nodeHide = true; { const p = $('#nodepan'); if (p) p.style.display = 'none'; document.body.classList.remove('nodeedit'); const mb = $('#mapbar'); if (mb) mb.dataset.k = ''; } toast('Painel fechado: o nó continua no mapa'); return;
      case 'nopen': F.nodeHide = false; { const p = $('#nodepan'); if (p) p.dataset.sig = ''; const mb = $('#mapbar'); if (mb) mb.dataset.k = ''; } return;
      case 'ncol': F.nodeCol = !F.nodeCol; { const p = $('#nodepan'); if (p) p.dataset.sig = ''; } return;
      case 'ndv': { const nd = F.node; if (!nd) return; const k = t.dataset.k, val = +t.dataset.v; if (k === 'pro') nd.pro += val; else if (k === 'rad') nd.rad += val; else if (k === 'nu') nd.nu = ((nd.nu + val * Math.PI / 180 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI; else if (k === 'at') nd.nu = val ? Math.PI : 0; else if (k === 'zero') { nd.pro = 0; nd.rad = 0; } else if (k === 'circ') { const v = F.w.active, B = v && F.w.bodies[v.body], el = v && (nd.el0 || Sim.elements(F.w, v)); if (!el || !el.bound) return toast('Só dá para circularizar uma órbita fechada'); nd.nu = val ? Math.PI : 0; nd.rad = 0; const st = Sim.stateAtNu(el, nd.nu); nd.pro = Math.sqrt(B.mu / st.r) - Math.hypot(st.vx, st.vy); toast(val ? 'Nó no ponto alto: queime para circularizar' : 'Nó no ponto baixo: queime para circularizar'); } else if (k === 'del') F.node = null; return; }
      case 'pause': F.paused = true; return;
      case 'hudmode': save.hudMode = hudLean() ? 'completa' : 'limpa'; persist(); renderNav(); document.querySelectorAll('[data-act=hudmode]').forEach(b => { b.textContent = b.dataset.o ? hudModeLbl() : 'Interface: ' + (hudLean() ? 'enxuta (trocar para completa)' : 'completa (trocar para enxuta)'); }); return;
      case 'leanfull': if (F) F.hudFull = !F.hudFull; return;
      case 'ptab': { const o = $('#main .overlay'); if (o) o.remove(); if (t.dataset.t === 'help') { ui.helpModal = true; ui.modal = helpModalHtml(); $('#main').insertAdjacentHTML('beforeend', ui.modal); } else { ui.helpModal = false; modal(pauseHtml()); } return; }
      case 'fexit': saveFlight(); F = null; closeModal(); toast('Voo salvo: satélites e estações continuam em órbita'); return go('build');
      case 'fresume': if (resumeFlight()) { closeModal(); go('flight'); } return;
      case 'endflight': { if (canRecall()) return act('recall', t); closeModal(); modal('<h2>Encerrar voo?</h2><p>A nave e o progresso deste voo serão descartados. Para guardar as naves, use <b>Frota</b> ou volte para <b>Montar</b> sem encerrar.</p><div class="row" style="justify-content:center"><button class="btn dng" data-act="endflight2">Encerrar voo</button><button class="btn" data-act="mclose">Cancelar</button></div>'); return; }
      case 'endflight2': { F = null; clearFlight(); refundJoaquim('Voo encerrado: Joaquim voltou à colônia (reembolso)'); closeModal(); return go('build'); }
      case 'fdiscard2': clearFlight(); closeModal(); return;
      case 'fdiscard': clearFlight(); refundJoaquim('Voo descartado: Joaquim voltou à colônia (reembolso)'); render(); return;
      case 'retry': { if (F && F.w.vessels.some(q => !q.dead && q !== F.w.active && q.parts.length)) { closeModal(); if (addToFlight()) { PAID = 0; return go('flight'); } return; } F = null; clearFlight(); closeModal(); return go('flight'); }
      case 'recall': { if (!canRecall()) return toast('Só dá para recolher antes de decolar'); if (career() && PAID > 0) { save.funds += PAID; persist(); toast('Foguete recolhido: ' + money(PAID) + ' devolvidos'); } else toast('Foguete recolhido'); PAID = 0; F = null; clearFlight(); closeModal(); return go('build'); }
      case 'tobuild': { const keep = F && F.w.vessels.some(q => !q.dead && q.parts.length && (q !== F.w.active || !F.over)); if (keep) { saveFlight(); toast('Todas as naves foram salvas (apague as que não quiser em Frota)'); } else clearFlight(); F = null; closeModal(); return go('build'); }
      // oficina
      case 'eopen': ui.edit = { kind: ui.shop, id: t.dataset.id }; return render();
      case 'edone': ui.edit = null; return render();
      case 'enew': { const kind = ui.shop, list = cfg[kind], base = clone(list[list.length - 1]); base.id = uniqueId((base.name || base.id) + ' novo', list); base.name = (base.name || '') + ' (novo)'; if (kind === 'bodies') base.parent = base.parent || cfg.bodies[0].id; userMod()[kind].push(base); persist(); rebuild(); ui.edit = { kind, id: base.id }; return render(); }
      case 'addfield': { const k = prompt('Nome do campo (ex.: cdMul, genW, torque, atmo.height)'); if (!k) return; const raw = prompt('Valor (JSON: número, "texto", true…)', '0'); if (raw == null) return; let val; try { val = JSON.parse(raw); } catch (e) { return toast('JSON inválido'); } setPath(overrideOf(ui.edit.kind, ui.edit.id), k, val); persist(); rebuild(); return render(); }
      case 'restore': { const u = userMod(), k = ui.edit.kind, base = D[k].find(x => x.id === ui.edit.id); if (!base) { const id = ui.edit.id; askYes('Item criado por você: excluir?', '', 'Excluir', () => { u[k] = u[k].filter(x => x.id !== id); ui.edit = null; persist(); rebuild(); render(); }); return; } u[k] = u[k].filter(x => x.id !== ui.edit.id); persist(); rebuild(); return render(); }
      case 'resetphys': userMod().settings = {}; persist(); rebuild(); return render();
      case 'mcopy': return copyText(JSON.stringify(save.mods[+t.dataset.i], null, 1));
      case 'mdel': { const i = +t.dataset.i; askYes('Excluir este mod?', '', 'Excluir', () => { save.mods.splice(i, 1); persist(); rebuild(); render(); }); } return;
      case 'mimport': return askPaste('Importar mod', txt => { const o = JSON.parse(txt); if (!isObj(o)) throw new Error('JSON deve ser um objeto'); o.id = 'mod_' + Date.now().toString(36); o.enabled = true; o.name = o.name || 'Mod importado'; delete o.scriptOff;
        const go = on => { if (!on) o.scriptOff = true; else delete o.scriptOff; save.mods.push(o); persist(); rebuild(); render(); toast(on ? 'Mod importado' : 'Mod importado com o script desligado'); };
        if (scriptMods([o]).length) { closeModal(); askScripts([o], go); return 'keep'; } go(true); });
      case 'mscr': { const md = save.mods[+t.dataset.i]; if (md) askYes('Ligar o script deste mod?', 'Ele roda código dentro do jogo, com acesso ao jogo e à área de transferência. Só ligue scripts de quem você confia.', 'Ligar', () => { delete md.scriptOff; persist(); rebuild(); render(); toast('Script ligado (vale no próximo voo)'); }); return; }
      case 'scroff': case 'scron': { const cb = ui.scrCb; ui.scrCb = null; closeModal(); if (cb) { try { cb(a === 'scron'); } catch (e) { toast('Falhou: ' + e.message); } } return; }
      case 'pok': { const txt = ($('#pasteBox') || {}).value || ''; try { if (ui.pasteCb(txt) !== 'keep') closeModal(); } catch (e) { toast('Falhou: ' + e.message); } return; }
      case 'scrsave': userMod().script = $('#scr').value; delete userMod().scriptOff; persist(); rebuild(); return toast('Script salvo (vale no próximo voo)');
    }
  }
  window.onBack = () => { if (window.OFMenu && OFMenu.isOpen()) return OFMenu.back(); if (ui.modal) { closeModal(); return true; } if (ui.screen === 'flight' && F && !F.over) { if (F.map) { F.map = false; return true; } if (!F.paused) { F.paused = true; return true; } } if (ui2() && ui.screen !== 'hub') { go('hub'); return true; } if (!ui2() && ui.screen !== 'build') { go('build'); return true; } return false; };
  if (window.OFAudio && !OFAudio._buzz) { const sfx0 = OFAudio.sfx; OFAudio.sfx = n => { buzz(n); sfx0(n); }; OFAudio._buzz = true; }
  window.onPauseApp = () => { if (F) { F.paused = true; saveFlight(); } try { window.OFAudio && OFAudio.suspend(); } catch (e) { } };
  window.onResumeApp = () => { try { window.OFAudio && OFAudio.resume(); } catch (e) { } };
  window.addEventListener('resize', () => { if (ui.screen === 'build') drawBuild(); else if (ui.screen === 'hub') drawHub(); });
  /* ───────────── erros: nunca congelar nem perder o salvamento ───────────── */
  let errShown = false, errLog = [];
  function showError(msg, stack) {
    errLog.push({ t: Date.now(), msg: String(msg), stack: String(stack || '').slice(0, 600) }); if (errLog.length > 10) errLog.shift();
    if (errShown) return; errShown = true;
    try { if (F) F.paused = true; } catch (e) { }
    const d = document.createElement('div'); d.className = 'overlay'; d.id = 'errcard'; d.style.zIndex = 99;
    d.innerHTML = '<div class="box" data-stop="1"><h2>Algo deu errado</h2><p>O jogo encontrou um problema, mas o seu progresso salvo está seguro.</p><div class="row" style="justify-content:center"><button class="btn pri" id="errretry">Tentar de novo</button><button class="btn" id="errmenu">Voltar ao menu</button><button class="btn" id="errcopy">Copiar detalhes</button></div></div>';
    document.body.appendChild(d);
    const close = () => { d.remove(); errShown = false; };
    d.querySelector('#errretry').onclick = () => { close(); try { if (F) { F.paused = false; F.last = performance.now(); } } catch (e) { } };
    d.querySelector('#errmenu').onclick = () => { close(); try { F = null; ui.modal = null; go('build'); } catch (e) { location.reload(); } }; /* não grava nada: o último salvamento bom fica */
    d.querySelector('#errcopy').onclick = () => { const t = 'Orbitforge ' + (window.OF_VER || '') + '\n' + errLog.map(x => new Date(x.t).toISOString() + ' ' + x.msg + '\n' + x.stack).join('\n'); try { navigator.clipboard.writeText(t); toast('Detalhes copiados'); } catch (e) { toast('Não foi possível copiar'); } };
  }
  window.addEventListener('error', e => { if (e && e.error) showError(e.message, e.error.stack); });
  window.addEventListener('unhandledrejection', e => { const r = e.reason; showError(r && r.message || r, r && r.stack); });
  window.__showError = showError; /* usado nos testes (QA) */
  if (loadNote) setTimeout(() => toast(loadNote), 800);
  // pré-gera as texturas de planeta em tempo ocioso, uma por vez, para não travar na primeira vez que aparecem
  setTimeout(() => { const ids = ['terra', 'luna', 'sol', 'jovo', 'rusta', 'mira', 'vulc', 'titan', 'gelo', 'glacia', 'nix', 'cinza', 'foba', 'dimo', 'nevo', 'eos']; let i = 0; (function nx() { const b = (D.bodies || []).find(q => q.id === ids[i++]); if (b && window.OFGfx && window.OFGfx.planetTex) { try { window.OFGfx.planetTex(b); } catch (e) { } } if (i < ids.length) setTimeout(nx, 700); })(); }, 3000);
  window.__dev = { B, get F() { return F; }, get save() { return save; }, get cfg() { return cfg; }, go, Sim, ui, rebuild, act };

  const CS = [1, 1.2, 0.85], CO = [1, 0.7, 0.45];
  function applyPrefs() {
    const b = document.body, r = document.documentElement.style;
    b.classList.toggle('lefty', !!save.lefty); b.classList.toggle('bigtext', !!save.bigtext); b.classList.toggle('cb', !!save.cb);
    r.setProperty('--cs', CS[save.cs || 0]); r.setProperty('--co', CO[save.co || 0]);
  }
  applyPrefs(); applyUi2();
  rebuild(); renderNav(); render();
  applyGfx();
  window.OF_VER = APP_VERSION;
  if (window.OFAstro) { OFAstro.getSave = () => save; OFAstro.persist = persist; OFAstro.money = money; }
  function afterEnter(then) {
    if (then === 'help') return go('help');
    if (ui2() && then !== 'bp') { go('hub'); if (then === 'new') toast('Mundo criado: ' + W0.name); return; }
    if (then === 'bp') { go('build'); return act('bpimport'); }
    if (then === 'new') toast('Mundo criado: ' + W0.name);
    if (!save.tour && !savedFlight() && (!navigator.webdriver || /[?&]tour=1/.test(location.search))) { save.tour = 1; persist(); showTour(0); }
    if (savedFlight()) modal('<h2>Voo salvo</h2><p>Você tem um voo em andamento. Quer continuar?</p><div class="row" style="justify-content:center"><button class="btn pri" data-act="fresume">Continuar voo</button><button class="btn" data-act="fdiscard2">Descartar</button></div>');
  }
  if (window.OFMenu) {
    if (window.OFNotify) { const openMis = () => { if (F && ui.screen === 'flight' && !F.over) { F.paused = true; saveFlight(); } go('missions'); }; OFNotify.init({ hold: () => !!(document.querySelector('#main .overlay') || ui.screen === 'missions' || (F && ui.screen === 'flight' && F.over)), open: openMis, openSet: () => { go('build'); }, sound: () => { try { window.OFAudio && OFAudio.sfx('chime'); } catch (e) { } } }); }
    try { checkSets(true); } catch (e) { }
    OFMenu.init({ toast, enter: afterEnter, crowd: crowdWorld, paste: () => (N && N.paste ? N.paste() : ''), copy: t => { if (N && N.copy) N.copy(t); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast('Mundo copiado'), () => toast('Não foi possível copiar')); else toast('Sem área de transferência'); }, exit: () => { if (N && N.exit) N.exit(); else { try { window.close(); } catch (e) { } } } });
    let skip = null; try { skip = sessionStorage.getItem('of.enter'); sessionStorage.removeItem('of.enter'); } catch (e) { }
    if (skip || (navigator.webdriver && !/[?&]menu=1/.test(location.search))) afterEnter(skip && skip !== '1' ? skip : null); else OFMenu.show('main');
  } else afterEnter(null);
})();
