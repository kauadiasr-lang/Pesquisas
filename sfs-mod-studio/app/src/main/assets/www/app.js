'use strict';
/* SFS Mod Studio — interface web hospedada no WebView. Tudo offline; arquivos passam pela ponte `Android`. */

// ───────────── utilidades ─────────────
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const slug = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
const num = (v, d = 0) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
const fmt = (n, d = 2) => Number.isFinite(n) ? (+n.toFixed(d)).toLocaleString('pt-BR') : '—';
const clone = o => JSON.parse(JSON.stringify(o));
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2400); }

// ───────────── dados do jogo (categorias encontradas no APK) ─────────────
const CATS = [['aero', 'Aerodinâmica'], ['boosters', 'Boosters'], ['control', 'Controle'], ['docking', 'Acoplamento'], ['electricity', 'Eletricidade'],
  ['fairings', 'Carenagens'], ['fuel', 'Combustível'], ['ground_engines', 'Motores de solo'], ['heat_protection', 'Proteção térmica'],
  ['lander_engines', 'Motores de pouso'], ['landing', 'Pouso'], ['mounts', 'Suportes'], ['parachutes', 'Paraquedas'], ['staging', 'Estágios'],
  ['structural', 'Estrutura'], ['utility', 'Utilidades'], ['vacuum_engines', 'Motores de vácuo'], ['wheels', 'Rodas']];
const catName = k => (CATS.find(c => c[0] === k) || [0, k])[1];

const MODULES = {
  engine: { t: 'Motor', ic: '🔥', def: { thrust: 200, isp: 300, fuelFlow: 0, gimbal: 0, flameColor: '#ffb020', ignition: true } },
  fuel: { t: 'Tanque de combustível', ic: '⛽', def: { capacity: 1000, resource: 'Combustível' } },
  rcs: { t: 'RCS (propulsores de atitude)', ic: '🌀', def: { thrust: 5, isp: 220 } },
  parachute: { t: 'Paraquedas', ic: '🪂', def: { drag: 6, deployHeight: 1500, semiHeight: 3000 } },
  heat: { t: 'Proteção térmica', ic: '🛡️', def: { tolerance: 3200, shield: true } },
  docking: { t: 'Porta de acoplamento', ic: '🔗', def: { range: 1.5 } },
  separator: { t: 'Separador / decoupler', ic: '✂️', def: { force: 10 } },
  wheel: { t: 'Roda', ic: '🛞', def: { radius: 0.4, motor: 5 } }
};
// Extensões: guardadas no pacote como dados; só têm efeito se o jogo/outro mod souber lê-las.
const EXT = {
  solar: { t: 'Painel solar', ic: '☀️', def: { watts: 120, tracking: false, deployable: true } },
  battery: { t: 'Bateria', ic: '🔋', def: { wh: 500, maxChargeW: 200, maxDischargeW: 400 } },
  generator: { t: 'Gerador (RTG / célula)', ic: '⚛️', def: { kind: 'rtg', watts: 60, halfLifeYears: 87.7 } },
  consumer: { t: 'Consumo elétrico', ic: '🔌', def: { watts: 15, priority: 3 } },
  antenna: { t: 'Antena', ic: '📡', def: { range: 50000, relay: false, watts: 8 } }
};

const PRESETS = [
  { n: 'Motor', ic: '🔥', cat: 'vacuum_engines', mass: 0.9, cost: 4000, mods: ['engine'] },
  { n: 'Tanque', ic: '⛽', cat: 'fuel', mass: 1.2, cost: 1500, mods: ['fuel'] },
  { n: 'Paraquedas', ic: '🪂', cat: 'parachutes', mass: 0.15, cost: 500, mods: ['parachute'] },
  { n: 'Escudo térmico', ic: '🛡️', cat: 'heat_protection', mass: 0.3, cost: 700, mods: ['heat'] },
  { n: 'Estrutura', ic: '🧱', cat: 'structural', mass: 0.4, cost: 300, mods: [] },
  { n: 'Painel solar', ic: '☀️', cat: 'electricity', mass: 0.1, cost: 900, mods: [], ext: ['solar'] },
  { n: 'Bateria', ic: '🔋', cat: 'electricity', mass: 0.2, cost: 800, mods: [], ext: ['battery'] },
  { n: 'Antena', ic: '📡', cat: 'utility', mass: 0.05, cost: 600, mods: [], ext: ['antenna'] },
  { n: 'RTG', ic: '⚛️', cat: 'electricity', mass: 0.4, cost: 2500, mods: [], ext: ['generator'] }
];

const PLANET_PRESETS = {
  'Rochoso (tipo Terra)': { radius: 600, gravity: 9.8, atmoHeight: 60, atmoDensity: 1, base: '#4d7a45', atmoColor: '#6fb3ff', water: true, waterColor: '#2a64b8', clouds: true, rings: false, rotation: 24, orbit: { sma: 150000, ecc: 0.02, angle: 0, parent: 'Sol' } },
  'Árido (tipo Marte)': { radius: 340, gravity: 3.7, atmoHeight: 18, atmoDensity: 0.1, base: '#b5593a', atmoColor: '#e8a37a', water: false, waterColor: '#2a64b8', clouds: false, rings: false, rotation: 24.6, orbit: { sma: 228000, ecc: 0.09, angle: 90, parent: 'Sol' } },
  'Gigante gasoso': { radius: 6000, gravity: 24, atmoHeight: 400, atmoDensity: 3, base: '#c9a36b', atmoColor: '#f2d9a6', water: false, waterColor: '#2a64b8', clouds: true, rings: true, ringIn: 1.4, ringOut: 2.2, ringColor: '#d8c9a8', rotation: 10, orbit: { sma: 780000, ecc: 0.05, angle: 200, parent: 'Sol' } },
  'Lua sem ar': { radius: 170, gravity: 1.6, atmoHeight: 0, atmoDensity: 0, base: '#8d8f96', atmoColor: '#ffffff', water: false, waterColor: '#2a64b8', clouds: false, rings: false, rotation: 655, orbit: { sma: 38000, ecc: 0.05, angle: 0, parent: 'Terra' } }
};

// ───────────── estado e persistência ─────────────
const KEY = 'sfsModStudio.v1';
let db = load();
let ui = { screen: 'home', tab: 'parts', editing: null, sheet: null, info: {}, log: [], px: null };
let cur = null;

function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.projects)) return d; } catch (e) { /* ignora */ }
  return { projects: [], settings: { lastId: null } };
}
let saveT;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { toast('Sem espaço para salvar. Reduza o tamanho dos sprites.'); } }, 250); }
function saveNow() { clearTimeout(saveT); try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { toast('Sem espaço para salvar.'); } }

function newProject(name) {
  return { id: uid(), name: name || 'Meu mod', author: '', version: '1.0.0', desc: '', parts: [], planets: [], colors: [], langs: { 'pt-BR': {} }, customKeys: [], created: Date.now(), updated: Date.now() };
}
function touch() { if (cur) cur.updated = Date.now(); save(); }

// acesso por caminho: "parts.2.modules.engine.thrust"
function getP(path) { return path.split('.').reduce((o, k) => (o == null ? o : o[k]), cur); }
function setP(path, val) { const ks = path.split('.'); const last = ks.pop(); const o = ks.reduce((a, k) => a[k], cur); o[last] = val; touch(); }

