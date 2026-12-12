// Carenagem (base + ponta envolvem a carga) e painéis solares dobráveis
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []); let bad = 0; const ck = (o, m) => { if (!o) { bad++; console.log('FAIL ' + m); } else console.log('ok   ' + m); };
const base = [{ pid: 'eng_hawk', x: -1, y: 0, stage: 0 }, { pid: 'tank_l', x: -1, y: 1, stage: 99 }, { pid: 'tank_s', x: -1, y: 5, stage: 99 }];
const withF = base.concat([{ pid: 'fair_base_2', x: -1, y: 7, stage: 1 }, { pid: 'probe', x: -0.5, y: 8, stage: 99 }, { pid: 'tank_slim', x: -0.5, y: 9, stage: 99 }, { pid: 'fair_tip_2', x: -1, y: 12, stage: 99 }]);
// 1) casco existe e envolve a carga
{ const w = S.makeWorld(cfg); const v = S.launch(w, { name: 'f', parts: withF });
  const sh = S.fairingShells(v.parts); ck(sh.length === 1, 'uma carenagem formada'); ck(sh[0] && sh[0].enc.length === 2, 'envolve a carga (' + (sh[0] && sh[0].enc.length) + ' peças)');
  const m0 = v.m, sh0 = v.shield; ck(sh0 > 0.4, 'blindagem térmica enquanto fechada (' + sh0.toFixed(2) + ')'); ck(v.cdMul <= 0.3, 'arrasto de ponta aerodinâmica (cdMul ' + v.cdMul + ')');
  v.sas = 'hold'; v.throttle = 1; S.stage(w, v); ck(v.stageIdx === 1, 'estágio da carenagem é o seguinte'); S.stage(w, v);
  ck(S.fairingShells(v.parts).length === 0, 'depois do estágio, o casco some'); ck(!v.parts.some(p => p.def.fairTip), 'a ponta foi solta'); ck(v.m < m0 && v.shield < sh0, 'massa e blindagem caem (' + m0.toFixed(0) + ' → ' + v.m.toFixed(0) + ')');
  for (let i = 0; i < 60; i++) S.stepWorld(w, 0.05, { rot: 0 }); ck(isFinite(v.x + v.y) && !v.dead, 'continua voando'); }
// 2) botão manual
{ const w = S.makeWorld(cfg); const v = S.launch(w, { name: 'f', parts: withF }); ck(S.jettisonFairing(w, v, true) === true && !v.parts.some(p => p.def.fairTip), 'soltar manual'); }
// 3) sem ponta não há casco
{ const w = S.makeWorld(cfg); const v = S.launch(w, { name: 'f', parts: withF.slice(0, 6) }); ck(S.fairingShells(v.parts).length === 0, 'sem ponta, sem casco'); }
// 4) painéis solares dobráveis: dobrados na atmosfera, abrem no vácuo, recolhem sob comando
{ const w = S.makeWorld(cfg); const v = S.launch(w, { name: 's', parts: [{ pid: 'pod', x: -1, y: 0, stage: 99 }, { pid: 'solar', x: 1, y: 0, stage: 99 }] }); v.sas = 'off';
  for (let i = 0; i < 10; i++) S.stepWorld(w, 0.05, { rot: 0 }); const p = v.parts.find(q => q.def.type === 'solar');
  ck(p.ext < 0.05, 'painel nasce dobrado na plataforma (ext ' + p.ext.toFixed(2) + ')');
  const B = w.bodies[v.body]; v.landed = false; v.x = 0; v.y = B.radius + 300000; v.vx = Math.sqrt(B.mu / (B.radius + 300000)); v.vy = 0; v.parts.forEach(q => q.ext = q.ext);
  for (let i = 0; i < 200; i++) S.stepWorld(w, 0.05, { rot: 0 }); ck(p.ext > 0.99, 'abre sozinho no vácuo (ext ' + p.ext.toFixed(2) + ')');
  S.toggleSolar(w, v); for (let i = 0; i < 200; i++) S.stepWorld(w, 0.05, { rot: 0 }); ck(p.ext < 0.01 && v.solarNow < 1, 'recolhe sob comando e para de gerar'); }
console.log(bad ? 'FAIL fairing' : 'OK   fairing'); process.exit(bad ? 1 : 0);
