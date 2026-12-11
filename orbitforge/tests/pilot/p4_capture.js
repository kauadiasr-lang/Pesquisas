const L=require('./lib.js'),{S,G,say,el,step,cfg}=L;const fs=require('fs');
G.w=S.restore(cfg,fs.readFileSync('soi.json','utf8'));G.v=G.w.active;
G.v.sas='off';G.v.throttle=0;
const vr=()=>(G.v.x*G.v.vx+G.v.y*G.v.vy)/Math.hypot(G.v.x,G.v.y);
let n=0;
// coast: aproxima com passos grandes, depois finos
while(!G.v.dead&&vr()<0&&n++<1e6){const a=el().alt;const sp=Math.hypot(G.v.vx,G.v.vy);const tleft=(a-el().peAlt)/Math.max(50,Math.abs(vr()));if(tleft<90)G.v.sas='retro';
  if(tleft<9)break; step(Math.min(30,tleft/3));}
say(`Perto do periapsis lunar: alt ${(el().alt/1000).toFixed(0)} km, vel ${Math.hypot(G.v.vx,G.v.vy).toFixed(0)} m/s (${n} passos)`);
G.v.throttle=1;n=0;
while(!G.v.dead&&n++<400){step(0.05);const e=el();if(e.bound&&e.apAlt<1500000)break;if(e.bound&&e.peAlt<45000)break;}
G.v.throttle=0;const e=el();
say(`Captura: corpo ${G.v.body} Pe ${(e.peAlt/1000).toFixed(0)} km, Ap ${(e.apAlt/1000).toFixed(0)} km, Δv restante ${Math.round(S.currentDv(G.w,G.v))} m/s`);
fs.writeFileSync('lunorbit.json',S.serialize(G.w));