// ───────────── ponte nativa ─────────────
const N = window.Android || null;
const handlers = {};
const on = (ev, fn) => { handlers[ev] = fn; };
window.__native = (ev, payload) => { try { const d = JSON.parse(payload); if (handlers[ev]) handlers[ev](d); } catch (e) { console.error(e); } };
function refreshInfo() { try { ui.info = N ? JSON.parse(N.getInfo()) : { sdk: 0, gameInstalled: false, browser: true }; } catch (e) { ui.info = {}; } }
function log(msg, lvl) { ui.log.unshift({ t: new Date().toLocaleTimeString('pt-BR'), msg, lvl }); ui.log = ui.log.slice(0, 40); }

on('folder', d => { refreshInfo(); log('Pasta de destino: ' + d.name, 'ok'); toast('Pasta definida'); render(); });
on('error', d => { toast(d.msg); log(d.msg, 'err'); });
on('exported', d => {
  ui.busy = false;
  if (d.ok) { log(`Exportado para o jogo: ${d.count} arquivos`, 'ok'); toast(`Exportado: ${d.count} arquivos`); }
  else { log('Falha ao exportar: ' + d.msg, 'err'); toast('Falha ao exportar'); }
  render();
});
on('saved', d => { if (d.ok) { log('ZIP salvo: ' + d.msg, 'ok'); toast('ZIP salvo'); } else { log('ZIP: ' + d.msg, 'warn'); } render(); });
on('image', d => { if (ui.imageCb) ui.imageCb(d.dataUrl); });
on('import', d => importFile(d));

// ───────────── validação ─────────────
function validate(p) {
  const out = [];
  const E = (m, w) => out.push({ lvl: 'err', msg: m, w }), W = (m, w) => out.push({ lvl: 'warn', msg: m, w });
  if (!p.name.trim()) E('O mod precisa de um nome.');
  if (!slug(p.name)) E('O nome do mod precisa ter letras ou números.');
  const ids = {};
  p.parts.forEach((x, i) => {
    const w = `Peça "${x.name || '?'}"`;
    if (!x.name.trim()) E('Peça sem nome.', w);
    if (!slug(x.id)) E('ID inválido.', w);
    if (ids[slug(x.id)]) E('ID duplicado: ' + x.id, w); ids[slug(x.id)] = 1;
    if (!(x.mass > 0)) E('Massa deve ser maior que 0.', w);
    if (!x.sprite) W('Sem sprite (a peça ficará invisível).', w);
    if (!(x.w > 0 && x.h > 0)) E('Tamanho (largura/altura) deve ser maior que 0.', w);
    const m = x.modules || {};
    if (m.engine && !(m.engine.thrust > 0)) E('Motor sem empuxo.', w);
    if (m.engine && !(m.engine.isp > 0)) E('Motor sem ISP.', w);
    if (m.fuel && !(m.fuel.capacity > 0)) E('Tanque sem capacidade.', w);
    if (m.parachute && !(m.parachute.drag > 0)) W('Paraquedas sem arrasto.', w);
    if (m.engine && !hasFuelSource(p)) W('Há motor, mas nenhuma peça com tanque no mod (ok se usar tanques do jogo).', w);
    const e = x.ext || {};
    if (Object.keys(e).length) W('Usa extensões de energia/sinal: só funcionam com suporte no jogo (dados guardados no pacote).', w);
  });
  const pids = {};
  p.planets.forEach(x => {
    const w = `Planeta "${x.name || '?'}"`;
    if (!x.name.trim()) E('Planeta sem nome.', w);
    if (pids[slug(x.id)]) E('ID duplicado: ' + x.id, w); pids[slug(x.id)] = 1;
    if (!(x.radius > 0)) E('Raio deve ser maior que 0.', w);
    if (!(x.gravity > 0)) E('Gravidade deve ser maior que 0.', w);
    if (!(x.orbit.sma > 0)) E('Semieixo maior da órbita deve ser maior que 0.', w);
    if (x.orbit.ecc < 0 || x.orbit.ecc >= 1) E('Excentricidade deve estar entre 0 e 1.', w);
    if (x.atmoHeight > 0 && !(x.atmoDensity > 0)) W('Atmosfera com altura mas sem densidade.', w);
  });
  if (p.planets.length) W('Sistemas solares customizados exigem o pacote de planetas do jogo.');
  if (!out.length) out.push({ lvl: 'ok', msg: 'Nenhum problema encontrado.' });
  return out;
}
function hasFuelSource(p) { return p.parts.some(x => x.modules && x.modules.fuel); }

// ───────────── exportação (formato neutro v0) ─────────────
function b64Of(dataUrl) { return String(dataUrl).split(',')[1] || ''; }
function buildPack(p) {
  const files = [];
  const J = (path, obj) => files.push({ path, text: JSON.stringify(obj, null, 2) });
  const root = slug(p.name) || 'mod';
  J('pack.json', { formatName: 'sfs-mod-studio', formatVersion: 0, name: p.name, id: root, author: p.author, version: p.version, description: p.desc, generator: 'SFS Mod Studio 1.0.0',
    counts: { parts: p.parts.length, planets: p.planets.length, colors: p.colors.length, languages: Object.keys(p.langs).length } });
  p.parts.forEach(x => {
    const id = slug(x.id), base = `Parts/${id}/`;
    J(base + 'part.json', { id, nameKey: `part.${id}.name`, descriptionKey: `part.${id}.desc`, category: x.cat, mass: x.mass, cost: x.cost,
      size: { width: x.w, height: x.h }, sprite: x.sprite ? 'sprite.png' : null, spriteGrid: x.grid,
      modules: x.modules || {}, extensions: x.ext || {} });
    if (x.sprite) files.push({ path: base + 'sprite.png', b64: b64Of(x.sprite) });
  });
  p.planets.forEach(x => {
    const id = slug(x.id);
    const o = clone(x); o.id = id; delete o.name; o.nameKey = `planet.${id}.name`;
    J(`Planets/${id}.json`, o);
  });
  if (p.colors.length) J('Colors/colors.json', { colors: p.colors.map(c => ({ name: c.name, hex: c.hex })) });
  const tr = translationTable(p);
  Object.keys(p.langs).forEach(l => { const o = {}; tr.forEach(r => { const v = p.langs[l][r.key]; if (v) o[r.key] = v; }); J(`Translations/${l}.json`, o); });
  files.push({ path: 'README.txt', text: `${p.name} v${p.version}\nPor ${p.author || 'desconhecido'}\n\nGerado pelo SFS Mod Studio.\n${p.desc || ''}\n` });
  return { root, files };
}
function packTree(pack) {
  const lines = [pack.root + '/'];
  pack.files.slice().sort((a, b) => a.path.localeCompare(b.path)).forEach(f => {
    const size = f.b64 ? Math.floor(f.b64.length * 0.75) : new Blob([f.text]).size;
    lines.push('  ' + f.path + '  (' + (size > 1024 ? (size / 1024).toFixed(1) + ' KB' : size + ' B') + ')');
  });
  return lines.join('\n');
}

