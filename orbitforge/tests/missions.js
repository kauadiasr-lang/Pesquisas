// Toda missão é alcançável na carreira: para cada uma, (1) orçamento de Δv por cônicas remendadas (subida + transferência + captura + pouso/volta),
// (2) o projeto de referência MAIS BARATO (família de foguetes empilhados, só peças já liberadas naquele ponto) que cumpre o Δv com margem e decola (TWR ≥ 1,2),
// (3) jogando as missões da mais barata para a mais cara, uma tentativa cada, sem contratos, o dinheiro nunca fica negativo.
// É uma prova analítica (Δv, empuxo, custo), não um voo pilotado: não prova que um jogador consegue pilotar, só que nada é impossível ou caro demais.
const fs = require('fs'), path = require('path'), www = path.join(__dirname, '../app/src/main/assets/www/');
const D = require(www + 'data.js'), S = require(www + 'sim.js'), cfg = S.buildConfig(D, []), w = S.makeWorld(cfg), B = w.bodies;
const ui = fs.readFileSync(www + 'ui.js', 'utf8');
const UNLOCK = eval('(' + ui.match(/const UNLOCK = (\{[^}]*\})/)[1] + ')'), REWARD = eval('(' + ui.match(/const REWARD = (\{[^}]*\})/)[1] + ')');
const MIS = [...ui.matchAll(/\{ id: '(m_[a-z0-9_]+)', name: '([^']*)', desc: '([^']*)'.*?chk: (.*?) \},?\n/g)].map(m => ({ id: m[1], name: m[2], desc: m[3], chk: m[4] }));
let ok = true; const check = (c, m) => { if (!c) ok = false; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const START = 40000, MARGIN = 1.15, home = B.terra, sun = B.sol, LEO = home.radius + 100000, DV_LEO = 4000; // 4000: subida medida até 100 km (tests/feasible.js)
const vc = (P, r) => Math.sqrt(P.mu / r), lowR = P => P.radius + (P.atmo && P.atmo.height || 0) + Math.max(10000, P.radius * 0.05);
const burn = (P, r, vinf) => Math.sqrt(vinf * vinf + 2 * P.mu / r) - vc(P, r); // de órbita circular r para hiperbólica com v∞ (e o inverso na captura)
const hoh = (mu, r1, r2) => { const a = (r1 + r2) / 2; return [Math.abs(Math.sqrt(mu * (2 / r1 - 1 / a)) - Math.sqrt(mu / r1)), Math.abs(Math.sqrt(mu / r2) - Math.sqrt(mu * (2 / r2 - 1 / a)))]; };
// Δv da órbita baixa da Terra até a órbita baixa do alvo (e v∞ na chegada)
function toOrbit(T) {
  if (T === home) return 0;
  if (T === sun) return burn(home, LEO, 0) + 50; // sair da esfera da Terra já é órbita do Sol
  const chain = []; for (let x = T; x && x !== sun; x = B[x.parent]) chain.unshift(x); // [planeta, (lua)]
  if (chain[0] === home) { const M = chain[1], [d1, d2] = hoh(home.mu, LEO, M.orbit.a); return d1 + burn(M, lowR(M), d2); }
  const P = chain[0], [vi1, vi2] = hoh(sun.mu, home.orbit.a, P.orbit.a), dep = burn(home, LEO, vi1);
  if (chain.length === 1) return dep + burn(P, lowR(P), vi2);
  const M = chain[1], rp = lowR(P), ae = (rp + M.orbit.a) / 2, vh = Math.sqrt(vi2 * vi2 + 2 * P.mu / rp), vpe = Math.sqrt(P.mu * (2 / rp - 1 / ae)), va = Math.sqrt(P.mu * (2 / M.orbit.a - 1 / ae));
  return dep + Math.max(0, vh - vpe) + burn(M, lowR(M), Math.abs(vc(P, M.orbit.a) - va));
}
const landDv = T => (T.atmo && T.atmo.height > 0) ? 80 : vc(T, lowR(T)) * 1.25; // com ar: paraquedas; sem ar: queima de pouso + perdas
function need(m) { const n = need0(m); n.shield = /escudo/.test(m.desc); return n; }
function need0(m) {
  const c = m.chk, g = re => (re.exec(c) || [])[1];
  if (/landedHome && S\.visited\.luna/.test(c)) { const L = B.luna; return { body: 'luna', dv: DV_LEO + toOrbit(L) + landDv(L) * 2 + burn(L, lowR(L), hoh(home.mu, LEO, L.orbit.a)[1]), land: L, back: true }; }
  let id = g(/landedOn\.(\w+)/); if (id) return { body: id, dv: DV_LEO + toOrbit(B[id]) + landDv(B[id]), land: B[id] };
  id = g(/driven \|\| \{\}\)\.(\w+)/); if (id) return { body: id, dv: DV_LEO + toOrbit(B[id]) + landDv(B[id]), land: B[id], rover: true };
  id = g(/orbited\.(\w+)/) || g(/visited\.(\w+)/); if (id) return { body: id, dv: DV_LEO + toOrbit(B[id]) };
  id = g(/hiOrb \|\| \{\}\)\.(\w+)/);
  if (id === 'terra') return { body: id, dv: DV_LEO + hoh(home.mu, LEO, home.radius + 1.6e6).reduce((a, b) => a + b, 0) };
  if (id) { const M = B[id]; return { body: id, dv: DV_LEO + toOrbit(M) + hoh(M.mu, lowR(M), M.radius + 500000).reduce((a, b) => a + b, 0) }; }
  if (/landedHome/.test(c)) return { body: 'terra', dv: DV_LEO + 100, home: true };
  return { body: 'terra', dv: DV_LEO }; // altitude, estágios, acoplamento, órbita baixa
}
// família de foguetes: estágios empilhados (de baixo para cima) + carga útil
const FAM = { U: ['eng_vac', 'tank_l'], H: ['eng_hawk', 'tank_l'], M: ['eng_big', 'tank_xl'], G: ['eng_giant', 'tank_xxl'] };
function build(stg, pay) {
  const parts = []; let y = 0; const put = (pid, h) => { const d = w.parts[pid]; parts.push({ pid, x: -d.w / 2, y, stage: 99 }); y += h != null ? h : d.h; };
  stg.forEach(([k, n], i) => { if (i) put('dec'); put(FAM[k][0]); for (let j = 0; j < n; j++) put(FAM[k][1]); });
  let side = 0; const top = parts[parts.length - 1], tw = w.parts[top.pid].w; /* lados de fixação (0.35.1): perna só prende de lado, escudo só sobre desacoplador */
  for (const p of pay) { if (p === 'leg') { parts.push({ pid: p, x: side % 2 ? -tw / 2 - 1 : tw / 2, y: top.y, stage: 99 }); side++; continue; } if (p === 'shield') put('dec'); put(p); }
  const des = { name: 'ref', parts }; S.autoStage(w, des); return des;
}
const cost = des => des.parts.reduce((a, p) => a + (w.parts[p.pid].cost || 0), 0);
function best(n, allowed) {
  const air = n.land && n.land.atmo && n.land.atmo.height > 0, pay = [];
  if (n.land && !air) pay.push('leg', 'leg');               // pernas (massa e custo contados; posição real é lateral)
  if (n.rover) pay.push('wheel_s', 'wheel_s', 'wheel_s', 'wheel_s', 'rover_cab'); // rover tripulado: cabine de comando + rodas
  if (n.shield || air || n.back) pay.push('shield');
  pay.push('pod'); if (air || n.back || n.home) pay.push('chute');
  const tops = ['U', 'H'], mids = ['M'], bots = ['G'], shapes = [];
  for (const t of tops) for (let a = 1; a <= 8; a++) { shapes.push([[t, a]]); for (const m of mids) for (let b = 1; b <= 4; b++) { shapes.push([[m, b], [t, a]]); for (const g of bots) for (let c = 1; c <= 3; c++) { shapes.push([[g, c], [m, b], [t, a]]); for (let d = 1; d <= 6; d += 1) shapes.push([[g, c], [m, b], ['U', d], [t, a]]); } } }
  let top = null;
  for (const sh of shapes) {
    const des = build(sh, pay); if (des.parts.some(p => !allowed(p.pid))) continue;
    const c = cost(des); if (top && c >= top.cost) continue;
    const rows = S.stageAnalysis(w, des); if (!rows.length) continue;
    const dv = rows.reduce((a, r) => a + r.dv, 0), last = rows[rows.length - 1];
    if (rows[0].twrSL < 1.2 || dv < n.dv * MARGIN) continue;
    if (n.land && !(n.land.atmo && n.land.atmo.height > 0)) { const gT = n.land.mu / n.land.radius ** 2; if (last.F / last.m0 < 1.5 * gT) continue; } // o último estágio precisa frear no alvo
    top = { des, cost: c, dv, shape: sh.map(s => s.join('×')).join(' + ') };
  }
  return top;
}
// joga da mais barata para a mais cara: as peças só valem se a missão que as libera já foi cumprida
const done = new Set(); let funds = START, minFunds = START, order = [], pending = MIS.slice(), stuck = false;
while (pending.length && !stuck) {
  const allowed = pid => !UNLOCK[pid] || done.has(UNLOCK[pid]);
  const opts = pending.map(m => ({ m, n: need(m) })).map(o => ({ ...o, r: best(o.n, allowed) })).filter(o => o.r).sort((a, b) => a.r.cost - b.r.cost);
  if (!opts.length) { stuck = true; break; }
  const o = opts[0]; funds -= o.r.cost; minFunds = Math.min(minFunds, funds); funds += REWARD[o.m.id] || 0; done.add(o.m.id); pending = pending.filter(m => m !== o.m);
  order.push(o); console.log('  ' + o.m.id.padEnd(16) + ' Δv ' + String(Math.round(o.n.dv)).padStart(6) + ' (ref ' + Math.round(o.r.dv) + ')  custo ' + String(o.r.cost).padStart(6) + '  saldo ' + Math.round(funds) + '  [' + o.r.shape + ']');
}
check(MIS.length === 39, 'lista de missões lida do jogo (' + MIS.length + ')');
check(!stuck, 'todas as missões têm um foguete de referência possível' + (stuck ? ': faltam ' + pending.map(m => m.id).join(', ') : ''));
check(minFunds >= 0, 'só com as recompensas das missões (sem contratos) o dinheiro nunca fica negativo (mínimo ' + Math.round(minFunds) + ')');
for (const o of order) { let okL = true; try { S.launch(S.makeWorld(cfg), o.r.des); } catch (e) { okL = false; } if (!okL) check(false, o.m.id + ': projeto de referência não passa na validação de lançamento'); }
check(true, 'cada projeto de referência passa na validação de lançamento');
process.exit(ok ? 0 : 1);
