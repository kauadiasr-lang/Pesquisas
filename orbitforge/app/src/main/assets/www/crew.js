/* Orbitforge — Tripulação (PROTÓTIPO de menus): contratar, equipe e personalizar astronautas.
   Dados próprios em localStorage (orbitforge.crew.proto); só usa save.funds para pagar. O traje, os acessórios e as habilidades valem na caminhada (walker/gearOf) e no voo (skills → v.sk). */
(function () {
'use strict';
const FAM = { P: { n: 'Piloto', c: '#ec8a3a' }, E: { n: 'Engenheiro', c: '#7fd0f0' }, X: { n: 'Explorador', c: '#7bd88f' }, C: { n: 'Comandante', c: '#b78cf0' }, G: { n: 'Geral', c: '#f2d36b' }, N: { n: 'Neutro', c: '#8e98a8' } };
const CAP = 4; // vagas da primeira cápsula
const XPN = [0, 100, 300]; // XP acumulado para os níveis 1, 2 e 3
const PRICE = { P: 25000, E: 25000, X: 25000, C: 32000, G: 25000 }, VETXP = 50;
// as 15 habilidades: família principal (conta 1) e afinidade secundária (conta 0,5)
const SK = [
  { id: 1, n: 'Mão firme', f: 'P', s: 'E', d: 'Giro suave no toque e SAS 30% mais firme' },
  { id: 7, n: 'Mestre da órbita', f: 'P', s: 'X', d: 'Mapa mostra o Δv de cada estágio restante' },
  { id: 8, n: 'Acoplador', f: 'P', s: 'E', d: 'Acoplagem com alcance e tolerância +40%' },
  { id: 9, n: 'Piloto de rover', f: 'P', s: 'X', d: 'Rover sobe rampas 25% mais íngremes, −20% de energia' },
  { id: 12, n: 'Poupador', f: 'E', s: 'C', d: 'Motores gastam 10% menos combustível' },
  { id: 14, n: 'Transferência rápida', f: 'E', s: 'P', d: 'Passa combustível 2× mais rápido' },
  { id: 15, n: 'Painel solar esperto', f: 'E', s: 'X', d: 'Painéis rendem +20% de energia' },
  { id: 16, n: 'Soldador', f: 'E', s: 'C', d: 'Nave aguenta 25% mais carga lateral no ar' },
  { id: 25, n: 'Astrônomo', f: 'X', s: 'P', d: 'Mapa mostra as janelas para outros planetas' },
  { id: 28, n: 'Coletor', f: 'X', s: 'E', d: 'Carrega 2× mais amostras' },
  { id: 31, n: 'Pulmão de ferro', f: 'X', s: 'C', d: '+35% de oxigênio no traje' },
  { id: 34, n: 'Saltador', f: 'X', s: 'P', d: 'Pula 50% mais alto' },
  { id: 41, n: 'Líder', f: 'C', s: 'P', d: 'A equipe ganha experiência 25% mais rápido' },
  { id: 43, n: 'Negociador', f: 'C', s: 'E', d: 'Contratos pagam +10%' },
  { id: 48, n: 'Veterano', f: 'C', s: 'X', d: 'Já chega com 50 XP (metade do nível 2)' }];
const SKI = Object.fromEntries(SK.map(k => [k.id, k]));
// a profissão NASCE das habilidades: principal vale 1, afinidade 0,5; vence quem tem ≥ 2 e é único; senão Geral
function profOf(ids) { const v = { P: 0, E: 0, X: 0, C: 0 }; for (const i of ids) { const k = SKI[i]; v[k.f] += 1; v[k.s] += 0.5; } const o = Object.entries(v).sort((a, b) => b[1] - a[1]); return o[0][1] >= 2 && o[0][1] > o[1][1] ? o[0][0] : 'G'; }
const SUITS = { pad: { n: 'Padrão', d: 'Equilibrado, sem pontos fracos', b: 'Sem bônus', cost: 0 }, exp: { n: 'Explorador', d: 'Tanque grande para longas caminhadas', b: '+25% oxigênio · −10% velocidade', cost: 600 }, pil: { n: 'Piloto G', d: 'Faixas anti-G e visor reforçado', b: 'Aguenta +2 G sem desmaiar', cost: 800 }, tec: { n: 'Técnico', d: 'Cinto de ferramentas e luvas grossas', b: 'Conserta o traje 20% mais rápido', cost: 700 }, ter: { n: 'Térmico', d: 'Isolamento acolchoado contra calor e frio', b: 'Protege em Vulcano, Cinza, Gelo, Nevo e Titã', cost: 900 } };
const ACS = { head: [['ant', 'Antena longa', '+40% alcance do rádio da nave', 300], ['lamp', 'Lanterna', 'Ilumina a caminhada à noite', 250], ['cam', 'Câmera', 'Foto panorâmica paga em cada corpo', 400]], back: [['tank2', 'Tanque extra', '+40% oxigênio · −10% veloc.', 500], ['jet', 'Jato-pack', 'Pulo 60% mais alto', 650]], waist: [['tool', 'Ferramentas', 'Conserta o traje 25% mais rápido', 350], ['bag', 'Bolsa de amostras', '+4 amostras na bolsa', 300]] };
function gearOf(a) { const u = unlocked(a), has = k => a.acs.includes(k); return { o2Cap: (a.suit === 'exp' ? 1.25 : 1) * (has('tank2') ? 1.4 : 1) * (u.includes(31) ? 1.35 : 1), speed: (a.suit === 'exp' ? 0.9 : 1) * (has('tank2') ? 0.9 : 1), jump: (has('jet') ? 1.6 : 1) * (u.includes(34) ? 1.5 : 1), jet: has('jet'), bag: (2 + (has('bag') ? 4 : 0)) * (u.includes(28) ? 2 : 1), lamp: has('lamp'), cam: has('cam'), ant: has('ant'), repair: (a.suit === 'tec' ? 0.8 : 1) * (has('tool') ? 0.75 : 1), thermal: a.suit === 'ter', gTol: 8 + (a.suit === 'pil' ? 2 : 0) }; }
const SLOTN = { head: 'Cabeça', back: 'Costas', waist: 'Cintura' };
const VIS = { hat: ['Chapéu', [['top', 'Cartola', 300], ['cap', 'Quepe de capitão', 250], ['hard', 'Capacete de obra', 150], ['beanie', 'Gorro com pompom', 120], ['party', 'Chapéu de festa', 100], ['cowboy', 'Chapéu de vaqueiro', 200], ['viking', 'Elmo com chifres', 350], ['flower', 'Vaso com broto', 180]]], outfit: ['Roupa', [['coat', 'Jaleco de laboratório', 300], ['overall', 'Macacão de mecânico', 250], ['suit', 'Terno', 400], ['jacket', 'Jaqueta de aviador', 350]]], face: ['Rosto', [['goggles', 'Óculos de proteção', 150], ['stache', 'Bigodão', 120]]] };
const BODYC = ['#e8eaee', '#f6f7f9', '#c9d1dc', '#d3d6db', '#d9e6f2', '#cfd6f2', '#d9ecd3', '#f3d9d4'];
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
function load() { try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; } if (S && Array.isArray(S.roster)) for (const a of S.roster.concat(S.cands || [])) { if (a.body === '#f7eedd') a.body = '#e8eaee'; const v = a.vis || {}, nv = {}; if (v.face === 'glasses') v.face = 'goggles'; for (const k in VIS) if (v[k] && VIS[k][1].some(x => x[0] === v[k])) nv[k] = v[k]; a.vis = nv; } if (!S || !Array.isArray(S.roster)) S = { roster: [neutro()], board: [0], seed: 1001, cands: [] }; if (!S.cands.length) newCands(); }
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
// ---- CSS ---- (hangar: sem cartões; texto solto, linhas finas e uma cena desenhada)
function css() { if (document.getElementById('crew-css')) return; const st = document.createElement('style'); st.id = 'crew-css'; st.textContent = `
#crew-ui{position:fixed;inset:0;z-index:40;background-color:#070b14;display:flex;flex-direction:column;color:#f2f6fb;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;touch-action:pan-y;max-width:520px;margin:0 auto}
#crew-ui *{box-sizing:border-box}
#crew-ui button{font-family:inherit;-webkit-tap-highlight-color:transparent}
.cw-top{display:flex;align-items:center;padding:calc(env(safe-area-inset-top) + 6px) 4px 0 4px;height:calc(env(safe-area-inset-top) + 50px);position:relative;z-index:2;background:#0a0f1b}
.cw-x{width:48px;height:44px;border:0;background:none;color:#f2f6fb;font:300 26px system-ui}
.cw-top h2{margin:0;font:500 12px system-ui;letter-spacing:.2em;text-transform:uppercase;flex:1;color:rgba(235,243,255,.78)}
.cw-fund{font:500 14px system-ui;padding-right:14px;color:#f2f6fb}
.cw-tabs{display:flex;background:#0a0f1b;border-bottom:1px solid #1d2740;position:relative;z-index:2}
.cw-tabs button{flex:1;background:none;border:0;border-bottom:2px solid transparent;color:rgba(235,243,255,.5);padding:11px 2px 10px;font:600 11px system-ui;letter-spacing:.16em;text-transform:uppercase}
.cw-tabs button.on{color:#fff;border-color:#8cc4ff}
.cw-rec{display:grid;grid-template-columns:1fr 1fr;gap:6px 14px;margin-top:6px}.cw-rec span{display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #1d2740;padding:3px 0}.cw-rec small{font:500 11px system-ui;color:rgba(235,243,255,.55)}.cw-rec b{font:600 13px system-ui;color:#f2f6fb}
.cw-scene{flex:none;position:relative;height:262px;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;scrollbar-width:none;background:#0c1220}
.cw-scene::-webkit-scrollbar{display:none}
.cw-scene canvas{position:static!important;display:block;height:262px!important;width:auto!important}
.cw-info{flex:1;overflow:auto;padding:16px 20px 20px;-webkit-overflow-scrolling:touch;border-top:1px solid #1d2740}
.cw-hd{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.cw-name{font:300 28px/1.1 system-ui;letter-spacing:.005em}
.cw-pf{display:inline-flex;align-items:center;gap:6px;font:600 11px system-ui;letter-spacing:.16em;text-transform:uppercase;color:rgba(235,243,255,.78)}
.cw-aff{font:400 12px system-ui;color:rgba(235,243,255,.5)}
.cw-ln{height:1px;background:#1d2740;margin:12px 0}
.cw-sr{display:flex;align-items:flex-start;gap:12px;padding:9px 0;border-bottom:1px solid #141c2e}
.cw-sr:last-of-type{border-bottom:0}
.cw-sr svg{flex:none;width:16px;height:16px;margin-top:2px}
.cw-sn{flex:1;min-width:0;font:500 16px/1.25 system-ui}
.cw-sn em{display:block;margin-top:2px;font:400 13px/1.35 system-ui;font-style:normal;color:rgba(235,243,255,.6)}
.cw-sl{font:600 10.5px system-ui;letter-spacing:.14em;text-transform:uppercase;color:rgba(235,243,255,.45);margin-top:3px}
.cw-sr.lk .cw-sn{color:rgba(235,243,255,.42);font-weight:400}
.cw-sr.op .cw-sn{color:#cfe4ff}
.cw-xp{margin-top:14px}.cw-xp .b{height:3px;background:#1d2740}.cw-xp .b i{display:block;height:100%;background:#8cc4ff}.cw-xp small{display:flex;justify-content:space-between;margin-top:7px;font:500 12px system-ui;color:rgba(235,243,255,.6)}
.cw-lbl{margin:22px 0 4px;font:600 11px system-ui;letter-spacing:.18em;text-transform:uppercase;color:rgba(235,243,255,.5)}
.cw-note{font:400 14px/1.5 system-ui;color:rgba(235,243,255,.62);margin:0 0 4px}
.cw-note b{font-weight:500;color:#f2f6fb}
.cw-lnk{background:none;border:0;padding:12px 0;color:#cfe4ff;font:600 11px system-ui;letter-spacing:.14em;text-transform:uppercase;text-align:left}
.cw-lnk[disabled]{opacity:.4}
.cw-bar{flex:none;display:flex;align-items:center;gap:14px;padding:12px 20px calc(env(safe-area-inset-bottom) + 14px);background:#0a0f1b;border-top:1px solid #1d2740}
.cw-bar .cw-pr{flex:1;font:300 24px system-ui}
.cw-bar .cw-pr small{display:block;font:600 10px system-ui;letter-spacing:.16em;color:rgba(235,243,255,.5);text-transform:uppercase;margin-bottom:1px}
.cw-btn{min-height:48px;padding:0 24px;border:1px solid rgba(255,255,255,.3);border-radius:2px;background:none;color:#f2f6fb;font:700 12px system-ui;letter-spacing:.14em;text-transform:uppercase}
.cw-btn.pri{background:#f4f8ff;border-color:#f4f8ff;color:#0b1830}
.cw-btn[disabled]{opacity:.35}
.cw-btn:active{opacity:.8}
.cw-row{display:flex;align-items:center;gap:12px;width:100%;padding:12px 0;background:none;border:0;border-bottom:1px solid #141c2e;color:#f2f6fb;text-align:left}
.cw-row .m{width:16px;height:16px;border-radius:50%;border:1.5px solid rgba(255,255,255,.4);flex:none;position:relative}
.cw-row.on .m{border-color:#8cc4ff}.cw-row.on .m::after{content:"";position:absolute;inset:3px;border-radius:50%;background:#8cc4ff}
.cw-row .t{flex:1;min-width:0;font:500 15px/1.25 system-ui}
.cw-row .t em{display:block;margin-top:2px;font:400 12.5px/1.35 system-ui;font-style:normal;color:rgba(235,243,255,.58)}
.cw-row .p{font:500 13px system-ui;color:rgba(235,243,255,.6);flex:none}
.cw-row.on .t{color:#fff}
.cw-in{width:100%;border:0;border-bottom:1px solid rgba(255,255,255,.3);background:none;color:#fff;font:300 26px system-ui;padding:6px 0;border-radius:0;user-select:text;-webkit-user-select:text}
.cw-in:disabled{opacity:.6}
.cw-seg{display:flex;gap:18px;margin-top:10px}
.cw-seg button{background:none;border:0;border-bottom:2px solid transparent;padding:6px 0;color:rgba(235,243,255,.5);font:600 11px system-ui;letter-spacing:.14em;text-transform:uppercase}
.cw-seg button.on{color:#fff;border-color:#8cc4ff}
.cw-sw{display:flex;gap:12px;flex-wrap:wrap;padding:8px 0}
.cw-sw button{width:34px;height:34px;border-radius:50%;border:1px solid rgba(255,255,255,.35);padding:0}
.cw-sw button.on{outline:2px solid #8cc4ff;outline-offset:3px}
.cw-sum{font:400 14px/1.7 system-ui;color:rgba(235,243,255,.78);padding-top:6px}.cw-sum b{font-weight:500;color:#f2f6fb}
.cw-lay{position:absolute;inset:0;z-index:5;background:#070b14;display:flex;flex-direction:column}
.cw-lay .cw-info{border-top:0;padding-top:calc(env(safe-area-inset-top) + 18px)}
.cw-lay h3{margin:0 0 6px;font:300 26px/1.15 system-ui}
.cw-toast{position:absolute;left:20px;right:20px;bottom:calc(env(safe-area-inset-bottom) + 86px);padding:12px 16px;background:#f4f8ff;color:#0b1830;font:500 14px/1.35 system-ui;z-index:6;border-radius:2px}
`; document.head.appendChild(st); }
// ---- telas ----
let ov = null, tab = 'hire', editId = null, lay = null, anim = null, pv = null, toastT = null, sel = { hire: null, crew: null }, curT = 0;
const boarded = a => S.board.includes(a.id);
const GL = { P: '<path d="M8 2l6 11H2z"/>', E: '<path d="M8 1.5l5.5 3.2v6.6L8 14.5l-5.5-3.2V4.7z"/>', X: '<path d="M8 1l6.5 7L8 15 1.5 8z"/>', C: '<path d="M8 1.2l1.9 4.2 4.6.5-3.4 3.1 1 4.5L8 11.2l-4.1 2.3 1-4.5L1.5 5.9l4.6-.5z"/>', G: '<path d="M8 1.5l5 3v7l-5 3-5-3v-7z"/><path d="M8 5v6M5 6.5l6 3M11 6.5l-6 3" stroke="#070b14" stroke-width="1.2" fill="none"/>', N: '<circle cx="8" cy="8" r="5.5"/>' };
const glyph = (f, lock) => lock ? `<svg viewBox="0 0 16 16" fill="none" stroke="rgba(235,243,255,.42)" stroke-width="1.4"><rect x="3.5" y="7.2" width="9" height="6.8"/><path d="M5.5 7.2V5a2.5 2.5 0 015 0v2.2"/></svg>` : `<svg viewBox="0 0 16 16" fill="${FAM[f].c}">${GL[f]}</svg>`;
function skills(a) {
  if (a.neutral) return `<div class="cw-sr lk"><svg viewBox="0 0 16 16" fill="none" stroke="rgba(235,243,255,.42)" stroke-width="1.4"><circle cx="8" cy="8" r="5.5"/></svg><div class="cw-sn">Sem habilidades<em>Não ganha experiência nem sobe de nível.</em></div></div>`;
  let h = ''; a.skills.forEach((i, n) => { const k = SKI[i], on = n < a.lv; h += `<div class="cw-sr ${on ? '' : 'lk'}">${glyph(k.f, !on)}<div class="cw-sn">${esc(k.n)}${on ? `<em>${esc(k.d)}</em>` : ''}</div>${on ? '' : `<span class="cw-sl">nível ${n + 1}</span>`}</div>`; });
  if (a.prof === 'G') h += a.extra ? `<div class="cw-sr">${glyph(SKI[a.extra].f)}<div class="cw-sn">${esc(SKI[a.extra].n)}<em>${esc(SKI[a.extra].d)}</em></div><span class="cw-sl">vaga aberta</span></div>` : `<div class="cw-sr op"><svg viewBox="0 0 16 16" fill="none" stroke="#8cc4ff" stroke-width="1.4" stroke-dasharray="2.4 2"><circle cx="8" cy="8" r="5.5"/></svg><div class="cw-sn">Vaga aberta<em>Você escolhe a habilidade ao contratar.</em></div></div>`;
  return h;
}
function xpRow(a) { if (a.neutral) return ''; const lo = XPN[a.lv - 1], hi = XPN[a.lv] != null ? XPN[a.lv] : null, pct = hi ? Math.min(100, (a.xp - lo) / (hi - lo) * 100) : 100; return `<div class="cw-xp"><div class="b"><i style="width:${pct}%"></i></div><small><span>Nível ${a.lv}${a.lv >= 3 ? ' · máximo' : ''}</span><span>${a.xp} XP${hi ? ' / ' + hi : ''}</span></small></div>`; }
const BODYN = { luna: 'Luna', mira: 'Mira', nix: 'Nix', eos: 'Eos', vulc: 'Vulcano', rusta: 'Rusta', foba: 'Foba', dimo: 'Dimo', cinza: 'Cinza', gelo: 'Gelo', titan: 'Titã', nevo: 'Nevo', terra: 'Terra' };
const mfmt = m => m >= 1000 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(m) + ' m';
function recRow(a) { const r = a.rec; if (!r || !(r.evas || r.walk)) return a.neutral ? '' : `<p class="cw-note" style="margin-top:12px">Recordes: ainda não saiu da nave.</p>`; const L = [['Caminhadas', r.evas || 0], ['Andou', mfmt(r.walk || 0)], ['Mais longe da nave', mfmt(r.far || 0)], ['Pulo mais alto', (r.jump || 0).toFixed(1).replace('.', ',') + ' m'], ['Maior queda', (r.fall || 0).toFixed(1).replace('.', ',') + ' m'], ['Amostras', r.samples || 0], ['Bandeiras', r.flags || 0], ['Fotos', r.photos || 0]]; const bs = (r.bodies || []).map(b => BODYN[b] || b).join(', ');
  return `<div class="cw-lbl" style="margin-top:16px">Recordes pessoais</div><div class="cw-rec">${L.map(([k, v]) => `<span><small>${k}</small><b>${v}</b></span>`).join('')}</div>` + (bs ? `<p class="cw-note" style="margin-top:6px">Pisou em: ${esc(bs)}</p>` : ''); }
function head(a) { const f = a.neutral ? 'N' : a.prof; let aff = ''; if (!a.neutral && a.prof !== 'G') { const n = a.skills.filter(i => SKI[i].f === a.prof).length, m = a.skills.filter(i => SKI[i].f !== a.prof && SKI[i].s === a.prof).length; aff = `<span class="cw-aff">${n}/3 da área${m ? ' + ' + m + ' afim' + (m > 1 ? 's' : '') : ''}</span>`; } return `<div class="cw-hd"><span class="cw-name">${esc(a.name)}</span></div><div class="cw-hd" style="margin-top:8px"><span class="cw-pf"><svg viewBox="0 0 16 16" width="12" height="12" fill="${FAM[f].c}">${GL[f]}</svg>${FAM[f].n}</span>${aff}</div>`; }
// ---- cena do hangar ----
const FW = 130, SH = 262, FLOOR = 212;
let tmp = null;
function figs() { return tab === 'hire' ? S.cands : tab === 'crew' ? S.roster : tab === 'mem' ? (S.memorial || []) : S.roster.filter(x => x.id === editId); }
function drawScene(t) {
  const cv = ov && ov.querySelector('#cw-sc'); if (!cv) return; const list = figs(), vw = ov.querySelector('.cw-scene').clientWidth || 390, one = tab === 'edit', W = one ? vw : Math.max(vw, list.length * FW + 30), dpr = 2;
  if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = SH * dpr; cv.style.width = W + 'px'; }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, SH);
  c.fillStyle = '#0c1220'; c.fillRect(0, 0, W, FLOOR); // parede
  c.strokeStyle = '#141c2f'; c.lineWidth = 1; for (let x = 0; x < W + FW; x += FW * 2) { c.beginPath(); c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, FLOOR); c.stroke(); }
  c.fillStyle = '#04070d'; c.fillRect(0, 22, W, 54); // janela comprida
  for (let i = 0; i < Math.ceil(W / 18); i++) { const sx = (i * 97 + 31) % W, sy = 26 + ((i * 53) % 46); c.fillStyle = i % 5 ? 'rgba(255,255,255,.55)' : '#fff'; c.fillRect(sx, sy, 1.4, 1.4); }
  c.save(); c.beginPath(); c.rect(0, 22, W, 54); c.clip(); c.fillStyle = '#1d4f7a'; c.beginPath(); c.arc(W * 0.72, 150, 100, 0, 7); c.fill(); c.fillStyle = '#2d7a6a'; c.beginPath(); c.arc(W * 0.72 - 34, 122, 22, 0, 7); c.fill(); c.restore();
  c.strokeStyle = '#26324d'; c.lineWidth = 3; c.strokeRect(0, 22, W, 54); c.fillStyle = '#26324d'; for (let x = 0; x < W; x += FW * 2) c.fillRect(x - 1.5, 22, 3, 54);
  c.fillStyle = '#10182a'; c.fillRect(0, FLOOR - 7, W, 7); // rodapé
  c.fillStyle = '#18213a'; c.fillRect(0, FLOOR, W, SH - FLOOR); c.fillStyle = '#222d49'; c.fillRect(0, FLOOR, W, 2);
  c.strokeStyle = '#1f2a45'; for (let x = 0; x < W + FW; x += FW) { c.beginPath(); c.moveTo(x, FLOOR + 2); c.lineTo(x - 26, SH); c.stroke(); }
  if (!tmp) { tmp = document.createElement('canvas'); tmp.width = 300; tmp.height = 400; }
  list.forEach((a, i) => {
    const cx = one ? vw / 2 : 15 + FW / 2 + i * FW, on = one || sel[tab] === a.id, hh = (one ? 214 : 184) * 400 / 360, ww = hh * 300 / 400 /* tela 300x400: sobra em cima para chapéus altos sem encolher o boneco */, fy = one ? FLOOR + 30 : FLOOR + 22;
    c.fillStyle = on ? '#33456b' : '#121a2e'; c.beginPath(); c.ellipse(cx, fy - 2, one ? 70 : 48, one ? 11 : 9, 0, 0, 7); c.fill();
    if (window.OFAstro) { const wk = one && pv === 'walk', jp = one && pv === 'jump'; OFAstro.draw(tmp, opts(a), wk ? 'walk' : jp ? 'jump' : 'idle', wk ? t * 1.8 : t + i * 0.7); c.globalAlpha = on ? 1 : 0.8; if (tab === 'mem') { c.filter = 'grayscale(1) brightness(.8)'; c.globalAlpha = on ? 0.9 : 0.55; } c.drawImage(tmp, cx - ww / 2, fy - hh * 0.93 - 2, ww, hh); c.filter = 'none'; c.globalAlpha = 1; } /* memorial: em tons de cinza */
    if (!one) { c.textAlign = 'center'; c.font = (on ? '600 ' : '500 ') + '10.5px system-ui'; c.fillStyle = on ? '#fff' : 'rgba(235,243,255,.5)'; c.fillText(a.name.split(' ')[0].toUpperCase().split('').join(' '), cx, SH - 12); if (tab === 'crew' && boarded(a)) { c.fillStyle = '#8cc4ff'; c.beginPath(); c.moveTo(cx - 4, SH - 36); c.lineTo(cx + 4, SH - 36); c.lineTo(cx, SH - 29); c.fill(); } }
  });
}
function render() {
  if (!ov) return; const info = ov.querySelector('.cw-info'), bar = ov.querySelector('.cw-bar');
  ov.querySelectorAll('.cw-tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  ov.querySelector('.cw-tabs').style.display = tab === 'edit' ? 'none' : '';
  ov.querySelector('.cw-top h2').textContent = tab === 'edit' ? 'Personalizar' : 'Tripulação';
  ov.querySelector('.cw-x').textContent = tab === 'edit' ? '‹' : '✕'; ov.querySelector('.cw-fund').textContent = money(funds());
  const list = figs(); if (tab !== 'edit') { if (!list.some(x => x.id === sel[tab])) sel[tab] = list.length ? list[0].id : null; }
  ov.querySelector('.cw-scene').style.height = (tab === 'edit' ? 300 : SH) + 'px';
  const a = tab === 'edit' ? S.roster.find(x => x.id === editId) : list.find(x => x.id === sel[tab]);
  if (tab === 'edit' && !a) { tab = 'crew'; return render(); }
  if (tab === 'hire') {
    info.innerHTML = a ? head(a) + `<div class="cw-ln"></div>` + skills(a) + (a.xp ? `<p class="cw-note" style="margin-top:8px">Chega com ${a.xp} XP.</p>` : '') + (a.prof === 'G' ? `<p class="cw-note" style="margin-top:10px"><b>Geral</b> é raro: chega com 2 habilidades, uma sorteada e uma vaga aberta que você escolhe.</p>` : `<p class="cw-note" style="margin-top:10px">Chega com 1 habilidade; as outras vêm ao subir de nível voando com ele.</p>`) + `<button class="cw-lnk" data-new="1" ${funds() < 5000 ? 'disabled' : ''} style="margin-top:8px">Novos candidatos · ${money(5000)}</button>` : '';
    bar.innerHTML = a ? `<div class="cw-pr"><small>Contratação</small>${money(a.price)}</div><button class="cw-btn pri" data-hire="${a.id}" ${funds() < a.price ? 'disabled' : ''}>Contratar</button>` : '';
  } else if (tab === 'mem') {
    info.innerHTML = a ? `<div class="cw-hd"><span class="cw-name">${esc(a.name)}</span></div><p class="cw-note" style="margin-top:6px">${esc(FAM[a.prof] ? FAM[a.prof].n : '')} · nível ${a.lv || 1}</p><div class="cw-ln"></div><p class="cw-note">Morreu ${esc(a.cause || 'na caminhada')}${a.bodyName ? ' em ' + esc(a.bodyName) : ''} · ${esc(a.date || '')}</p>` + recRow(a) : `<p class="cw-note">Nenhum astronauta perdido. Que continue assim.</p>`;
    bar.innerHTML = '';
  } else if (tab === 'crew') {
    info.innerHTML = `<p class="cw-note" style="margin-bottom:12px">Cápsula inicial · embarque <b>${S.board.length}/${CAP}</b></p>` + (a ? head(a) + `<div class="cw-ln"></div>` + skills(a) + xpRow(a) + recRow(a) : '') + `<button class="cw-lnk" data-sim="1" style="margin-top:14px;color:rgba(235,243,255,.55)">Teste · simular um voo (+60 XP para quem está embarcado)</button>`;
    const b = a && boarded(a); bar.innerHTML = a ? `<button class="cw-btn" data-edit="${a.id}">Visual</button><span style="flex:1"></span><button class="cw-btn pri" data-board="${a.id}" ${!b && S.board.length >= CAP ? 'disabled' : ''}>${b ? 'Desembarcar' : 'Embarcar'}</button>` : '';
  } else {
    const slot = k => `<div class="cw-lbl">${SLOTN[k]}</div>` + ACS[k].map(([id, n, d, c]) => `<button class="cw-row ${a.acs.includes(id) ? 'on' : ''}" data-ac="${id}" data-slot="${k}"><i class="m"></i><span class="t">${n}<em>${d}</em></span>${c ? `<span class="p">${money(c)}</span>` : ''}</button>`).join('');
    const vis = Object.entries(VIS).map(([k, [t, l]]) => `<div class="cw-lbl">${t}</div>` + l.map(([id, n, c]) => `<button class="cw-row ${(a.vis || {})[k] === id ? 'on' : ''}" data-vis="${id}" data-vk="${k}"><i class="m"></i><span class="t">${n}</span><span class="p">${money(c)}</span></button>`).join('')).join('');
    info.innerHTML = `<input class="cw-in" id="cw-nm" maxlength="18" value="${esc(a.name)}" ${a.neutral ? 'disabled' : ''} aria-label="Nome">${head(a).replace(/<div class="cw-hd"><span class="cw-name">.*?<\/span><\/div>/, '')}
<div class="cw-seg"><button data-pose="idle" class="${pv !== 'walk' && pv !== 'jump' ? 'on' : ''}">Parado</button><button data-pose="walk" class="${pv === 'walk' ? 'on' : ''}">Andando</button><button data-pose="jump" class="${pv === 'jump' ? 'on' : ''}">Pulando</button></div>
<div class="cw-lbl">Tipo de traje</div>${Object.entries(SUITS).map(([k, s]) => `<button class="cw-row ${a.suit === k ? 'on' : ''}" data-suit="${k}"><i class="m"></i><span class="t">${s.n}<em>${s.d} · ${s.b}</em></span></button>`).join('')}
<div class="cw-lbl">Cor do traje</div><div class="cw-sw">${BODYC.map(c => `<button data-body="${c}" style="background:${c}" class="${a.body === c ? 'on' : ''}" aria-label="cor ${c}"></button>`).join('')}</div>
<div class="cw-lbl">Cor dos detalhes</div><div class="cw-sw">${ACCC.map(c => `<button data-acc="${c}" style="background:${c}" class="${a.acc === c ? 'on' : ''}" aria-label="detalhe ${c}"></button>`).join('')}</div>
<div class="cw-lbl" style="margin-top:28px;color:#cfe4ff">Acessórios funcionais</div>${slot('head')}${slot('back')}${slot('waist')}
<div class="cw-lbl" style="margin-top:28px;color:#cfe4ff">Visual · chapéu, roupa e rosto juntos (só estética)</div>${vis}
<div class="cw-lbl" style="margin-top:28px">Equipamento</div><div class="cw-sum">${sumOf(a)}</div>`;
    bar.innerHTML = `<button class="cw-btn pri" data-save="1" style="flex:1">Salvar astronauta</button>`;
  }
  drawScene(curT);
  if (tab !== 'edit') { const sc = ov.querySelector('.cw-scene'), i = list.findIndex(x => x.id === sel[tab]), x0 = 15 + i * FW; if (i >= 0 && (x0 < sc.scrollLeft || x0 + FW > sc.scrollLeft + sc.clientWidth)) sc.scrollLeft = Math.max(0, x0 - (sc.clientWidth - FW) / 2); }
}
function sumOf(a) { const l = [`<b>Traje ${SUITS[a.suit].n}:</b> ${SUITS[a.suit].b}`]; for (const id of a.acs) for (const k in ACS) for (const x of ACS[k]) if (x[0] === id) l.push(`<b>${x[1]}:</b> ${x[2]}`); const vs = []; let vc = 0; for (const k in VIS) { const id = (a.vis || {})[k], it = id && VIS[k][1].find(x => x[0] === id); if (it) { vs.push(it[1]); vc += it[2]; } } if (vs.length) l.push(`<b>Visual:</b> ${vs.join(', ')} (sem efeito)`); const cost = SUITS[a.suit].cost + a.acs.reduce((t, id) => t + [].concat(...Object.values(ACS)).find(x => x[0] === id)[3], 0) + vc; return l.join('<br>') + `<br><span style="color:rgba(235,243,255,.5)">Custo do equipamento: ${money(cost)}</span>`; }
function loop(now) { if (!ov) return; curT = (now || 0) / 1000; if (tab === 'edit' || ((now || 0) | 0) % 2 === 0) drawScene(curT); anim = requestAnimationFrame(loop); }
function toast(msgs) { if (!ov || !msgs.length) return; ov.querySelectorAll('.cw-toast').forEach(x => x.remove()); const t = document.createElement('div'); t.className = 'cw-toast'; t.innerHTML = msgs.map(esc).join('<br>'); ov.appendChild(t); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 3500); }
function hire(a, extra) { if (funds() < a.price) return; ctx.save.funds -= a.price; if (ctx.persist) ctx.persist(); a.extra = extra || null; S.roster.push(a); S.cands = S.cands.filter(x => x !== a); persist(); closeLay(); tab = 'crew'; sel.crew = a.id; render(); }
function closeLay() { if (lay) lay.remove(); lay = null; }
function openSheet(a) { const rest = SK.filter(k => !a.skills.includes(k.id)); let pick = null; lay = document.createElement('div'); lay.className = 'cw-lay'; lay.innerHTML = `<div class="cw-info"><h3>Escolha a vaga aberta</h3><p class="cw-note">${esc(a.name)} chega com <b>${esc(SKI[a.skills[0]].n)}</b>. Escolha a segunda habilidade entre as outras ${rest.length}; as duas restantes vêm ao subir de nível.</p><div style="margin-top:10px">${rest.map(k => `<button class="cw-row" data-k="${k.id}"><i class="m"></i><span class="t">${esc(k.n)}<em>${esc(k.d)}</em></span><svg viewBox="0 0 16 16" width="14" height="14" fill="${FAM[k.f].c}">${GL[k.f]}</svg></button>`).join('')}</div></div><div class="cw-bar"><button class="cw-btn" data-cancel="1">Cancelar</button><span style="flex:1"></span><button class="cw-btn pri" data-ok="1" disabled>Contratar · ${money(a.price)}</button></div>`; ov.appendChild(lay);
  lay.addEventListener('click', e => { const p = e.target.closest('.cw-row'); if (p) { pick = +p.dataset.k; lay.querySelectorAll('.cw-row').forEach(x => x.classList.toggle('on', x === p)); lay.querySelector('[data-ok]').disabled = false; } if (e.target.closest('[data-cancel]')) closeLay(); if (e.target.closest('[data-ok]') && pick) { const x = pick; closeLay(); hire(a, x); } }); }