function translationTable(p) {
  const rows = [];
  p.parts.forEach(x => { const id = slug(x.id); rows.push({ key: `part.${id}.name`, base: x.name }); rows.push({ key: `part.${id}.desc`, base: x.desc || '' }); });
  p.planets.forEach(x => rows.push({ key: `planet.${slug(x.id)}.name`, base: x.name }));
  p.customKeys.forEach(k => rows.push({ key: k, base: '' }));
  return rows;
}

// ───────────── criação de itens ─────────────
function newPart(preset) {
  const pr = preset || { n: 'Nova peça', cat: 'structural', mass: 0.5, cost: 500, mods: [] };
  const id = slug(pr.n) + '_' + uid().slice(0, 3);
  const x = { id, name: pr.n === 'Nova peça' ? 'Nova peça' : pr.n, desc: '', cat: pr.cat, mass: pr.mass, cost: pr.cost, w: 1, h: 1, grid: 32, sprite: '', modules: {}, ext: {} };
  (pr.mods || []).forEach(m => { x.modules[m] = clone(MODULES[m].def); });
  (pr.ext || []).forEach(m => { x.ext[m] = clone(EXT[m].def); });
  return x;
}
function newPlanet(presetName) {
  const pr = clone(PLANET_PRESETS[presetName] || PLANET_PRESETS['Rochoso (tipo Terra)']);
  return Object.assign({ id: 'planeta_' + uid().slice(0, 3), name: 'Novo planeta', ringIn: 1.4, ringOut: 2, ringColor: '#d8c9a8', seed: Math.floor(Math.random() * 9999), roughness: 0.5 }, pr);
}

// ───────────── renderização ─────────────
function render() {
  const app = $('#app');
  const scrollTop = $('.main') ? $('.main').scrollTop : 0;
  if (ui.screen === 'home') app.innerHTML = viewHome();
  else if (ui.editing && ui.editing.kind === 'part') app.innerHTML = viewPart();
  else if (ui.editing && ui.editing.kind === 'planet') app.innerHTML = viewPlanet();
  else app.innerHTML = viewProject();
  if (ui.sheet) app.insertAdjacentHTML('beforeend', ui.sheet);
  const m = $('.main'); if (m && ui.keepScroll !== false) m.scrollTop = scrollTop;
  afterRender();
}

function topBar(title, sub, back) {
  return `<div class="top">${back ? `<button class="ghost" data-act="back" aria-label="Voltar">←</button>` : ''}<h1>${esc(title)}${sub ? `<br><span class="sub">${esc(sub)}</span>` : ''}</h1></div>`;
}

function viewHome() {
  const items = db.projects.slice().sort((a, b) => b.updated - a.updated).map(p => `
    <div class="list-item" data-act="open" data-id="${p.id}">
      <div class="thumb" style="background-image:url('${p.parts.find(x => x.sprite)?.sprite || ''}')"></div>
      <div class="meta"><b>${esc(p.name)}</b><small>${p.parts.length} peças · ${p.planets.length} planetas · v${esc(p.version)}</small></div>
      <span>›</span></div>`).join('');
  return `${topBar('SFS Mod Studio', 'Criador de mods para Spaceflight Simulator')}
  <div class="main">
    <div class="banner info">Aplicativo não oficial, feito por fãs. Funciona 100% offline e não coleta dados.</div>
    ${items || `<div class="empty"><div class="big">🚀</div><p>Nenhum projeto ainda.<br>Crie seu primeiro mod.</p></div>`}
    <div class="row" style="margin-top:12px"><button class="btn grow" data-act="new-project">＋ Novo projeto</button><button class="btn sec grow" data-act="import-project">⬇ Importar</button></div>
    <div class="card" style="margin-top:16px"><h2>Sobre</h2>
      <div class="stat"><span>Jogo detectado</span><b>${ui.info.gameInstalled ? 'Sim' + (ui.info.gameVersion ? ' (v' + esc(ui.info.gameVersion) + ')' : '') : 'Não'}</b></div>
      <div class="stat"><span>Pasta de destino</span><b>${esc(ui.info.folder || 'não definida')}</b></div>
      <div class="stat"><span>Android (API)</span><b>${esc(ui.info.sdk || '—')}</b></div>
    </div>
  </div>`;
}

function viewProject() {
  const t = ui.tab;
  const tabs = [['parts', '🛠', 'Peças'], ['planets', '🪐', 'Planetas'], ['colors', '🎨', 'Cores'], ['text', '🌐', 'Textos'], ['export', '📦', 'Exportar']];
  let body = '';
  if (t === 'parts') body = tabParts();
  else if (t === 'planets') body = tabPlanets();
  else if (t === 'colors') body = tabColors();
  else if (t === 'text') body = tabText();
  else body = tabExport();
  const fab = (t === 'parts' || t === 'planets') ? `<button class="fab" data-act="${t === 'parts' ? 'add-part' : 'add-planet'}" aria-label="Adicionar">＋</button>` : '';
  return `${topBar(cur.name, 'v' + cur.version + (cur.author ? ' · ' + cur.author : ''), true)}
    <div class="main">${body}</div>${fab}
    <div class="nav">${tabs.map(([k, ic, n]) => `<button class="${t === k ? 'on' : ''}" data-act="tab" data-tab="${k}"><span class="ic">${ic}</span>${n}</button>`).join('')}</div>`;
}

