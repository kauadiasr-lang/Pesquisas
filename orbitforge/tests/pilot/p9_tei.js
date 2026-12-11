const L=require('./lib.js'),{S,G,say,el,step,cfg}=L;const fs=require('fs');
G.w=S.restore(cfg,fs.readFileSync('lunorbit2_ok.json','utf8'));G.v=G.w.active;
const OFF=990,DV=270;G.v.sas='off';G.v.throttle=0;const t0=G.w.t;
say(`Plano de retorno: queimar ${DV} m/s prógrado em T+${((t0+OFF)/60).toFixed(1)} min (testado em cópias do mundo: Pe da Terra ≈ 40 km)`);
while(G.w.t<t0+OFF-60)step(Math.min(15,t0+OFF-60-G.w.t));
G.v.sas='pro';while(G.w.t<t0+OFF-7)step(Math.min(0.5,t0+OFF-7-G.w.t));
const dv0=S.currentDv(G.w,G.v);G.v.throttle=1;say('Ignição: injeção Luna → Terra');
let n=0;while(n++<2000&&dv0-S.currentDv(G.w,G.v)<DV)step(0.02);
G.v.throttle=0;G.v.sas='off';say(`Corte: queimou ${(dv0-S.currentDv(G.w,G.v)).toFixed(0)} m/s, Δv restante ${Math.round(S.currentDv(G.w,G.v))} m/s`);
n=0;while(G.v.body==='luna'&&n++<1e5)step(30);
{const e=el();say(`Saí da esfera da Luna: agora no corpo ${G.v.body}, Pe previsto ${(e.peAlt/1000).toFixed(0)} km, alt ${(e.alt/1000).toFixed(0)} km`);}
fs.writeFileSync('terra_ret.json',S.serialize(G.w));