function onClick(e) {
  if (lay) return; const sc = e.target.closest('.cw-scene'); if (sc && tab !== 'edit') { const r = sc.getBoundingClientRect(), x = e.clientX - r.left + sc.scrollLeft, i = Math.floor((x - 15) / FW), l = figs(); if (l[i]) { sel[tab] = l[i].id; render(); } return; }
  const t = e.target.closest('button'); if (!t) return;
  if (t.classList.contains('cw-x')) { if (tab === 'edit') { tab = 'crew'; render(); } else close(); return; }
  if (t.dataset.t) { tab = t.dataset.t; render(); return; }
  if (t.dataset.hire) { const a = S.cands.find(x => x.id === +t.dataset.hire); if (a.prof === 'G') openSheet(a); else hire(a); return; }
  if (t.dataset.new) { if (funds() >= 5000) { ctx.save.funds -= 5000; if (ctx.persist) ctx.persist(); newCands(); sel.hire = null; render(); } return; }
  if (t.dataset.edit) { editId = +t.dataset.edit; tab = 'edit'; render(); return; }
  if (t.dataset.board) { const id = +t.dataset.board; if (S.board.includes(id)) S.board = S.board.filter(x => x !== id); else if (S.board.length < CAP) S.board.push(id); persist(); render(); return; }
  if (t.dataset.sim) { const msgs = []; for (const id of S.board) { const a = S.roster.find(x => x.id === id); if (a) msgs.push(...addXp(a, 60)); } persist(); render(); toast(msgs.length ? msgs : ['Voo simulado: +' + Math.round(60 * xpMul()) + ' XP para a equipe embarcada']); return; }
  const a = S.roster.find(x => x.id === editId); if (tab !== 'edit' || !a) return;
  const row = t.closest('.cw-row') || t;
  if (t.dataset.suit) a.suit = t.dataset.suit; else if (t.dataset.body) a.body = t.dataset.body; else if (t.dataset.acc) a.acc = t.dataset.acc; else if (t.dataset.pose) pv = t.dataset.pose;
  else if (t.dataset.ac) { const id = t.dataset.ac, slotIds = ACS[t.dataset.slot].map(x => x[0]); const had = a.acs.includes(id); a.acs = a.acs.filter(x => !slotIds.includes(x)); if (!had) a.acs.push(id); }
  else if (t.dataset.vis) { a.vis = a.vis || {}; const k = t.dataset.vk; a.vis[k] = a.vis[k] === t.dataset.vis ? null : t.dataset.vis; }
  else if (t.dataset.save) { const nm = ov.querySelector('#cw-nm'); if (nm && !a.neutral && nm.value.trim()) a.name = nm.value.trim(); persist(); tab = 'crew'; sel.crew = a.id; render(); return; }
  persist(); const st = ov.querySelector('.cw-info').scrollTop; render(); ov.querySelector('.cw-info').scrollTop = st;
}
function open() {
  css(); load(); if (ov) return; tab = 'hire'; ov = document.createElement('div'); ov.id = 'crew-ui';
  ov.innerHTML = `<div class="cw-top"><button class="cw-x">✕</button><h2>Tripulação</h2><span class="cw-fund"></span></div><div class="cw-tabs"><button data-t="hire">Contratar</button><button data-t="crew">Equipe</button><button data-t="mem">Memorial</button></div><div class="cw-scene"><canvas id="cw-sc"></canvas></div><div class="cw-info"></div><div class="cw-bar"></div>`;
  document.body.appendChild(ov); ov.addEventListener('click', onClick); ov.addEventListener('input', e => { if (e.target.id === 'cw-nm') { const a = S.roster.find(x => x.id === editId); if (a && !a.neutral) { a.name = e.target.value; persist(); } } }); render(); anim = requestAnimationFrame(loop);
}
function close() { if (anim) cancelAnimationFrame(anim); if (ov) ov.remove(); ov = null; }
window.OFCrew = { count() { load(); return S.board.length; }, /** astronauta que saiu da nave morreu: sai da tripulação e do elenco; devolve o nome */ lose(info) { load(); const id = S.board[0]; if (id == null) return null; const a = S.roster.find(x => x.id === id); S.board = S.board.filter(x => x !== id); S.roster = S.roster.filter(x => x.id !== id); if (a && !a.neutral) { info = info || {}; S.memorial = Array.isArray(S.memorial) ? S.memorial : []; S.memorial.unshift({ id: a.id, name: a.name, prof: a.prof, lv: a.lv, cause: info.cause || 'na caminhada', bodyName: info.bodyName || BODYN[info.body] || '', date: new Date().toISOString().slice(0, 10), rec: a.rec || null, body: a.body, acc: a.acc, suit: a.suit, acs: a.acs, vis: a.vis || {} }); S.memorial = S.memorial.slice(0, 60); } persist(); return a ? a.name : null; },
  /** astronauta que sai da nave (o 1º embarcado) e o efeito real do traje, dos acessórios e das habilidades na caminhada */ walker() { load(); const a = S.roster.find(x => x.id === S.board[0]); if (!a) return null; return { a, name: a.name, opts: opts(a), gear: gearOf(a) }; },
  /** altera o astronauta que está fora da nave e grava */ update(fn) { load(); const a = S.roster.find(x => x.id === S.board[0]); if (a) { fn(a); persist(); } },
  /** habilidades liberadas de quem está embarcado: { id: nome } */ skills() { load(); const o = {}; for (const id of S.board) { const a = S.roster.find(x => x.id === id); if (a && !a.neutral) for (const k of unlocked(a)) if (SKI[k]) o[k] = SKI[k].n; } return o; },
  /** XP de voo para todos os embarcados (Líder: +25%); devolve as mensagens de nível */ flightXp(n) { load(); const out = []; for (const id of S.board) { const a = S.roster.find(x => x.id === id); if (a) out.push(...addXp(a, n)); } persist(); return out; },
  /** algum embarcado leva o acessório k (ex.: 'ant' aumenta o rádio da nave) */ anyAcc(k) { load(); return S.board.some(id => { const a = S.roster.find(x => x.id === id); return a && a.acs.includes(k); }); }, gearOf, SUITS, ACS, open, close, SK, FAM, profOf, candidate, addXp, CAP, mount(m, save, h) { ctx = { save, money: h.money, persist: h.persist }; const c = m.querySelector('.card'); if (!c || c.querySelector('#crew-entry')) return; const d = document.createElement('div'); d.id = 'crew-entry'; d.style.cssText = 'margin:0 0 10px'; d.innerHTML = '<button class="btn" style="padding:8px 14px;font-size:13px" data-crew="1">Tripulação</button>'; c.insertBefore(d, c.firstChild); d.querySelector('button').addEventListener('click', () => { open(); }); },
  setCtx(save, h) { ctx = { save, money: h.money, persist: h.persist }; }, state: () => S };
})();