function inp(path, label, type = 'text', extra = '') {
  const v = getP(path);
  if (type === 'check') return `<label class="f row"><input type="checkbox" data-p="${path}" data-t="bool" ${v ? 'checked' : ''} ${extra}><span style="margin:0">${label}</span></label>`;
  if (type === 'area') return `<label class="f"><span>${label}</span><textarea data-p="${path}" data-t="str">${esc(v)}</textarea></label>`;
  if (type === 'color') return `<label class="f"><span>${label}</span><input type="color" data-p="${path}" data-t="str" value="${esc(v || '#ffffff')}"></label>`;
  return `<label class="f"><span>${label}</span><input type="${type === 'num' ? 'number' : 'text'}" ${type === 'num' ? 'inputmode="decimal" step="any"' : ''} data-p="${path}" data-t="${type === 'num' ? 'num' : 'str'}" value="${esc(v)}" ${extra}></label>`;
}
function sel(path, label, opts, extra = '') {
  const v = getP(path);
  return `<label class="f"><span>${label}</span><select data-p="${path}" data-t="str" ${extra}>${opts.map(([k, n]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
}

// — Peças
function tabParts() {
  if (!cur.parts.length) return `<div class="empty"><div class="big">🛠</div><p>Nenhuma peça. Toque em ＋ e escolha um modelo pronto (motor, tanque, painel solar, antena…).</p></div>`;
  return cur.parts.map((x, i) => `<div class="list-item" data-act="edit-part" data-i="${i}">
    <div class="thumb" style="background-image:url('${x.sprite || ''}')"></div>
    <div class="meta"><b>${esc(x.name)}</b><small>${esc(catName(x.cat))} · ${fmt(x.mass)} t${Object.keys(x.modules).length + Object.keys(x.ext).length ? ' · ' + [...Object.keys(x.modules), ...Object.keys(x.ext)].map(k => (MODULES[k] || EXT[k]).ic).join('') : ''}</small></div>
    <span>›</span></div>`).join('');
}
function partStats(x) {
  const m = x.modules, rows = [];
  rows.push(['Massa', fmt(x.mass) + ' t']);
  if (m.engine) {
    rows.push(['Empuxo', fmt(m.engine.thrust) + ' kN']);
    rows.push(['Empuxo/peso (g=9,8)', fmt(m.engine.thrust / (x.mass * 9.8), 1)]);
    const mdot = m.engine.thrust / (m.engine.isp * 9.80665);
    rows.push(['Vazão de combustível', fmt(mdot, 3) + ' t/s']);
  }
  if (m.fuel) rows.push(['Capacidade', fmt(m.fuel.capacity)]);
  if (m.engine && m.fuel) { const dv = m.engine.isp * 9.80665 * Math.log((x.mass + m.fuel.capacity / 1000) / x.mass); rows.push(['Δv (isolada, estim.)', fmt(dv, 0) + ' m/s']); }
  if (x.ext.solar) rows.push(['Solar a 1 UA', fmt(x.ext.solar.watts) + ' W']);
  if (x.ext.battery && x.ext.consumer) rows.push(['Autonomia', fmt(x.ext.battery.wh / x.ext.consumer.watts, 1) + ' h']);
  return rows.map(([a, b]) => `<div class="stat"><span>${a}</span><b>${b}</b></div>`).join('');
}
function viewPart() {
  const i = ui.editing.i, x = cur.parts[i], P = `parts.${i}`;
  const modHtml = (kind, dict, store) => Object.keys(dict).map(k => {
    const d = dict[k], on = !!x[store][k], fields = d.def;
    const body = on ? `<div class="bd"><div class="grid2">${Object.keys(fields).map(f => fieldFor(`${P}.${store}.${k}.${f}`, f, fields[f])).join('')}</div></div>` : '';
    return `<div class="mod"><div class="hd"><span>${d.ic}</span><b>${d.t}</b><input type="checkbox" data-act="toggle-mod" data-store="${store}" data-k="${k}" ${on ? 'checked' : ''} aria-label="${d.t}"></div>${body}</div>`;
  }).join('');
  return `${topBar(x.name || 'Peça', catName(x.cat), true)}
  <div class="main">
    <div class="card"><h2>Básico</h2>
      ${inp(`${P}.name`, 'Nome')}
      ${inp(`${P}.id`, 'ID (usado nos arquivos)')}
      ${sel(`${P}.cat`, 'Categoria', CATS)}
      ${inp(`${P}.desc`, 'Descrição', 'area')}
      <div class="grid2">${inp(`${P}.mass`, 'Massa (t)', 'num')}${inp(`${P}.cost`, 'Preço', 'num')}</div>
      <div class="grid2">${inp(`${P}.w`, 'Largura (m)', 'num')}${inp(`${P}.h`, 'Altura (m)', 'num')}</div>
    </div>
    <div class="card"><h2>Sprite</h2>${spriteEditorHtml(x)}</div>
    <div class="card"><h2>Módulos do jogo</h2>${modHtml('m', MODULES, 'modules')}</div>
    <div class="card"><h2>Extensões (energia e sinal)</h2>
      <p class="hint">Gravadas no pacote como dados. Só têm efeito se o jogo ou outro mod implementar esses sistemas.</p>${modHtml('e', EXT, 'ext')}</div>
    <div class="card"><h2>Ficha da peça</h2>${partStats(x)}</div>
    <div class="row"><button class="btn sec grow" data-act="dup-part">⧉ Duplicar</button><button class="btn dng grow" data-act="del-part">🗑 Excluir</button></div>
  </div>`;
}
const FIELD_LABELS = { thrust: 'Empuxo (kN)', isp: 'ISP (s)', fuelFlow: 'Vazão extra', gimbal: 'Gimbal (°)', flameColor: 'Cor da chama', ignition: 'Ignição manual', capacity: 'Capacidade', resource: 'Recurso',
  drag: 'Arrasto', deployHeight: 'Abre a (m)', semiHeight: 'Semiaberto a (m)', tolerance: 'Tolerância (K)', shield: 'É escudo', range: 'Alcance', force: 'Força', radius: 'Raio (m)', motor: 'Torque',
  watts: 'Potência (W)', tracking: 'Rastreia o Sol', deployable: 'Recolhível', wh: 'Capacidade (Wh)', maxChargeW: 'Carga máx. (W)', maxDischargeW: 'Descarga máx. (W)', kind: 'Tipo', halfLifeYears: 'Meia-vida (anos)', priority: 'Prioridade (0 = vital)', relay: 'É relé' };
function fieldFor(path, name, def) {
  const label = FIELD_LABELS[name] || name;
  if (typeof def === 'boolean') return `<div>${inp(path, label, 'check')}</div>`;
  if (name === 'flameColor') return inp(path, label, 'color');
  if (name === 'kind') return sel(path, label, [['rtg', 'RTG'], ['fuelcell', 'Célula de combustível']]);
  if (typeof def === 'number') return inp(path, label, 'num');
  return inp(path, label);
}

// editor de pixels
function spriteEditorHtml(x) {
  return `<div class="row" style="margin-bottom:10px"><label class="f grow" style="margin:0"><span>Resolução</span><select data-act="grid-size">${[16, 32, 64, 128].map(n => `<option ${x.grid === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <button class="btn sec sm" data-act="img-import">🖼 Importar imagem</button></div>
  <div class="pxwrap"><canvas id="px"></canvas></div>
  <div class="tools" style="margin-top:10px">
    ${[['pen', '✏️ Lápis'], ['eraser', '🧽 Borracha'], ['fill', '🪣 Balde'], ['pick', '💧 Conta-gotas']].map(([k, n]) => `<button class="btn sec sm ${ui.tool === k ? 'on' : ''}" data-act="tool" data-k="${k}">${n}</button>`).join('')}
    <button class="btn sec sm ${ui.mirror ? 'on' : ''}" data-act="mirror">↔ Espelho</button>
    <button class="btn sec sm" data-act="px-undo">↶ Desfazer</button>
    <button class="btn dng sm" data-act="px-clear">Limpar</button>
  </div>
  <div class="swatches">${SWATCH.map(c => `<button class="sw ${ui.color === c ? 'on' : ''}" style="background:${c}" data-act="swatch" data-c="${c}" aria-label="${c}"></button>`).join('')}</div>
  <input type="color" id="pxcolor" value="${ui.color || '#ffffff'}">`;
}
const SWATCH = ['#ffffff', '#c9d1e6', '#8d97b5', '#4a5578', '#1a1f33', '#ff5d6c', '#ff8c42', '#ffb020', '#ffe066', '#3ddc97', '#1fa971', '#5aa9ff', '#2b6cd8', '#a77bff', '#ff7ad9', '#7a4a2b'];
ui.tool = 'pen'; ui.color = '#ffffff'; ui.mirror = false;

let pxCtx = null, pxUndo = [];
function setupPixelEditor() {
  const cv = $('#px'); if (!cv) { pxCtx = null; return; }
  const x = cur.parts[ui.editing.i], n = x.grid || 32;
  cv.width = n; cv.height = n; pxCtx = cv.getContext('2d', { willReadFrequently: true }); pxCtx.imageSmoothingEnabled = false;
  pxUndo = [];
  if (x.sprite) { const img = new Image(); img.onload = () => { pxCtx.clearRect(0, 0, n, n); pxCtx.drawImage(img, 0, 0, n, n); }; img.src = x.sprite; }
  let down = false, last = null;
  const pos = e => { const r = cv.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * n), Math.floor((e.clientY - r.top) / r.height * n)]; };
  const plot = (px, py, erase) => {
    const put = (a, b) => { if (a < 0 || b < 0 || a >= n || b >= n) return; if (erase) pxCtx.clearRect(a, b, 1, 1); else { pxCtx.fillStyle = ui.color; pxCtx.fillRect(a, b, 1, 1); } };
    put(px, py); if (ui.mirror) put(n - 1 - px, py);
  };
  const line = (a, b, erase) => { let [x0, y0] = a; const [x1, y1] = b; const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx - dy; for (;;) { plot(x0, y0, erase); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 > -dy) { err -= dy; x0 += sx; } if (e2 < dx) { err += dx; y0 += sy; } } };
  const snap = () => { pxUndo.push(pxCtx.getImageData(0, 0, n, n)); if (pxUndo.length > 25) pxUndo.shift(); };
  const commit = () => { x.sprite = cv.toDataURL('image/png'); touch(); };
  cv.onpointerdown = e => {
    e.preventDefault(); cv.setPointerCapture(e.pointerId); const p = pos(e);
    if (ui.tool === 'pick') { const d = pxCtx.getImageData(p[0], p[1], 1, 1).data; if (d[3]) { ui.color = '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join(''); $('#pxcolor').value = ui.color; } ui.tool = 'pen'; render(); return; }
    snap();
    if (ui.tool === 'fill') { floodFill(pxCtx, n, p[0], p[1], ui.color); commit(); return; }
    down = true; last = p; plot(p[0], p[1], ui.tool === 'eraser');
  };
  cv.onpointermove = e => { if (!down) return; const p = pos(e); line(last, p, ui.tool === 'eraser'); last = p; };
  cv.onpointerup = cv.onpointercancel = () => { if (down) { down = false; commit(); } };
  ui.pxApi = { snap, commit, undo() { const s = pxUndo.pop(); if (s) { pxCtx.putImageData(s, 0, 0); commit(); } }, clear() { snap(); pxCtx.clearRect(0, 0, n, n); commit(); }, n };
}
function floodFill(ctx, n, sx, sy, hex) {
  if (sx < 0 || sy < 0 || sx >= n || sy >= n) return;
  const img = ctx.getImageData(0, 0, n, n), d = img.data;
  const idx = (x, y) => (y * n + x) * 4, t = idx(sx, sy), tr = d[t], tg = d[t + 1], tb = d[t + 2], ta = d[t + 3];
  const c = parseInt(hex.slice(1), 16), r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255;
  if (tr === r && tg === g && tb === b && ta === 255) return;
  const same = i => d[i] === tr && d[i + 1] === tg && d[i + 2] === tb && d[i + 3] === ta;
  const st = [[sx, sy]];
  while (st.length) { const [x, y] = st.pop(); if (x < 0 || y < 0 || x >= n || y >= n) continue; const i = idx(x, y); if (!same(i)) continue; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  ctx.putImageData(img, 0, 0);
}

// — Planetas
function tabPlanets() {
  if (!cur.planets.length) return `<div class="empty"><div class="big">🪐</div><p>Nenhum planeta. Toque em ＋ e escolha um modelo.</p></div>`;
  return cur.planets.map((x, i) => `<div class="list-item" data-act="edit-planet" data-i="${i}">
    <div class="thumb" style="background:radial-gradient(circle at 35% 35%,${x.base},#000 130%)"></div>
    <div class="meta"><b>${esc(x.name)}</b><small>raio ${fmt(x.radius, 0)} km · g ${fmt(x.gravity, 1)} · órbita de ${esc(x.orbit.parent)}</small></div><span>›</span></div>`).join('');
}
function viewPlanet() {
  const i = ui.editing.i, x = cur.planets[i], P = `planets.${i}`;
  const esc_v = Math.sqrt(2 * x.gravity * x.radius * 1000) / 1000;
  const period = 2 * Math.PI * Math.sqrt(Math.pow((x.orbit.sma * 1000), 3) / 1.327e20) / 86400;
  return `${topBar(x.name, 'Planeta', true)}
  <div class="main">
    <div class="card"><canvas class="prev" id="pprev" width="640" height="360"></canvas></div>
    <div class="card"><h2>Básico</h2>${inp(`${P}.name`, 'Nome')}${inp(`${P}.id`, 'ID')}
      <div class="grid2">${inp(`${P}.radius`, 'Raio (km)', 'num')}${inp(`${P}.gravity`, 'Gravidade (m/s²)', 'num')}</div>
      ${inp(`${P}.rotation`, 'Rotação (horas)', 'num')}${inp(`${P}.base`, 'Cor da superfície', 'color')}
      <div class="grid2">${inp(`${P}.seed`, 'Semente do terreno', 'num')}${inp(`${P}.roughness`, 'Rugosidade (0–1)', 'num')}</div></div>
    <div class="card"><h2>Atmosfera</h2>
      <div class="grid2">${inp(`${P}.atmoHeight`, 'Altura (km)', 'num')}${inp(`${P}.atmoDensity`, 'Densidade (rel. Terra)', 'num')}</div>
      ${inp(`${P}.atmoColor`, 'Cor do céu', 'color')}${inp(`${P}.clouds`, 'Nuvens', 'check')}</div>
    <div class="card"><h2>Água e anéis</h2>
      ${inp(`${P}.water`, 'Oceanos', 'check')}${x.water ? inp(`${P}.waterColor`, 'Cor da água', 'color') : ''}
      ${inp(`${P}.rings`, 'Anéis', 'check')}${x.rings ? `<div class="grid2">${inp(`${P}.ringIn`, 'Raio interno (×)', 'num')}${inp(`${P}.ringOut`, 'Raio externo (×)', 'num')}</div>${inp(`${P}.ringColor`, 'Cor dos anéis', 'color')}` : ''}</div>
    <div class="card"><h2>Órbita</h2>
      ${inp(`${P}.orbit.parent`, 'Orbita em torno de')}
      <div class="grid2">${inp(`${P}.orbit.sma`, 'Semieixo maior (Mm)', 'num')}${inp(`${P}.orbit.ecc`, 'Excentricidade', 'num')}</div>
      ${inp(`${P}.orbit.angle`, 'Posição inicial (°)', 'num')}</div>
    <div class="card"><h2>Ficha</h2>
      <div class="stat"><span>Velocidade de escape</span><b>${fmt(esc_v)} km/s</b></div>
      <div class="stat"><span>Período orbital (se o Sol for a Terra-Sol)</span><b>${fmt(period, 0)} dias</b></div></div>
    <div class="row"><button class="btn sec grow" data-act="dup-planet">⧉ Duplicar</button><button class="btn dng grow" data-act="del-planet">🗑 Excluir</button></div>
  </div>`;
}
function drawPlanet() {
  const cv = $('#pprev'); if (!cv || !ui.editing || ui.editing.kind !== 'planet') return;
  const x = cur.planets[ui.editing.i], c = cv.getContext('2d'), W = cv.width, H = cv.height;
  c.fillStyle = '#050814'; c.fillRect(0, 0, W, H);
  let s = 7; for (let k = 0; k < 90; k++) { s = (s * 16807) % 2147483647; const a = s / 2147483647; s = (s * 16807) % 2147483647; const b = s / 2147483647; c.fillStyle = `rgba(255,255,255,${0.2 + a * 0.6})`; c.fillRect(a * W, b * H, 1.5, 1.5); }
  const cx = W / 2, cy = H / 2, R = Math.min(H * 0.32, 110);
  const ring = (front) => { if (!x.rings) return; c.save(); c.translate(cx, cy); c.rotate(-0.35); c.strokeStyle = x.ringColor; c.globalAlpha = .75; const w = R * (x.ringOut - x.ringIn); c.lineWidth = w * 0.5; c.beginPath(); c.ellipse(0, 0, R * (x.ringIn + x.ringOut) / 2, R * (x.ringIn + x.ringOut) / 2 * 0.28, 0, front ? 0 : Math.PI, front ? Math.PI : 2 * Math.PI); c.stroke(); c.restore(); };
  ring(false);
  const atm = Math.min(x.atmoHeight / Math.max(x.radius, 1), 0.4) * R * 2.2 * Math.min(1, x.atmoDensity + 0.3);
  if (x.atmoHeight > 0) { const g = c.createRadialGradient(cx, cy, R, cx, cy, R + atm + 4); g.addColorStop(0, hexA(x.atmoColor, .55)); g.addColorStop(1, hexA(x.atmoColor, 0)); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R + atm + 4, 0, 7); c.fill(); }
  c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.clip();
  c.fillStyle = x.water ? x.waterColor : x.base; c.fillRect(cx - R, cy - R, R * 2, R * 2);
  if (x.water) { let t = x.seed || 1; for (let k = 0; k < 14; k++) { t = (t * 9301 + 49297) % 233280; const a = t / 233280; t = (t * 9301 + 49297) % 233280; const b = t / 233280; t = (t * 9301 + 49297) % 233280; const r = (0.12 + (t / 233280) * 0.3 * (0.4 + x.roughness)) * R; c.fillStyle = x.base; c.beginPath(); c.ellipse(cx - R + a * R * 2, cy - R + b * R * 2, r, r * 0.7, a * 3, 0, 7); c.fill(); } }
  if (x.clouds) { let t = (x.seed || 1) + 77; c.fillStyle = 'rgba(255,255,255,.35)'; for (let k = 0; k < 10; k++) { t = (t * 9301 + 49297) % 233280; const a = t / 233280; t = (t * 9301 + 49297) % 233280; const b = t / 233280; c.beginPath(); c.ellipse(cx - R + a * R * 2, cy - R + b * R * 2, R * 0.28, R * 0.06, 0, 0, 7); c.fill(); } }
  const sh = c.createRadialGradient(cx - R * .45, cy - R * .45, R * .2, cx, cy, R * 1.1); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.75)'); c.fillStyle = sh; c.fillRect(cx - R, cy - R, R * 2, R * 2);
  c.restore(); ring(true);
}
function hexA(hex, a) { const c = parseInt(String(hex).slice(1), 16) || 0; return `rgba(${c >> 16 & 255},${c >> 8 & 255},${c & 255},${a})`; }

