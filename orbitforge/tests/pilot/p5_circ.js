const L=require('./lib.js'),{S,G,say,el,step,cfg}=L;const fs=require('fs');
G.w=S.restore(cfg,fs.readFileSync('lunorbit.json','utf8'));G.v=G.w.active;
G.v.sas='off';
const vr=()=>(G.v.x*G.v.vx+G.v.y*G.v.vy)/Math.hypot(G.v.x,G.v.y);
// avança até aproximar o periapsis (vr passa de + para -)
let n=0;while(vr()>=0&&n++<1e5)step(20);   // sobe até o apoastro
n=0;while(vr()<0&&n++<1e5){const e=el();const tl=(e.alt-e.peAlt)/Math.max(30,Math.abs(vr()));if(tl<90)G.v.sas='retro';if(e.alt<e.peAlt+400&&true)break;step(Math.max(0.5,Math.min(30,tl/4)));if(tl<9)break;}
say(`Periapsis: alt ${(el().alt/1000).toFixed(0)} km vel ${Math.hypot(G.v.vx,G.v.vy).toFixed(0)}`);
G.v.throttle=1;n=0;
while(n++<600){step(0.05);const e=el();if(e.apAlt-e.peAlt<10000||e.apAlt<e.peAlt+12000)break;if(e.peAlt<55000)break;}
G.v.throttle=0;const e=el();
say(`Órbita lunar baixa: Pe ${(e.peAlt/1000).toFixed(0)} km Ap ${(e.apAlt/1000).toFixed(0)} km, Δv ${Math.round(S.currentDv(G.w,G.v))} m/s`);
fs.writeFileSync('lunlow.json',S.serialize(G.w));
