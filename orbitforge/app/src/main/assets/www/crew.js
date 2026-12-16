/* Orbitforge — Tripulação (PROTÓTIPO de menus): contratar, equipe e personalizar astronautas.
   Dados próprios em localStorage (orbitforge.crew.proto); só usa save.funds para pagar. Sem efeito no voo ainda. */
(function () {
'use strict';
const FAM = { P: { n: 'Piloto', c: '#ec8a3a' }, E: { n: 'Engenheiro', c: '#7fd0f0' }, X: { n: 'Explorador', c: '#7bd88f' }, C: { n: 'Comandante', c: '#b78cf0' }, G: { n: 'Geral', c: '#f2d36b' }, N: { n: 'Neutro', c: '#8e98a8' } };
const CAP = 4; // vagas da primeira cápsula
const XPN = [0, 100, 300]; // XP acumulado para os níveis 1, 2 e 3
const PRICE = { P: 25000, E: 25000, X: 25000, C: 32000, G: 25000 }, VETXP = 50;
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
  { id: 48, n: 'Veterano', f: 'C', s: 'X', d: 'Já chega com 50 XP (metade do nível 2)' }];
const SKI = Object.fromEntries(SK.map(k => [k.id, k]));
// a profissão NASCE das habilidades: principal vale 1, afinidade 0,5; vence quem tem ≥ 2 e é único; senão Geral
function profOf(ids) { const v = { P: 0, E: 0, X: 0, C: 0 }; for (const i of ids) { const k = SKI[i]; v[k.f] += 1; v[k.s] += 0.5; } const o = Object.entries(v).sort((a, b) => b[1] - a[1]); return o[0][1] >= 2 && o[0][1] > o[1][1] ? o[0][0] : 'G'; }
const SUITS = { pad: { n: 'Padrão', d: 'Equilibrado, sem pontos fracos', b: 'Sem bônus', cost: 0 }, exp: { n: 'Explorador', d: 'Tanque grande para longas caminhadas', b: '+25% oxigênio · −10% velocidade', cost: 600 }, pil: { n: 'Piloto G', d: 'Faixas anti-G e visor reforçado', b: 'Aguenta +2 G sem apagar', cost: 800 }, tec: { n: 'Técnico', d: 'Cinto de ferramentas e luvas grossas', b: 'Reparos 20% mais rápidos', cost: 700 } };
const ACS = { head: [['ant', 'Antena longa', '+40% alcance do rádio', 300], ['lamp', 'Lanterna', 'Enxerga no escuro', 250], ['cam', 'Câmera', 'Fotos rendem fama', 400]], back: [['tank2', 'Tanque extra', '+40% oxigênio · −10% veloc.', 500], ['jet', 'Jato-pack', 'Pulo 60% mais alto', 650]], waist: [['tool', 'Ferramentas', 'Reparos 25% mais rápidos', 350], ['bag', 'Bolsa de amostras', '+4 amostras', 300]] };
const SLOTN = { head: 'Cabeça', back: 'Costas', waist: 'Cintura' };
const VIS = { top: ['Topo do capacete', [['crown', 'Coroa', 200], ['ears', 'Orelhas de gato', 150], ['bow', 'Laço', 100], ['cap', 'Boné', 120]]], neck: ['Pescoço', [['scarf', 'Cachecol', 120], ['tie', 'Gravata borboleta', 100]]], badge: ['Emblema', [['star', 'Estrela', 80], ['heart', 'Coração', 80], ['flag', 'Bandeira', 80], ['bolt', 'Raio', 80]]], face: ['Visor', [['glasses', 'Óculos', 150], ['stache', 'Bigode', 150]]] };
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
  const prof = profOf(ids), vet = ids.includes(48), price = PRICE[prof] + (vet ? 10000 : 0);
  ids = ids.slice().sort((a, b) => (SKI[b].f === prof) - (SKI[a].f === prof)); // a 1ª habilidade (liberada no nível 1) é a da profissão
  return { id: seed, name: pick(r, NAMES) + ' ' + pick(r, NICK), skills: ids, prof, lv: 1, xp: vet ? VETXP : 0, price, suit: 'pad', body: BODYC[0], acc: pick(r, ACCC), acs: [], vis: {}, extra: null };
}
// ---- estado ----
const KEY = 'orbitforge.crew.proto2';
let S = null, ctx = null;
const neutro = () => ({ id: 0, name: 'Neutro', neutral: true, skills: [], prof: 'N', lv: 1, xp: 0, price: 0, suit: 'pad', body: BODYC[0], acc: ACCC[7], acs: [], vis: {}, extra: null });
function load() { try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; } if (!S || !Array.isArray(S.roster)) S = { roster: [neutro()], board: [0], seed: 1001, cands: [] }; if (!S.cands.length) newCands(); }
function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
function newCands() { S.cands = []; for (let i = 0; i < 5; i++) S.cands.push(candidate(S.seed++)); persist(); }
const E = { }; // elementos
const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = n => ctx && ctx.money ? ctx.money(n) : '$ ' + n;
const funds = () => (ctx && ctx.save ? ctx.save.funds : 0);
function opts(a) { return { body: a.body, acc: a.acc, suit: a.suit, acs: a.acs, vis: a.vis || {}, spec: FAM[a.prof].c }; }
const unlocked = a => a.skills.slice(0, a.lv).concat(a.extra ? [a.extra] : []);
function xpMul() { return S.board.some(id => { const a = S.roster.find(x => x.id === id); return a && unlocked(a).includes(41); }) ? 1.25 : 1; }
function addXp(a, n) { if (a.neutral) return []; const out = []; a.xp += Math.round(n * xpMul()); while (a.lv < 3 && a.xp >= XPN[a.lv]) { a.lv++; const k = SKI[a.skills[a.lv - 1]]; out.push(a.name + ' subiu para o nível ' + a.lv + ' · liberou ' + k.n); } return out; }
// ---- CSS ----
function css() { if (document.getElementById('crew-css')) return; const st = document.createElement('style'); st.id = 'crew-css'; st.textContent = `
#crew-ui{position:fixed;inset:0;z-index:40;background:#1d2a3f;display:flex;flex-direction:column;color:#12151f;font-family:system-ui,-apple-system,Roboto,sans-serif;touch-action:pan-y}
#crew-ui *{box-sizing:border-box}
.cw-top{display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top) + 12px) 14px 10px}
.cw-top h2{margin:0;font:900 20px system-ui;letter-spacing:.04em;text-transform:uppercase;flex:1;color:#f7eedd}
.cw-x{width:42px;height:42px;border-radius:12px;border:2.5px solid #12151f;background:#f7eedd;color:#12151f;font:900 20px system-ui;box-shadow:0 3px 0 #12151f}
.cw-x:active,.cw-btn:active{transform:translateY(3px);box-shadow:0 0 0 #12151f}
.cw-fund{padding:6px 12px;border-radius:8px;background:#12151f;border:2.5px solid #12151f;font:900 15px system-ui;color:#f2d36b;letter-spacing:.02em}
.cw-tabs{display:flex;gap:4px;padding:0 14px;align-items:flex-end}
.cw-tabs button{flex:1;padding:11px 6px 9px;border-radius:12px 12px 0 0;border:2.5px solid #12151f;border-bottom:0;background:#3b4a63;color:#c3cbdb;font:900 13px system-ui;letter-spacing:.08em;text-transform:uppercase}
.cw-tabs button.on{background:#f4ead2;color:#12151f;padding-bottom:12px}
.cw-body{flex:1;overflow:auto;padding:14px 14px 24px;-webkit-overflow-scrolling:touch;background:#f4ead2;border-top:2.5px solid #12151f;margin-top:-2.5px}
.cw-card{display:flex;gap:12px;padding:10px;border-radius:14px;background:#fffaf0;border:2.5px solid #12151f;box-shadow:0 4px 0 #12151f;margin-bottom:16px}
.cw-card canvas{position:static!important;width:86px!important;height:104px!important;flex:none;border-radius:10px;background:var(--pc,#c9b98f);border:2.5px solid #12151f}
.cw-main{flex:1;min-width:0}
.cw-name{font:900 17px system-ui;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cw-prof{display:inline-block;margin:3px 0 7px;padding:2px 8px;border-radius:5px;border:2px solid #12151f;font:900 10.5px system-ui;letter-spacing:.1em;text-transform:uppercase;color:#12151f;transform:rotate(-2deg)}
.cw-sk{display:flex;flex-direction:column;gap:5px}
.cw-sk div{display:flex;align-items:center;gap:8px;font:800 13px system-ui}
.cw-sk i{width:14px;height:14px;border-radius:50%;flex:none;border:2.5px solid #12151f}
.cw-sk small{color:#7a6f55;font-weight:700}
.cw-sk .cw-lock{opacity:1;color:#8a7f66}.cw-sk .cw-lock i{background:#d8cdae!important;border-style:solid}
.cw-sk .cw-open i{background:transparent!important;border:2.5px dashed #b8741a!important}.cw-sk .cw-open span{color:#b8741a}
.cw-act{display:flex;align-items:center;justify-content:space-between;margin-top:10px;gap:8px}
.cw-btn{padding:10px 14px;border-radius:10px;border:2.5px solid #12151f;background:#fffaf0;color:#12151f;font:900 12px system-ui;letter-spacing:.07em;text-transform:uppercase;box-shadow:0 3px 0 #12151f}
.cw-btn.pri{background:#f0993f}
.cw-btn[disabled]{opacity:.45;box-shadow:none;transform:translateY(3px)}
.cw-price{font:900 17px system-ui;color:#12151f}
.cw-note{color:#5d5440;font:700 12.5px/1.4 system-ui;margin:0 2px 14px}
.cw-note b{color:#12151f}
.cw-rare{background:#fff3c4}
.cw-sheet{position:absolute;inset:0;background:rgba(18,21,31,.7);display:flex;align-items:flex-end}
.cw-sheet>div{width:100%;max-height:82%;overflow:auto;background:#f4ead2;border-radius:18px 18px 0 0;border:2.5px solid #12151f;border-bottom:0;padding:16px 14px 22px}
.cw-sheet h3{margin:0 0 6px;font:900 17px system-ui}
.cw-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0 12px}
.cw-pk{padding:9px 10px;border-radius:10px;border:2.5px solid #12151f;background:#fffaf0;text-align:left;color:#12151f;font:900 12.5px system-ui;box-shadow:0 3px 0 #12151f}
.cw-pk small{display:block;margin-top:3px;color:#6b6149;font:700 11px system-ui}
.cw-pk.on{background:#f2d36b}
.cw-prev{display:flex;gap:12px;align-items:center;margin-bottom:12px}
.cw-prev canvas{position:static!important;width:150px!important;height:182px!important;border-radius:14px;background:#c9b98f;border:2.5px solid #12151f;flex:none}
.cw-in{width:100%;padding:10px 12px;border-radius:10px;border:2.5px solid #12151f;background:#fffaf0;color:#12151f;font:900 17px system-ui;user-select:text;-webkit-user-select:text}
.cw-seg{display:flex;gap:6px;margin-top:8px}
.cw-seg button{flex:1;padding:8px;border-radius:8px;border:2.5px solid #12151f;background:#fffaf0;color:#12151f;font:900 11px system-ui;letter-spacing:.06em}
.cw-seg button.on{background:#12151f;color:#f7eedd}
.cw-h{margin:18px 2px 8px;font:900 12px system-ui;letter-spacing:.14em;text-transform:uppercase;color:#12151f;border-bottom:2.5px solid #12151f;padding-bottom:4px}
.cw-sw{display:flex;gap:9px;flex-wrap:wrap}
.cw-sw button{width:38px;height:38px;border-radius:50%;border:2.5px solid #12151f;box-shadow:0 3px 0 #12151f}
.cw-sw button.on{outline:3px solid #f0993f;outline-offset:2px}
.cw-suits{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.cw-slot{display:flex;gap:8px;flex-wrap:wrap}
.cw-ac{flex:1 1 30%;min-width:100px;padding:9px;border-radius:10px;border:2.5px solid #12151f;background:#fffaf0;color:#12151f;text-align:left;font:900 12.5px system-ui;box-shadow:0 3px 0 #12151f}
.cw-ac small{display:block;color:#6b6149;font:700 10.5px/1.3 system-ui;margin-top:3px}
.cw-ac.on{background:#9fdcf0}
.cw-sum{padding:12px;border-radius:10px;background:#fffaf0;border:2.5px dashed #12151f;font:700 13px/1.6 system-ui}
.cw-sum b{color:#12151f}
.cw-foot{padding:10px 14px calc(env(safe-area-inset-bottom) + 12px);display:flex;gap:8px;border-top:2.5px solid #12151f;background:#f4ead2}
.cw-foot .cw-btn{flex:1;padding:14px}
.cw-xp{margin-top:8px}.cw-xp .b{height:12px;border-radius:6px;background:#e3d8b8;border:2.5px solid #12151f;overflow:hidden}.cw-xp .b i{display:block;height:100%;background:#f0993f}.cw-xp small{display:flex;justify-content:space-between;margin-top:4px;color:#5d5440;font:800 11px system-ui}.cw-xp small b{color:#b8741a}
.cw-seats{display:flex;gap:8px;margin:0 0 14px}.cw-seat{flex:1;height:84px;border-radius:12px;border:2.5px dashed #12151f;background:#e8dcba;display:flex;align-items:center;justify-content:center;color:#7a6f55;font:900 11px system-ui;position:relative;overflow:hidden}.cw-seat.f{border-style:solid;background:#c9b98f}.cw-seat canvas{position:static!important;width:62px!important;height:74px!important;margin-top:6px}.cw-seat b{position:absolute;left:0;right:0;bottom:0;text-align:center;font:900 10px system-ui;color:#f7eedd;background:#12151f;padding:2px 0}
.cw-toast{position:absolute;left:14px;right:14px;bottom:90px;padding:12px 14px;border-radius:10px;background:#f2d36b;border:2.5px solid #12151f;color:#12151f;font:900 13px system-ui;z-index:5;box-shadow:0 4px 0 #12151f}
.cw-test{margin-top:6px;width:100%;border-style:dashed;box-shadow:none;color:#5d5440}
.cw-empty{padding:30px 10px;text-align:center;color:#5d5440;font:700 13px/1.5 system-ui}`; document.head.appendChild(st); }
// ---- telas ----
let ov = null, tab = 'hire', editId = null, sheet = null, anim = null, pv = null, toastT = null;
const boarded = a => S.board.includes(a.id);
function skRow(a) {
  if (a.neutral) return `<div class="cw-sk"><div class="cw-lock"><i></i><span>Sem habilidades <small>· não evolui</small></span></div></div>`;
  const un = unlocked(a); let h = `<div class="cw-sk">`;
  a.skills.forEach((i, n) => { const k = SKI[i], on = n < a.lv; h += `<div class="${on ? '' : 'cw-lock'}"><i style="background:${FAM[k.f].c}"></i><span>${on ? '' : '<svg width="12" height="13" viewBox="0 0 12 13" style="flex:none;margin-right:-2px"><rect x="1.5" y="5.5" width="9" height="6.5" rx="1.5" fill="#8a7f66" stroke="#12151f" stroke-width="1.6"/><path d="M3.5 5.5V4a2.5 2.5 0 015 0v1.5" fill="none" stroke="#12151f" stroke-width="1.6"/></svg> '}${esc(k.n)}${on ? '' : ` <small>· nível ${n + 1}</small>`}</span></div>`; });
  if (a.prof === 'G') h += a.extra ? `<div><i style="background:${FAM[SKI[a.extra].f].c}"></i><span>${esc(SKI[a.extra].n)} <small>(vaga aberta · escolhida)</small></span></div>` : `<div class="cw-open"><i></i><span>Vaga aberta <small>· você escolhe ao contratar</small></span></div>`;
  return h + `</div>`;
}
function xpRow(a) { if (a.neutral) return ''; const lo = XPN[a.lv - 1], hi = XPN[a.lv] != null ? XPN[a.lv] : null, pct = hi ? Math.min(100, (a.xp - lo) / (hi - lo) * 100) : 100; return `<div class="cw-xp"><div class="b"><i style="width:${pct}%"></i></div><small><span>Nível ${a.lv}${a.lv >= 3 ? ' · máx.' : ''} <b style="color:#b8741a">${'★'.repeat(a.lv)}</b></span><span>${a.xp} XP${hi ? ' / ' + hi : ''}</span></small></div>`; }
function badge(a) { if (a.neutral) return `<span class="cw-prof" style="background:${FAM.N.c}">Neutro</span>`; const n = a.skills.filter(i => SKI[i].f === a.prof).length, m = a.skills.filter(i => SKI[i].f !== a.prof && SKI[i].s === a.prof).length; return `<span class="cw-prof" style="background:${FAM[a.prof].c}">${FAM[a.prof].n}</span>` + (a.prof === 'G' ? '' : `<small style="color:#7a6f55;font:800 11px system-ui"> ${n}/3 da área${m ? ' + ' + m + ' afim' + (m > 1 ? 's' : '') : ''}</small>`); }
function seats() { let h = `<div class="cw-h" style="margin-top:2px">Cápsula inicial · embarque ${S.board.length}/${CAP}</div><div class="cw-seats">`; for (let k = 0; k < CAP; k++) { const a = S.roster.find(x => x.id === S.board[k]); h += a ? `<div class="cw-seat f"><canvas width="124" height="148" data-a="${a.id}"></canvas><b>${esc(a.name.split(' ')[0])}</b></div>` : `<div class="cw-seat">vaga ${k + 1}</div>`; } return h + `</div>`; }
function render() {
  if (!ov) return; const body = ov.querySelector('.cw-body'), foot = ov.querySelector('.cw-foot');
  ov.querySelector('.cw-fund').textContent = money(funds());
  ov.querySelectorAll('.cw-tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  ov.querySelector('.cw-tabs').style.display = tab === 'edit' ? 'none' : '';
  ov.querySelector('.cw-top h2').textContent = tab === 'edit' ? 'Personalizar' : 'Tripulação';
  ov.querySelector('.cw-x').textContent = tab === 'edit' ? '‹' : '✕';
  foot.style.display = tab === 'edit' ? 'flex' : 'none';
  if (tab === 'hire') {
    body.innerHTML = `<p class="cw-note">Todos chegam com <b>1 habilidade</b>; as outras vêm ao subir de nível voando com eles. O <b style="color:#b8741a">Geral</b> (raro) chega com 2: uma sorteada e uma vaga aberta que você escolhe.</p>` + S.cands.map(a => `<div class="cw-card ${a.prof === 'G' ? 'cw-rare' : ''}" style="--pc:${FAM[a.prof].c}"><canvas width="172" height="208" data-a="${a.id}"></canvas><div class="cw-main"><div class="cw-name">${esc(a.name)}</div>${badge(a)}${skRow(a)}${a.xp ? `<div class="cw-note" style="margin:6px 0 0">Chega com ${a.xp} XP</div>` : ''}<div class="cw-act"><span class="cw-price">${money(a.price)}</span><button class="cw-btn pri" data-hire="${a.id}" ${funds() < a.price ? 'disabled' : ''}>Contratar</button></div></div></div>`).join('') + `<button class="cw-btn" style="width:100%" data-new="1" ${funds() < 5000 ? 'disabled' : ''}>Novos candidatos · ${money(5000)}</button>`;
  } else if (tab === 'crew') {
    body.innerHTML = seats() + S.roster.map(a => { const b = boarded(a); return `<div class="cw-card" style="--pc:${FAM[a.neutral ? 'N' : a.prof].c}"><canvas width="172" height="208" data-a="${a.id}"></canvas><div class="cw-main"><div class="cw-name">${esc(a.name)}</div>${badge(a)}${skRow(a)}${xpRow(a)}<div class="cw-act"><button class="cw-btn ${b ? '' : 'pri'}" data-board="${a.id}" ${!b && S.board.length >= CAP ? 'disabled' : ''}>${b ? 'Desembarcar' : 'Embarcar'}</button><button class="cw-btn" data-edit="${a.id}">Visual</button></div></div></div>`; }).join('') + `<button class="cw-btn cw-test" data-sim="1">TESTE · simular um voo (+60 XP para quem está embarcado)</button>`;
  } else if (tab === 'edit') {
    const a = S.roster.find(x => x.id === editId); if (!a) { tab = 'crew'; return render(); }
    const slot = (k) => `<div class="cw-h">${SLOTN[k]}</div><div class="cw-slot">` + ACS[k].map(([id, n, d, c]) => `<button class="cw-ac ${a.acs.includes(id) ? 'on' : ''}" data-ac="${id}" data-slot="${k}">${n}<small>${d}${c ? ' · ' + money(c) : ''}</small></button>`).join('') + `</div>`;
    const vis = Object.entries(VIS).map(([k, [t, l]]) => `<div class="cw-h">${t}</div><div class="cw-slot">` + l.map(([id, n, c]) => `<button class="cw-ac ${(a.vis || {})[k] === id ? 'on' : ''}" data-vis="${id}" data-vk="${k}" style="flex:1 1 22%;min-width:84px">${n}<small>${money(c)}</small></button>`).join('') + `</div>`).join('');
    body.innerHTML = `<div class="cw-prev"><canvas width="300" height="364" id="cw-pv"></canvas><div style="flex:1;min-width:0"><div class="cw-h" style="margin-top:0">Nome</div><input class="cw-in" id="cw-nm" maxlength="18" value="${esc(a.name)}" ${a.neutral ? 'disabled' : ''}>${badge(a)}<div class="cw-seg"><button data-pose="idle" class="${pv !== 'walk' ? 'on' : ''}">Parado</button><button data-pose="walk" class="${pv === 'walk' ? 'on' : ''}">Andando</button></div></div></div>
<div class="cw-h">Tipo de traje</div><div class="cw-suits">${Object.entries(SUITS).map(([k, s]) => `<button class="cw-pk ${a.suit === k ? 'on' : ''}" data-suit="${k}">${s.n}<small>${s.d}</small><small style="color:#2c6f8a">${s.b}</small></button>`).join('')}</div>
<div class="cw-h">Cor do traje</div><div class="cw-sw">${BODYC.map(c => `<button data-body="${c}" style="background:${c}" class="${a.body === c ? 'on' : ''}" aria-label="cor ${c}"></button>`).join('')}</div>
<div class="cw-h">Cor dos detalhes</div><div class="cw-sw">${ACCC.map(c => `<button data-acc="${c}" style="background:${c}" class="${a.acc === c ? 'on' : ''}" aria-label="detalhe ${c}"></button>`).join('')}</div>
<div class="cw-h" style="margin-top:20px">Acessórios funcionais</div>${slot('head')}${slot('back')}${slot('waist')}
<div class="cw-h" style="margin-top:22px">Acessórios visuais · só estética</div>${vis}
<div class="cw-h">Equipamento</div><div class="cw-sum">${sumOf(a)}</div>`;
  }
  drawAvatars();
}
function sumOf(a) { const l = [`<b>Traje ${SUITS[a.suit].n}:</b> ${SUITS[a.suit].b}`]; for (const id of a.acs) for (const k in ACS) for (const x of ACS[k]) if (x[0] === id) l.push(`<b>${x[1]}:</b> ${x[2]}`); const vs = []; let vc = 0; for (const k in VIS) { const id = (a.vis || {})[k], it = id && VIS[k][1].find(x => x[0] === id); if (it) { vs.push(it[1]); vc += it[2]; } } if (vs.length) l.push(`<b>Visual:</b> ${vs.join(', ')} <span style="color:#7a6f55">(sem efeito)</span>`); const cost = SUITS[a.suit].cost + a.acs.reduce((t, id) => t + [].concat(...Object.values(ACS)).find(x => x[0] === id)[3], 0) + vc; return l.join('<br>') + `<br><span style="color:#7a6f55">Custo do equipamento: ${money(cost)}</span>`; }
function findA(id) { return S.cands.find(x => x.id === id) || S.roster.find(x => x.id === id); }
function drawAvatars() { ov.querySelectorAll('canvas[data-a]').forEach(cv => { const a = findA(+cv.dataset.a); if (a && window.OFAstro) OFAstro.draw(cv, opts(a), 'idle', 1.1); }); drawPv(); }
function drawPv() { const cv = ov && ov.querySelector('#cw-pv'); if (!cv || !window.OFAstro) return; const a = S.roster.find(x => x.id === editId); if (a) OFAstro.draw(cv, opts(a), pv === 'walk' ? 'walk' : 'idle', (performance.now() / 1000) * (pv === 'walk' ? 1.8 : 1)); }
function loop() { if (!ov) return; if (tab === 'edit') drawPv(); anim = requestAnimationFrame(loop); }
function toast(msgs) { if (!ov || !msgs.length) return; ov.querySelectorAll('.cw-toast').forEach(x => x.remove()); const t = document.createElement('div'); t.className = 'cw-toast'; t.innerHTML = msgs.map(esc).join('<br>'); ov.appendChild(t); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 3500); }
function hire(a, extra) { if (funds() < a.price) return; ctx.save.funds -= a.price; if (ctx.persist) ctx.persist(); a.extra = extra || null; S.roster.push(a); S.cands = S.cands.filter(x => x !== a); persist(); sheet = null; tab = 'crew'; render(); }
function openSheet(a) { const rest = SK.filter(k => !a.skills.includes(k.id)); let sel = null; const sh = document.createElement('div'); sh.className = 'cw-sheet'; sh.innerHTML = `<div><h3>Astronauta Geral · escolha a vaga aberta</h3><p class="cw-note">${esc(a.name)} chega com <b>${esc(SKI[a.skills[0]].n)}</b> e uma vaga aberta. Escolha a segunda habilidade entre as outras ${rest.length}. As duas restantes dele vêm ao subir de nível.</p><div class="cw-grid">${rest.map(k => `<button class="cw-pk" data-k="${k.id}"><span style="color:${FAM[k.f].c}">●</span> ${esc(k.n)}<small>${esc(k.d)}</small></button>`).join('')}</div><div class="cw-foot" style="padding:0;border:0;background:none"><button class="cw-btn" data-cancel="1">Cancelar</button><button class="cw-btn pri" data-ok="1" disabled>Contratar · ${money(a.price)}</button></div></div>`; ov.appendChild(sh); sheet = sh;
  sh.addEventListener('click', e => { const p = e.target.closest('.cw-pk'); if (p) { sel = +p.dataset.k; sh.querySelectorAll('.cw-pk').forEach(x => x.classList.toggle('on', x === p)); sh.querySelector('[data-ok]').disabled = false; } if (e.target.closest('[data-cancel]')) { sh.remove(); sheet = null; } if (e.target.closest('[data-ok]') && sel) { sh.remove(); hire(a, sel); } }); }