// — Cores
function tabColors() {
  return `<div class="card"><h2>Paleta de cores</h2><p class="hint">Cores usadas para pintar peças (exportadas em Colors/colors.json).</p>
    ${cur.colors.map((c, i) => `<div class="row" style="margin-bottom:8px"><input type="color" style="width:56px" data-p="colors.${i}.hex" data-t="str" value="${esc(c.hex)}"><input data-p="colors.${i}.name" data-t="str" value="${esc(c.name)}"><button class="btn dng sm" data-act="del-color" data-i="${i}">✕</button></div>`).join('') || '<div class="empty">Nenhuma cor.</div>'}
    <div class="row"><button class="btn grow" data-act="add-color">＋ Cor</button><button class="btn sec grow" data-act="gen-palette">Gerar tons…</button></div></div>`;
}

// — Textos
function tabText() {
  const langs = Object.keys(cur.langs), L = ui.lang && cur.langs[ui.lang] ? ui.lang : langs[0], rows = translationTable(cur);
  const missing = rows.filter(r => !cur.langs[L][r.key]).length;
  return `<div class="card"><h2>Idiomas</h2>
    <div class="row"><select data-act="lang-sel">${langs.map(l => `<option ${l === L ? 'selected' : ''}>${l}</option>`).join('')}</select><button class="btn sec sm" data-act="add-lang">＋ Idioma</button></div>
    <p class="hint">${rows.length} textos · <span class="${missing ? 'warn-t' : 'ok-t'}">${missing} sem tradução</span></p>
    <div class="row"><button class="btn sec sm grow" data-act="fill-base">Copiar nomes originais</button><button class="btn sec sm grow" data-act="add-key">＋ Chave extra</button></div></div>
  <div class="card"><table class="tr">${rows.map(r => `<tr><td class="k">${esc(r.key)}${r.base ? `<br><i>${esc(r.base)}</i>` : ''}</td><td><input data-lang="${esc(L)}" data-key="${esc(r.key)}" value="${esc(cur.langs[L][r.key] || '')}" placeholder="${esc(r.base)}"></td></tr>`).join('') || '<tr><td>Crie peças ou planetas para gerar textos.</td></tr>'}</table></div>`;
}

