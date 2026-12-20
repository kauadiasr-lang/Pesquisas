// Lados de fixação (0.35.1): cada peça só prende pelo lado feito para prender, como no encaixe de verdade.
// Escudo térmico: o lado reto prende em tudo; a curva só em desacoplador/porta. Antena e paraquedas: só pela base. Painel solar, aleta e perna:
// só pelo lado virado para o casco. Ponta de cone/ogiva não segura nada; bocal e lateral de motor só em desacoplador.
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg); let ok = true; const ck = (c, m) => { if (!c) ok = false; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const P = (pid, x, y, o) => Object.assign({ pid, x, y, stage: 99 }, o || {});
const join = (a, b) => { const ps = S.instParts(w, { name: 't', parts: [a, b] }); return S.joinable(ps[0], ps[1]); };
const H = cfg.parts.find(p => p.id === 'shield').h;
ck(join(P('shield', -1, 0), P('pod', -1, H)), 'cápsula em cima do escudo (lado reto) prende');
ck(!join(P('tank_s', -1, 0), P('shield', -1, 2)), 'escudo direto em cima do tanque (curva) NÃO prende');
ck(join(P('dec', -1, 0), P('shield', -1, 1)), 'escudo em cima do desacoplador prende');
ck(join(P('port', -1, 0), P('shield', -1, 1)), 'escudo em cima da porta de acoplamento prende');
ck(join(P('tank_s', -1, 0), P('shield', -1, 2, { fy: 1 })), 'escudo invertido (curva para cima) em cima do tanque: a base reta encosta e prende');
ck(!join(P('shield', -1, 0, { fy: 1 }), P('pod', -1, H)), 'escudo invertido: a cápsula em cima encosta na curva e não prende');
{ const pairs = [[P('tank_s', -1, 0), P('shield', -1, 2)], [P('dec', -1, 0), P('shield', -1, 1)], [P('tank_l', -1, 0), P('ant_w', 1, 1)], [P('tank_l', -1, 0), P('solar', 1, 1)]];
  ck(pairs.every(([a, b]) => join(a, b) === join(b, a)), 'regra simétrica (a ordem das peças não importa)'); }
ck(join(P('pod', -1, 0), P('ant_l', -1, 2)), 'antena presa pela base em cima da cápsula');
ck(!join(P('ant_l', -1, 2), P('pod', -1, 3)), 'nada prende em cima da antena');
ck(!join(P('tank_l', -1, 0), P('ant_w', 1, 1)), 'antena encostada de lado no tanque NÃO prende');
ck(join(P('tank_l', -1, 0), P('ant_w', 1, 1, { rot: 3 })), 'antena girada com a base virada para o tanque prende');
ck(join(P('tank_l', -1, 0), P('solar', 1, 1)), 'painel solar de lado, raiz no casco, prende');
ck(!join(P('tank_s', -1, 0), P('solar', -1.5, 2)), 'painel solar deitado em cima do tanque NÃO prende');
ck(join(P('eng_hawk', -1, 0), P('tank_l', -1, 1)), 'tanque em cima do motor prende');
ck(!join(P('tank_l', -1, 0), P('eng_hawk', -1, 4)), 'motor apoiado pelo bocal em cima do tanque NÃO prende');
ck(join(P('dec', -1, 0), P('eng_vac', -1, 1)), 'motor em cima do desacoplador (estágio) prende');
ck(!join(P('cone', -1, 0), P('pod', -1, 2)), 'nada prende na ponta do cone');
ck(join(P('tank_s', -1, 0), P('cone', -1, 2)), 'cone pela base prende');
ck(join(P('tank_l', -1, 0), P('fin', 1, 0)) && join(P('tank_l', -1, 0), P('fin', -2, 0)), 'aletas presas pela raiz dos dois lados');
ck(join(P('tank_l', -1, 0), P('tank_s', 1, 0)), 'tanque com tanque prende de lado (peças retas continuam prendendo em tudo)');
// no voo: o que não está preso sai como pedaço solto
{ const v = S.launch(w, { name: 'solto', parts: [P('eng_hawk', -1, 0, { stage: 0 }), P('tank_l', -1, 1), P('shield', -1, 5), P('pod', -1, 5 + H)] });
  ck(v.parts.some(p => p.def.type === 'pod') && !v.parts.some(p => p.def.type === 'tank'), 'lançamento sem desacoplador sob o escudo: a nave com a cápsula não leva o tanque (' + v.parts.map(p => p.def.id).join(',') + ')');
  const all = w.vessels.filter(x => !x.dead).length; ck(all >= 2, 'o resto vira outro pedaço (' + all + ' naves)'); }
{ const v = S.launch(S.makeWorld(cfg), { name: 'ok', parts: [P('eng_hawk', -1, 0, { stage: 0 }), P('tank_l', -1, 1), P('dec', -1, 5, { stage: 1 }), P('shield', -1, 6), P('pod', -1, 6 + H)] });
  ck(v.parts.length === 5, 'com desacoplador sob o escudo o foguete sai inteiro (' + v.parts.length + ' peças)'); }
console.log(ok ? 'OK   mounts' : 'FAIL mounts'); process.exit(ok ? 0 : 1);