function onClick(e) {
  const t = e.target.closest('button'); if (!t || sheet) return;
  if (t.classList.contains('cw-x')) { if (tab === 'edit') { tab = 'crew'; render(); } else close(); return; }
  if (t.dataset.t) { tab = t.dataset.t; render(); return; }
  if (t.dataset.hire) { const a = S.cands.find(x => x.id === +t.dataset.hire); if (a.prof === 'G') openSheet(a); else hire(a); return; }
  if (t.dataset.new) { if (funds() >= 5000) { ctx.save.funds -= 5000; if (ctx.persist) ctx.persist(); newCands(); render(); } return; }
  if (t.dataset.edit) { editId = +t.dataset.edit; tab = 'edit'; render(); return; }
  if (t.dataset.board) { const id = +t.dataset.board; if (S.board.includes(id)) S.board = S.board.filter(x => x !== id); else if (S.board.length < CAP) S.board.push(id); persist(); render(); return; }
  if (t.dataset.sim) { const msgs = []; for (const id of S.board) { const a = S.roster.find(x => x.id === id); if (a) msgs.push(...addXp(a, 60)); } persist(); render(); toast(msgs.length ? msgs : ['Voo simulado: +' + Math.round(60 * xpMul()) + ' XP para a equipe embarcada']); return; }
  const a = S.roster.find(x => x.id === editId); if (tab !== 'edit' || !a) return;
  if (t.dataset.suit) a.suit = t.dataset.suit; else if (t.dataset.body) a.body = t.dataset.body; else if (t.dataset.acc) a.acc = t.dataset.acc; else if (t.dataset.pose) pv = t.dataset.pose;
  else if (t.dataset.ac) { const id = t.dataset.ac, slotIds = ACS[t.dataset.slot].map(x => x[0]); const had = a.acs.includes(id); a.acs = a.acs.filter(x => !slotIds.includes(x)); if (!had) a.acs.push(id); }
  else if (t.dataset.vis) { a.vis = a.vis || {}; const k = t.dataset.vk; a.vis[k] = a.vis[k] === t.dataset.vis ? null : t.dataset.vis; }
  else if (t.dataset.save) { const nm = ov.querySelector('#cw-nm'); if (nm && !a.neutral && nm.value.trim()) a.name = nm.value.trim(); persist(); tab = 'crew'; render(); return; }
  persist(); const st = ov.querySelector('.cw-body').scrollTop; render(); ov.querySelector('.cw-body').scrollTop = st;
}
function open() {
  css(); load(); if (ov) return; tab = 'hire'; ov = document.createElement('div'); ov.id = 'crew-ui';
  ov.innerHTML = `<div class="cw-top"><button class="cw-x">✕</button><h2>Tripulação</h2><span class="cw-fund"></span></div><div class="cw-tabs"><button data-t="hire">Contratar</button><button data-t="crew">Equipe</button></div><div class="cw-body"></div><div class="cw-foot"><button class="cw-btn pri" data-save="1">Salvar astronauta</button></div>`;
  document.body.appendChild(ov); ov.addEventListener('click', onClick); ov.addEventListener('input', e => { if (e.target.id === 'cw-nm') { const a = S.roster.find(x => x.id === editId); if (a && !a.neutral) { a.name = e.target.value; persist(); } } }); render(); loop();
}
function close() { if (anim) cancelAnimationFrame(anim); if (ov) ov.remove(); ov = null; }
window.OFCrew = { count() { load(); return S.board.length; }, open, close, SK, FAM, profOf, candidate, addXp, CAP, mount(m, save, h) { ctx = { save, money: h.money, persist: h.persist }; const c = m.querySelector('.card'); if (!c || c.querySelector('#crew-entry')) return; const d = document.createElement('div'); d.id = 'crew-entry'; d.style.cssText = 'margin:0 0 10px'; d.innerHTML = '<button class="btn" style="padding:8px 14px;font-size:13px" data-crew="1">Tripulação</button>'; c.insertBefore(d, c.firstChild); d.querySelector('button').addEventListener('click', () => { open(); }); },
  setCtx(save, h) { ctx = { save, money: h.money, persist: h.persist }; }, state: () => S };
})();