// — Exportar
function tabExport() {
  const issues = validate(cur), errs = issues.filter(i => i.lvl === 'err').length, pack = buildPack(cur);
  const info = ui.info;
  return `<div class="banner">⚠ <b>Formato experimental.</b> A estrutura de pastas e arquivos ainda não foi confirmada com arquivos reais do jogo. Use <b>Analisar pacote existente</b> com um mod que já funcione para conferir e ajustar o exportador.</div>
  <div class="card"><h2>Projeto</h2>${inp('name', 'Nome do mod')}${inp('author', 'Autor')}${inp('version', 'Versão')}${inp('desc', 'Descrição', 'area')}</div>
  <div class="card"><h2>Verificação</h2>${issues.map(i => `<div style="margin-bottom:6px"><span class="pill ${i.lvl === 'err' ? 'err' : i.lvl === 'warn' ? 'warn' : 'ok'}">${i.lvl === 'err' ? 'erro' : i.lvl === 'warn' ? 'aviso' : 'ok'}</span>${i.w ? `<b>${esc(i.w)}:</b> ` : ''}${esc(i.msg)}</div>`).join('')}</div>
  <div class="card"><h2>Exportar para o jogo</h2>
    <div class="stat"><span>Jogo instalado</span><b>${info.gameInstalled ? 'Sim' : 'Não detectado'}</b></div>
    <div class="stat"><span>Pasta de destino</span><b>${esc(info.folder || 'não definida')}</b></div>
    <p class="hint" style="margin-top:10px">Escolha uma vez a pasta do jogo onde os mods ficam. Depois, “Exportar” grava tudo direto lá, sem copiar nada à mão. No Android 11+ o sistema pode bloquear a pasta <i>Android/data</i>; nesse caso use “Salvar ZIP” e extraia na pasta do jogo.</p>
    <div class="row" style="margin-bottom:8px"><button class="btn sec grow" data-act="pick-folder">📁 Escolher pasta</button>${info.folder ? `<button class="btn sec" data-act="forget-folder" aria-label="Esquecer pasta">✕</button>` : ''}</div>
    <button class="btn" style="width:100%;margin-bottom:8px" data-act="export" ${errs || ui.busy ? 'disabled' : ''}>${ui.busy ? 'Exportando…' : '🚀 Exportar para o jogo'}</button>
    <div class="row"><button class="btn sec grow" data-act="save-zip" ${errs ? 'disabled' : ''}>💾 Salvar ZIP</button><button class="btn sec grow" data-act="open-game">▶ Abrir jogo</button></div></div>
  <div class="card"><h2>Conteúdo do pacote</h2><div class="tree">${esc(packTree(pack))}</div></div>
  <div class="card"><h2>Ferramentas</h2><div class="row"><button class="btn sec grow" data-act="inspect">🔍 Analisar pacote existente</button><button class="btn sec grow" data-act="export-project">⬆ Backup do projeto</button></div></div>
  <div class="card"><h2>Registro</h2><pre class="log">${ui.log.length ? ui.log.map(l => `[${l.t}] ${esc(l.msg)}`).join('\n') : 'Sem atividade.'}</pre></div>`;
}

