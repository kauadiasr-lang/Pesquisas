/* Orbitforge — Tripulação (PROTÓTIPO de menus): contratar, equipe e personalizar astronautas.
   Dados próprios em localStorage (orbitforge.crew.proto); só usa save.funds para pagar. Sem efeito no voo ainda. */
(function () {
'use strict';
const FAM = { P: { n: 'Piloto', c: '#ec8a3a' }, E: { n: 'Engenheiro', c: '#7fd0f0' }, X: { n: 'Explorador', c: '#7bd88f' }, C: { n: 'Comandante', c: '#b78cf0' }, G: { n: 'Geral', c: '#f2d36b' } };
// as 15 habilidades: família principal (conta 1) e afinidade secundária (conta 0,5)
const SK = [
  { id: 1, n: 'Mão firme', f: 'P', s: 'E', d: 'Giro da nave 30% mais suave' },
  { id: 7, n: 'Mestre da órbita', f: 'P', s: 'X', d: 'Manobras com Δv detalhado por etapa' },
  { id: 8, n: 'Acoplador', f: 'P', s: 'E', d: 'Acoplagem com alcance e tolerância +40%' },
  { id: 9, n: 'Piloto de rover', f: 'P', s: 'X', d: 'Rover 25% mais estável, −20% de energia' },
  { id: 12, n: 'Poupador', f: 'E', s: 'C', d: '−10% de combustível nas manobras' },
  { id: 14, n: 'Transferência rápida', f: 'E', s: 'P', d: 'Passa combustível 2× mais rápido' },
  { id: 15, n: 'Painel solar esperto', f: 'E', s: 'X', d: 'Painéis rendem +20% de energia' },
  { id: 16, n: 'Soldador', f: 'E', s: 'C', d: 'Juntas 25% mais fortes na decolagem' },
  { id: 25, n: 'Astrônomo', f: 'X', s: 'P', d: 'Mostra as janelas de transferência' },
  { id: 28, n: 'Coletor', f: 'X', s: 'E', d: 'Carrega 2× mais amostras' },
  { id: 31, n: 'Pulmão de ferro', f: 'X', s: 'C', d: '+35% de oxigênio no traje' },
  { id: 34, n: 'Saltador', f: 'X', s: 'P', d: 'Pula 50% mais alto' },
  { id: 41, n: 'Líder', f: 'C', s: 'P', d: 'A equipe ganha experiência 25% mais rápido' },
  { id: 43, n: 'Negociador', f: 'C', s: 'E', d: 'Contratos pagam +10%' },
  { id: 48, n: 'Veterano', f: 'C', s: 'X', d: 'Começa com 1 estrela de experiência' }];
const SKI = Object.fromEntries(SK.map(k => [k.id, k]));
// a profissão NASCE das habilidades: principal vale 1, afinidade 0,5; vence quem tem ≥ 2 e é único; senão Geral
function profOf(ids) { const v = { P: 0, E: 0, X: 0, C: 0 }; for (const i of ids) { const k = SKI[i]; v[k.f] += 1; v[k.s] += 0.5; } const o = Object.entries(v).sort((a, b) => b[1] - a[1]); return o[0][1] >= 2 && o[0][1] > o[1][1] ? o[0][0] : 'G'; }
const SUITS = { pad: { n: 'Padrão', d: 'Equilibrado, sem pontos fracos', b: 'Sem bônus', cost: 0 }, exp: { n: 'Explorador', d: 'Tanque grande para longas caminhadas', b: '+25% oxigênio · −10% velocidade', cost: 600 }, pil: { n: 'Piloto G', d: 'Faixas anti-G e visor reforçado', b: 'Aguenta +2 G sem apagar', cost: 800 }, tec: { n: 'Técnico', d: 'Cinto de ferramentas e luvas grossas', b: 'Reparos 20% mais rápidos', cost: 700 } };
const ACS = { head: [['ant', 'Antena longa', '+40% alcance do rádio', 300], ['lamp', 'Lanterna', 'Enxerga no escuro', 250], ['cam', 'Câmera', 'Fotos rendem fama', 400]], back: [['tank2', 'Tanque extra', '+40% oxigênio · −10% veloc.', 500], ['jet', 'Jato-pack', 'Pulo 60% mais alto', 650]], waist: [['tool', 'Ferramentas', 'Reparos 25% mais rápidos', 350], ['bag', 'Bolsa de amostras', '+4 amostras', 300]] };
const SLOTN = { head: 'Cabeça', back: 'Costas', waist: 'Cintura' };
const BODYC = ['#f7eedd', '#e9f1f7', '#f3d9d4', '#d9ecd3', '#efe3a8', '#cfd6f2', '#d8d3c8', '#f1c6a0'];
const ACCC = ['#ec8a3a', '#e5524f', '#e8b53a', '#5fc27a', '#4fb3e8', '#7a6bea', '#d96bb0', '#8e98a8'];
const NAMES = ['Aurora', 'Bento', 'Cora', 'Dante', 'Elis', 'Fausto', 'Gaia', 'Heitor', 'Iara', 'Joca', 'Kira', 'Leo', 'Mila', 'Nilo', 'Olga', 'Pedro', 'Quinn', 'Rita', 'Sol', 'Tito', 'Uma', 'Vera', 'Wilo', 'Xica', 'Yuri', 'Zeca'];
const NICK = ['Cometa', 'Foguete', 'Poeira', 'Lunar', 'Pulga', 'Faísca', 'Tampinha', 'Orbita', 'Neblina', 'Bolinha'];
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];
function roll(r) { const x = r() * 100; return x < 25 ? 'P' : x < 50 ? 'E' : x < 75 ? 'X' : x < 92 ? 'C' : 'G'; }
function candidate(seed) {
  const r = rng(seed), want = roll(r); let ids = null;
  for (let n = 0; n < 400 && !ids; n++) { const t = []; while (t.length < 3) { const k = pick(r, SK).id; if (!t.includes(k)) t.push(k); } if (profOf(t) === want) ids = t; }
  if (!ids) ids = [1, 14, 25];
  const prof = profOf(ids), stars = ids.includes(48) ? 1 : 0, price = ({ P: 2500, E: 2500, X: 2500, C: 3200, G: 6500 })[prof] + stars * 1000;
  return { id: seed, name: pick(r, NAMES) + ' ' + pick(r, NICK), skills: ids, prof, stars, price, suit: 'pad', body: BODYC[0], acc: pick(r, ACCC), acs: [], extra: null };
}
// ---- estado ----
const KEY = 'orbitforge.crew.proto';
let S = null, ctx = null;
function load() { try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; } if (!S || !Array.isArray(S.roster)) S = { roster: [], seed: 1001, cands: [] }; if (!S.cands.length) newCands(); }
function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
function newCands() { S.cands = []; for (let i = 0; i < 5; i++) S.cands.push(candidate(S.seed++)); persist(); }
const E = { }; // elementos
const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = n => ctx && ctx.money ? ctx.money(n) : '$ ' + n;
const funds = () => (ctx && ctx.save ? ctx.save.funds : 0);
function opts(a) { return { body: a.body, acc: a.acc, suit: a.suit, acs: a.acs, spec: FAM[a.prof].c }; }
function skillsOf(a) { return a.skills.concat(a.extra ? [a.extra] : []); }
// ---- CSS ----
function css() { if (document.getElementById('crew-css')) return; const st = document.createElement('style'); st.id = 'crew-css'; st.textContent = `
#crew-ui{position:fixed;inset:0;z-index:40;background:#0b1020;display:flex;flex-direction:column;color:#e6ecf7;font-family:system-ui,-apple-system,Roboto,sans-serif;touch-action:pan-y}
#crew-ui *{box-sizing:border-box}
.cw-top{display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top) + 12px) 14px 8px}
.cw-top h2{margin:0;font:800 16px system-ui;letter-spacing:.14em;text-transform:uppercase;flex:1}
.cw-x{width:40px;height:40px;border-radius:50%;border:1px solid #2a3550;background:#141b2d;color:#e6ecf7;font:700 18px system-ui}
.cw-fund{padding:7px 12px;border-radius:999px;background:#141b2d;border:1px solid #2a3550;font:700 13px system-ui;color:#f2d36b}
.cw-tabs{display:flex;gap:6px;padding:0 14px 10px}
.cw-tabs button{flex:1;padding:11px 6px;border-radius:12px;border:1px solid #2a3550;background:#141b2d;color:#8593ad;font:700 12px system-ui;letter-spacing:.1em;text-transform:uppercase}
.cw-tabs button.on{background:#e6ecf7;color:#12151f;border-color:#e6ecf7}
.cw-body{flex:1;overflow:auto;padding:0 14px 24px;-webkit-overflow-scrolling:touch}
.cw-card{display:flex;gap:12px;padding:12px;border-radius:16px;background:#141b2d;border:1px solid #232d47;margin-bottom:10px}
.cw-card canvas{position:static!important;width:86px!important;height:104px!important;flex:none;border-radius:12px;background:#0f1628}
.cw-main{flex:1;min-width:0}
.cw-name{font:800 16px system-ui;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cw-prof{display:inline-block;margin:4px 0 6px;padding:3px 9px;border-radius:999px;font:800 10.5px system-ui;letter-spacing:.1em;text-transform:uppercase;color:#12151f}
.cw-st{color:#f2d36b;font:700 12px system-ui;margin-left:6px;letter-spacing:.1em}
.cw-sk{display:flex;flex-direction:column;gap:4px}
.cw-sk div{display:flex;align-items:center;gap:7px;font:600 12px system-ui}
.cw-sk i{width:9px;height:9px;border-radius:50%;flex:none;border:1.5px solid #12151f}
.cw-sk small{color:#8593ad;font-weight:500}
.cw-act{display:flex;align-items:center;justify-content:space-between;margin-top:9px;gap:8px}
.cw-btn{padding:11px 16px;border-radius:12px;border:1px solid #2a3550;background:#1d2438;color:#e6ecf7;font:800 12px system-ui;letter-spacing:.08em;text-transform:uppercase}
.cw-btn.pri{background:#f7eedd;border-color:#f7eedd;color:#12151f}
.cw-btn[disabled]{opacity:.4}
.cw-price{font:800 15px system-ui;color:#f2d36b}
.cw-note{color:#8593ad;font:600 12px/1.4 system-ui;margin:6px 2px 12px}
.cw-rare{border-color:#f2d36b;box-shadow:0 0 0 1px #f2d36b55 inset}
.cw-sheet{position:absolute;inset:0;background:rgba(5,8,16,.72);display:flex;align-items:flex-end}
.cw-sheet>div{width:100%;max-height:82%;overflow:auto;background:#141b2d;border-radius:20px 20px 0 0;border:1px solid #2a3550;padding:16px 14px 22px}
.cw-sheet h3{margin:0 0 4px;font:800 16px system-ui}
.cw-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0 12px}
.cw-pk{padding:10px;border-radius:12px;border:1.5px solid #2a3550;background:#1b2338;text-align:left;color:#e6ecf7;font:700 12px system-ui}
.cw-pk small{display:block;margin-top:3px;color:#8593ad;font:500 11px system-ui}
.cw-pk.on{border-color:#f2d36b;background:#2a2a20}
.cw-prev{display:flex;gap:12px;align-items:center;margin-bottom:12px}
.cw-prev canvas{position:static!important;width:150px!important;height:182px!important;border-radius:16px;background:linear-gradient(#10172a,#0b1020);border:1px solid #232d47;flex:none}
.cw-in{width:100%;padding:11px 12px;border-radius:12px;border:1px solid #2a3550;background:#0f1628;color:#e6ecf7;font:700 16px system-ui;user-select:text;-webkit-user-select:text}
.cw-seg{display:flex;gap:6px;margin-top:8px}
.cw-seg button{flex:1;padding:8px;border-radius:10px;border:1px solid #2a3550;background:#1b2338;color:#8593ad;font:700 11px system-ui;letter-spacing:.06em}
.cw-seg button.on{background:#2a3550;color:#e6ecf7}
.cw-h{margin:16px 2px 8px;font:800 11px system-ui;letter-spacing:.16em;text-transform:uppercase;color:#8593ad}
.cw-sw{display:flex;gap:9px;flex-wrap:wrap}
.cw-sw button{width:38px;height:38px;border-radius:50%;border:3px solid #12151f;outline:2px solid transparent}
.cw-sw button.on{outline-color:#e6ecf7}
.cw-suits{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.cw-slot{display:flex;gap:8px;flex-wrap:wrap}
.cw-ac{flex:1 1 30%;min-width:100px;padding:10px 9px;border-radius:12px;border:1.5px solid #2a3550;background:#1b2338;color:#e6ecf7;text-align:left;font:700 12px system-ui}
.cw-ac small{display:block;color:#8593ad;font:500 10.5px/1.3 system-ui;margin-top:3px}
.cw-ac.on{border-color:#7fd0f0;background:#17303d}
.cw-sum{padding:12px;border-radius:14px;background:#0f1628;border:1px solid #232d47;font:600 12.5px/1.6 system-ui}
.cw-sum b{color:#7fd0f0}
.cw-foot{padding:10px 14px calc(env(safe-area-inset-bottom) + 12px);display:flex;gap:8px;border-top:1px solid #232d47;background:#0b1020}
.cw-foot .cw-btn{flex:1;padding:14px}
.cw-empty{padding:30px 10px;text-align:center;color:#8593ad;font:600 13px/1.5 system-ui}`; document.head.appendChild(st); }
// ---- telas ----
let ov = null, tab = 'hire', editId = null, sheet = null, anim = null, pv = null;
function chips(a) { return `<div class="cw-sk">` + skillsOf(a).map((i, n) => { const k = SKI[i], ex = a.extra === i; return `<div><i style="background:${FAM[k.f].c}"></i><span>${esc(k.n)}${ex ? ' <small>(4ª · escolhida)</small>' : ''}</span></div>`; }).join('') + `</div>`; }
function badge(a) { const n = a.skills.filter(i => SKI[i].f === a.prof).length, m = a.skills.filter(i => SKI[i].f !== a.prof && SKI[i].s === a.prof).length; return `<span class="cw-prof" style="background:${FAM[a.prof].c}">${FAM[a.prof].n}</span>` + (a.prof === 'G' ? '' : `<small style="color:#8593ad;font:600 11px system-ui"> ${n}/3 da área${m ? ' + ' + m + ' afim' + (m > 1 ? 's' : '') : ''}</small>`) + (a.stars ? `<span class="cw-st">${'★'.repeat(a.stars)}</span>` : ''); }
function render() {
  if (!ov) return; const body = ov.querySelector('.cw-body'), foot = ov.querySelector('.cw-foot');
  ov.querySelector('.cw-fund').textContent = money(funds());
  ov.querySelectorAll('.cw-tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  ov.querySelector('.cw-tabs').style.display = tab === 'edit' ? 'none' : '';
  ov.querySelector('.cw-top h2').textContent = tab === 'edit' ? 'Personalizar' : 'Tripulação';
  ov.querySelector('.cw-x').textContent = tab === 'edit' ? '‹' : '✕';
  foot.style.display = tab === 'edit' ? 'flex' : 'none';
  if (tab === 'hire') {
    body.innerHTML = `<p class="cw-note">Candidatos procurando emprego. A profissão vem das 3 habilidades. Quem tem 3 áreas sem relação vira <b style="color:#f2d36b">Geral</b>, o mais raro, e escolhe uma 4ª habilidade.</p>` + S.cands.map(a => `<div class="cw-card ${a.prof === 'G' ? 'cw-rare' : ''}"><canvas width="172" height="208" data-a="${a.id}"></canvas><div class="cw-main"><div class="cw-name">${esc(a.name)}</div>${badge(a)}${chips(a)}<div class="cw-act"><span class="cw-price">${money(a.price)}</span><button class="cw-btn pri" data-hire="${a.id}" ${funds() < a.price ? 'disabled' : ''}>Contratar</button></div></div></div>`).join('') + `<button class="cw-btn" style="width:100%" data-new="1">Novos candidatos · ${money(500)}</button>`;
  } else if (tab === 'crew') {
    body.innerHTML = S.roster.length ? S.roster.map(a => `<div class="cw-card"><canvas width="172" height="208" data-a="${a.id}"></canvas><div class="cw-main"><div class="cw-name">${esc(a.name)}</div>${badge(a)}${chips(a)}<div class="cw-act"><span style="color:#8593ad;font:600 12px system-ui">${esc(SUITS[a.suit].n)}${a.acs.length ? ' · ' + a.acs.length + ' acess.' : ''}</span><button class="cw-btn pri" data-edit="${a.id}">Personalizar</button></div></div></div>`).join('') : `<div class="cw-empty">Ninguém contratado ainda.<br>Vá em <b>Contratar</b> e escolha seu primeiro astronauta.</div>`;
  } else if (tab === 'edit') {
    const a = S.roster.find(x => x.id === editId); if (!a) { tab = 'crew'; return render(); }
    const slot = (k) => `<div class="cw-h">${SLOTN[k]}</div><div class="cw-slot">` + ACS[k].map(([id, n, d, c]) => `<button class="cw-ac ${a.acs.includes(id) ? 'on' : ''}" data-ac="${id}" data-slot="${k}">${n}<small>${d}${c ? ' · ' + money(c) : ''}</small></button>`).join('') + `</div>`;
    body.innerHTML = `<div class="cw-prev"><canvas width="300" height="364" id="cw-pv"></canvas><div style="flex:1;min-width:0"><div class="cw-h" style="margin-top:0">Nome</div><input class="cw-in" id="cw-nm" maxlength="18" value="${esc(a.name)}">${badge(a)}<div class="cw-seg"><button data-pose="idle" class="${pv !== 'walk' ? 'on' : ''}">Parado</button><button data-pose="walk" class="${pv === 'walk' ? 'on' : ''}">Andando</button></div></div></div>
<div class="cw-h">Tipo de traje</div><div class="cw-suits">${Object.entries(SUITS).map(([k, s]) => `<button class="cw-pk ${a.suit === k ? 'on' : ''}" data-suit="${k}">${s.n}<small>${s.d}</small><small style="color:#7fd0f0">${s.b}</small></button>`).join('')}</div>
<div class="cw-h">Cor do traje</div><div class="cw-sw">${BODYC.map(c => `<button data-body="${c}" style="background:${c}" class="${a.body === c ? 'on' : ''}" aria-label="cor ${c}"></button>`).join('')}</div>
<div class="cw-h">Cor dos detalhes</div><div class="cw-sw">${ACCC.map(c => `<button data-acc="${c}" style="background:${c}" class="${a.acc === c ? 'on' : ''}" aria-label="detalhe ${c}"></button>`).join('')}</div>
<div class="cw-h" style="margin-top:20px">Acessórios funcionais</div>${slot('head')}${slot('back')}${slot('waist')}
<div class="cw-h">Equipamento</div><div class="cw-sum">${sumOf(a)}</div>`;
  }
  drawAvatars();
}
function sumOf(a) { const l = [`<b>Traje ${SUITS[a.suit].n}:</b> ${SUITS[a.suit].b}`]; for (const id of a.acs) for (const k in ACS) for (const x of ACS[k]) if (x[0] === id) l.push(`<b>${x[1]}:</b> ${x[2]}`); const cost = SUITS[a.suit].cost + a.acs.reduce((t, id) => t + [].concat(...Object.values(ACS)).find(x => x[0] === id)[3], 0); return l.join('<br>') + `<br><span style="color:#8593ad">Custo do equipamento: ${money(cost)}</span>`; }
function drawAvatars() { ov.querySelectorAll('canvas[data-a]').forEach(cv => { const id = +cv.dataset.a, a = S.cands.find(x => x.id === id) || S.roster.find(x => x.id === id); if (a && window.OFAstro) OFAstro.draw(cv, opts(a), 'idle', 1.1); }); drawPv(); }
function drawPv() { const cv = ov && ov.querySelector('#cw-pv'); if (!cv || !window.OFAstro) return; const a = S.roster.find(x => x.id === editId); if (a) OFAstro.draw(cv, opts(a), pv === 'walk' ? 'walk' : 'idle', (performance.now() / 1000) * (pv === 'walk' ? 1.8 : 1)); }
function loop() { if (!ov) return; if (tab === 'edit') drawPv(); anim = requestAnimationFrame(loop); }
function hire(a, extra) { if (funds() < a.price) return; ctx.save.funds -= a.price; if (ctx.persist) ctx.persist(); a.extra = extra || null; S.roster.push(a); S.cands = S.cands.filter(x => x !== a); persist(); sheet = null; tab = 'crew'; render(); }
function openSheet(a) { const rest = SK.filter(k => !a.skills.includes(k.id)); let sel = null; const sh = document.createElement('div'); sh.className = 'cw-sheet'; sh.innerHTML = `<div><h3>Astronauta Geral · escolha a 4ª habilidade</h3><p class="cw-note">${esc(a.name)} domina três áreas sem relação. Por ser raro, ganha um quarto espaço: escolha entre as outras ${rest.length} habilidades.</p><div class="cw-grid">${rest.map(k => `<button class="cw-pk" data-k="${k.id}"><span style="color:${FAM[k.f].c}">●</span> ${esc(k.n)}<small>${esc(k.d)}</small></button>`).join('')}</div><div class="cw-foot" style="padding:0;border:0;background:none"><button class="cw-btn" data-cancel="1">Cancelar</button><button class="cw-btn pri" data-ok="1" disabled>Contratar · ${money(a.price)}</button></div></div>`; ov.appendChild(sh); sheet = sh;
  sh.addEventListener('click', e => { const p = e.target.closest('.cw-pk'); if (p) { sel = +p.dataset.k; sh.querySelectorAll('.cw-pk').forEach(x => x.classList.toggle('on', x === p)); sh.querySelector('[data-ok]').disabled = false; } if (e.target.closest('[data-cancel]')) { sh.remove(); sheet = null; } if (e.target.closest('[data-ok]') && sel) { sh.remove(); hire(a, sel); } }); }
function onClick(e) {
  const t = e.target.closest('button'); if (!t || sheet) return;
  if (t.classList.contains('cw-x')) { if (tab === 'edit') { tab = 'crew'; render(); } else close(); return; }
  if (t.dataset.t) { tab = t.dataset.t; render(); return; }
  if (t.dataset.hire) { const a = S.cands.find(x => x.id === +t.dataset.hire); if (a.prof === 'G') openSheet(a); else hire(a); return; }
  if (t.dataset.new) { if (funds() >= 500) { ctx.save.funds -= 500; if (ctx.persist) ctx.persist(); newCands(); render(); } return; }
  if (t.dataset.edit) { editId = +t.dataset.edit; tab = 'edit'; render(); return; }
  const a = S.roster.find(x => x.id === editId); if (tab !== 'edit' || !a) return;
  if (t.dataset.suit) a.suit = t.dataset.suit; else if (t.dataset.body) a.body = t.dataset.body; else if (t.dataset.acc) a.acc = t.dataset.acc; else if (t.dataset.pose) pv = t.dataset.pose;
  else if (t.dataset.ac) { const id = t.dataset.ac, slotIds = ACS[t.dataset.slot].map(x => x[0]); const had = a.acs.includes(id); a.acs = a.acs.filter(x => !slotIds.includes(x)); if (!had) a.acs.push(id); }
  else if (t.dataset.save) { const nm = ov.querySelector('#cw-nm'); if (nm && nm.value.trim()) a.name = nm.value.trim(); persist(); tab = 'crew'; render(); return; }
  persist(); const st = ov.querySelector('.cw-body').scrollTop; render(); ov.querySelector('.cw-body').scrollTop = st;
}
function open() {
  css(); load(); if (ov) return; tab = 'hire'; ov = document.createElement('div'); ov.id = 'crew-ui';
  ov.innerHTML = `<div class="cw-top"><button class="cw-x">✕</button><h2>Tripulação</h2><span class="cw-fund"></span></div><div class="cw-tabs"><button data-t="hire">Contratar</button><button data-t="crew">Equipe</button></div><div class="cw-body"></div><div class="cw-foot"><button class="cw-btn pri" data-save="1">Salvar astronauta</button></div>`;
  document.body.appendChild(ov); ov.addEventListener('click', onClick); ov.addEventListener('input', e => { if (e.target.id === 'cw-nm') { const a = S.roster.find(x => x.id === editId); if (a) { a.name = e.target.value; persist(); } } }); render(); loop();
}
function close() { if (anim) cancelAnimationFrame(anim); if (ov) ov.remove(); ov = null; }
window.OFCrew = { open, close, SK, FAM, profOf, candidate, mount(m, save, h) { ctx = { save, money: h.money, persist: h.persist }; const c = m.querySelector('.card'); if (!c || c.querySelector('#crew-entry')) return; const d = document.createElement('div'); d.id = 'crew-entry'; d.style.cssText = 'margin:0 0 14px'; d.innerHTML = '<button class="btn pri" style="width:100%;padding:14px" data-crew="1">Tripulação · contratar e personalizar astronautas</button>'; c.insertBefore(d, c.firstChild); d.querySelector('button').addEventListener('click', () => { open(); }); },
  setCtx(save, h) { ctx = { save, money: h.money, persist: h.persist }; }, state: () => S, _stats(n) { const c = {}; for (let i = 0; i < n; i++) { const a = candidate(5000 + i); c[a.prof] = (c[a.prof] || 0) + 1; } return c; } };
})();