// ───────────── folhas (modais) ─────────────
function sheet(html) { ui.sheet = `<div class="sheet-bg" data-act="close-sheet"><div class="sheet">${html}</div></div>`; render(); }
function closeSheet() { ui.sheet = null; render(); }

function promptSheet(title, label, value, cb) {
  ui.promptCb = cb;
  sheet(`<h3>${esc(title)}</h3><label class="f"><span>${esc(label)}</span><input id="promptIn" value="${esc(value)}"></label><div class="row"><button class="btn sec grow" data-act="close-sheet">Cancelar</button><button class="btn grow" data-act="prompt-ok">OK</button></div>`);
  setTimeout(() => { const i = $('#promptIn'); if (i) { i.focus(); i.select(); } }, 60);
}

// ───────────── importação / exportação de arquivos ─────────────
function b64ToText(b64) { const bin = atob(b64); const bytes = Uint8Array.from(bin, c => c.charCodeAt(0)); return new TextDecoder().decode(bytes); }
function importFile(d) {
  if (ui.importMode === 'inspect') {
    ui.importMode = null;
    if (!N) { toast('Disponível apenas no aplicativo'); return; }
    const r = JSON.parse(N.inspectZip(d.b64));
    if (r.error) { toast('Não foi possível ler o ZIP'); log('Análise falhou: ' + r.error, 'err'); render(); return; }
    const lines = ['RELATÓRIO DE ESTRUTURA — ' + d.name, ''];
    r.entries.forEach(e => lines.push(`${e.name}  (${e.size} B)` + (e.keys ? '\n    chaves: ' + (Array.isArray(e.keys) ? e.keys.join(', ') : e.keys) : '') + (e.array !== undefined ? `\n    lista com ${e.array} itens` : '')));
    ui.report = lines.join('\n'); log('Pacote analisado: ' + d.name, 'ok');
    sheet(`<h3>Estrutura do pacote</h3><pre class="log">${esc(ui.report)}</pre><div class="row" style="margin-top:10px"><button class="btn sec grow" data-act="close-sheet">Fechar</button><button class="btn grow" data-act="copy-report">Copiar relatório</button></div>`);
    return;
  }
  try {
    const p = JSON.parse(b64ToText(d.b64));
    if (!p || p.kind !== 'sfs-mod-studio-project') throw new Error('arquivo inválido');
    const proj = p.project; proj.id = uid(); proj.name += ' (importado)'; db.projects.push(proj); saveNow(); toast('Projeto importado'); render();
  } catch (e) { toast('Arquivo de projeto inválido'); }
}

// ───────────── eventos ─────────────
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t) return;
  const a = t.dataset.act, i = +t.dataset.i;
  if (a === 'close-sheet' && t.classList.contains('sheet-bg') && e.target !== t) return; // clique dentro da folha não fecha
  if (a === 'toggle-mod' || a === 'grid-size' || a === 'lang-sel') return; // tratados em 'change'
  act(a, t, i);
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.act === 'toggle-mod') { const x = cur.parts[ui.editing.i], k = t.dataset.k, st = t.dataset.store; if (t.checked) x[st][k] = clone((st === 'modules' ? MODULES : EXT)[k].def); else delete x[st][k]; touch(); ui.keepScroll = true; render(); return; }
  if (t.dataset.act === 'grid-size') { const x = cur.parts[ui.editing.i]; const n = +t.value; if (x.sprite && !confirm('Mudar a resolução redimensiona o sprite. Continuar?')) { t.value = x.grid; return; } resizeSprite(x, n); return; }
  if (t.dataset.act === 'lang-sel') { ui.lang = t.value; render(); return; }
  if (t.dataset.p) applyInput(t, true);
  if (t.dataset.key) { cur.langs[t.dataset.lang][t.dataset.key] = t.value; touch(); }
  if (t.id === 'pxcolor') { ui.color = t.value; }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.p && t.type !== 'checkbox' && t.tagName !== 'SELECT') applyInput(t, false);
  if (t.dataset.key) { cur.langs[t.dataset.lang][t.dataset.key] = t.value; touch(); }
  if (t.id === 'pxcolor') { ui.color = t.value; }
});
const RERENDER = /\.(cat)$|^planets\.\d+\.(water|rings)$/;
function applyInput(t, commit) {
  const type = t.dataset.t; let v;
  if (type === 'bool') v = t.checked; else if (type === 'num') v = t.value === '' ? 0 : num(t.value, 0); else v = t.value;
  setP(t.dataset.p, v);
  if (type === 'num' || type === 'str') { drawPlanet(); }
  if (commit && (type === 'bool' || RERENDER.test(t.dataset.p) || t.dataset.p === 'name')) { ui.keepScroll = true; render(); }
}
function resizeSprite(x, n) {
  const finish = (data) => { x.grid = n; x.sprite = data || ''; touch(); render(); };
  if (!x.sprite) return finish('');
  const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, n, n); finish(c.toDataURL('image/png')); }; img.src = x.sprite;
}

function act(a, t, i) {
  switch (a) {
    case 'new-project': return promptSheet('Novo projeto', 'Nome do mod', 'Meu mod', v => { const p = newProject(v.trim() || 'Meu mod'); db.projects.push(p); saveNow(); openProject(p.id); });
    case 'open': return openProject(t.dataset.id);
    case 'import-project': if (!N) return toast('Disponível apenas no aplicativo'); ui.importMode = 'project'; return N.pickImport();
    case 'back': return back();
    case 'tab': ui.tab = t.dataset.tab; ui.keepScroll = false; return render();
    case 'add-part': return sheet(`<h3>Nova peça</h3><p class="hint">Escolha um modelo para começar com valores sensatos.</p><div class="grid2">${PRESETS.map((p, k) => `<button class="btn sec" data-act="make-part" data-i="${k}">${p.ic} ${p.n}</button>`).join('')}<button class="btn sec" data-act="make-part" data-i="-1">✨ Em branco</button></div>`);
    case 'make-part': { ui.sheet = null; const x = newPart(i >= 0 ? PRESETS[i] : null); cur.parts.push(x); touch(); return editItem('part', cur.parts.length - 1); }
    case 'edit-part': return editItem('part', i);
    case 'dup-part': { const x = clone(cur.parts[ui.editing.i]); x.id += '_copia'; x.name += ' (cópia)'; cur.parts.push(x); touch(); toast('Duplicada'); return editItem('part', cur.parts.length - 1); }
    case 'del-part': if (confirm('Excluir esta peça?')) { cur.parts.splice(ui.editing.i, 1); touch(); ui.editing = null; render(); } return;
    case 'add-planet': return sheet(`<h3>Novo planeta</h3><div class="grid2">${Object.keys(PLANET_PRESETS).map(n => `<button class="btn sec" data-act="make-planet" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>`);
    case 'make-planet': { ui.sheet = null; cur.planets.push(newPlanet(t.dataset.n)); touch(); return editItem('planet', cur.planets.length - 1); }
    case 'edit-planet': return editItem('planet', i);
    case 'dup-planet': { const x = clone(cur.planets[ui.editing.i]); x.id += '_copia'; x.name += ' (cópia)'; cur.planets.push(x); touch(); toast('Duplicado'); return editItem('planet', cur.planets.length - 1); }
    case 'del-planet': if (confirm('Excluir este planeta?')) { cur.planets.splice(ui.editing.i, 1); touch(); ui.editing = null; render(); } return;
    case 'add-color': cur.colors.push({ name: 'Cor ' + (cur.colors.length + 1), hex: '#3ddc97' }); touch(); return render();
    case 'del-color': cur.colors.splice(i, 1); touch(); return render();
    case 'gen-palette': return promptSheet('Gerar tons', 'Cor base (hex)', '#3ddc97', v => { const h = /^#[0-9a-f]{6}$/i.test(v) ? v : '#3ddc97', c = parseInt(h.slice(1), 16); [-.6, -.3, 0, .3, .6].forEach(k => { const f = ch => Math.max(0, Math.min(255, Math.round(k < 0 ? ch * (1 + k) : ch + (255 - ch) * k))); const hx = '#' + [c >> 16 & 255, c >> 8 & 255, c & 255].map(f).map(n => n.toString(16).padStart(2, '0')).join(''); cur.colors.push({ name: 'Tom ' + hx, hex: hx }); }); touch(); ui.sheet = null; render(); });
    case 'add-lang': return promptSheet('Novo idioma', 'Código (ex.: en, es, fr)', 'en', v => { v = v.trim(); if (v && !cur.langs[v]) { cur.langs[v] = {}; ui.lang = v; touch(); } ui.sheet = null; render(); });
    case 'fill-base': { const L = ui.lang || Object.keys(cur.langs)[0]; translationTable(cur).forEach(r => { if (!cur.langs[L][r.key] && r.base) cur.langs[L][r.key] = r.base; }); touch(); return render(); }
    case 'add-key': return promptSheet('Chave de texto extra', 'Chave (ex.: ui.titulo)', 'ui.', v => { v = v.trim(); if (v && !cur.customKeys.includes(v)) cur.customKeys.push(v); touch(); ui.sheet = null; render(); });
    case 'pick-folder': if (!N) return toast('Disponível apenas no aplicativo'); return N.pickFolder();
    case 'forget-folder': if (N) { N.forgetFolder(); refreshInfo(); render(); } return;
    case 'export': { if (!N) return toast('Disponível apenas no aplicativo'); if (!ui.info.folder) { toast('Escolha a pasta do jogo primeiro'); return N.pickFolder(); } ui.busy = true; render(); return N.exportToFolder(JSON.stringify(buildPack(cur))); }
    case 'save-zip': if (!N) return toast('Disponível apenas no aplicativo'); return N.saveZip(JSON.stringify(buildPack(cur)), (slug(cur.name) || 'mod') + '.zip');
    case 'open-game': if (!N || !N.openGame()) toast('Jogo não encontrado'); return;
    case 'inspect': if (!N) return toast('Disponível apenas no aplicativo'); ui.importMode = 'inspect'; return N.pickImport();
    case 'export-project': { if (!N) return toast('Disponível apenas no aplicativo'); const f = { path: (slug(cur.name) || 'projeto') + '.sfsproj.json', text: JSON.stringify({ kind: 'sfs-mod-studio-project', project: cur }) }; return N.saveZip(JSON.stringify({ root: '', files: [f] }), (slug(cur.name) || 'projeto') + '-backup.zip'); }
    case 'copy-report': navigator.clipboard && navigator.clipboard.writeText(ui.report).then(() => toast('Copiado'), () => toast('Não foi possível copiar')); return;
    case 'close-sheet': return closeSheet();
    case 'prompt-ok': { const v = $('#promptIn').value; const cb = ui.promptCb; ui.sheet = null; if (cb) cb(v); return; }
    case 'tool': ui.tool = t.dataset.k; return render();
    case 'mirror': ui.mirror = !ui.mirror; return render();
    case 'swatch': ui.color = t.dataset.c; ui.tool = ui.tool === 'eraser' ? 'pen' : ui.tool; return render();
    case 'px-undo': return ui.pxApi && ui.pxApi.undo();
    case 'px-clear': return ui.pxApi && confirm('Limpar o sprite?') && ui.pxApi.clear();
    case 'img-import': if (!N) return toast('Disponível apenas no aplicativo'); ui.imageCb = dataUrl => { const x = cur.parts[ui.editing.i], n = x.grid || 32, img = new Image(); img.onload = () => { ui.pxApi.snap(); const c = $('#px').getContext('2d'); c.clearRect(0, 0, n, n); const s = Math.min(n / img.width, n / img.height); const w = img.width * s, h = img.height * s; c.imageSmoothingEnabled = n >= 64; c.drawImage(img, (n - w) / 2, (n - h) / 2, w, h); ui.pxApi.commit(); render(); toast('Imagem importada'); }; img.src = dataUrl; }; return N.pickImage();
  }
}

function openProject(id) { cur = db.projects.find(p => p.id === id); db.settings.lastId = id; ui.screen = 'project'; ui.tab = 'parts'; ui.editing = null; ui.lang = null; refreshInfo(); render(); }
function editItem(kind, i) { ui.editing = { kind, i }; ui.keepScroll = false; render(); }
function back() {
  if (ui.sheet) { ui.sheet = null; return render(); }
  if (ui.editing) { ui.editing = null; ui.keepScroll = false; return render(); }
  if (ui.screen === 'project') { saveNow(); cur = null; ui.screen = 'home'; refreshInfo(); return render(); }
  return false;
}
window.onBack = () => { if (ui.sheet || ui.editing || ui.screen === 'project') { back(); return true; } return false; };

function afterRender() { setupPixelEditor(); drawPlanet(); ui.keepScroll = true; }

// ───────────── início ─────────────
refreshInfo();
render();
if (location.search.includes('dev')) window.__dev = { db, ui, buildPack, validate, newPart, newPlanet, openProject, act, render, getCur: () => cur, NEW: (n) => { const p = newProject(n); db.projects.push(p); return p.id; } };
