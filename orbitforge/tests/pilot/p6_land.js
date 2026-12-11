const L=require('./lib.js'),{S,G,say,el,step,cfg}=L;const fs=require('fs');
G.w=S.restore(cfg,fs.readFileSync('lunlow_ok.json','utf8'));G.v=G.w.active;const v0=()=>G.v;
const B=()=>G.w.bodies.luna,g=1.62;
const vr=()=>(G.v.x*G.v.vx+G.v.y*G.v.vy)/Math.hypot(G.v.x,G.v.y);
const aMax=()=>G.v.thrustN>0?G.v.thrustN/G.v.m:70000/G.v.m;
G.v.sas='off';G.v.throttle=0;
// 1) coast até o apoastro e queima retrógrada para baixar o periapsis a ~8 km
let n=0;while(vr()>=0&&n++<1e5)step(10);
G.v.sas='retro';for(let k=0;k<60;k++)step(0.5);
say(`No apoastro (${(el().alt/1000).toFixed(0)} km): queima de desorbitação`);
G.v.throttle=0.3;n=0;while(n++<4000&&el().peAlt>8000)step(0.1);G.v.throttle=0;G.v.sas='off';
say(`Nova órbita: Pe ${(el().peAlt/1000).toFixed(1)} km, Ap ${(el().apAlt/1000).toFixed(0)} km; Δv ${Math.round(S.currentDv(G.w,G.v))}`);
// 2) coast até 25 km de altitude
n=0;while(G.v.body==='luna'&&(()=>{const a=Math.hypot(G.v.x,G.v.y)-B().radius;return a>25000;})()&&n++<1e5)step(5);
G.v.sas='retro';for(let k=0;k<40;k++)step(0.5);
say(`Descendo: alt ${((Math.hypot(G.v.x,G.v.y)-B().radius)/1000).toFixed(1)} km, vel ${Math.hypot(G.v.vx,G.v.vy).toFixed(0)} m/s`);
let started=false,phase=1,t0=G.w.t,last=0;n=0;
while(!G.v.dead&&!G.v.landed&&n++<200000){
  const alt=Math.hypot(G.v.x,G.v.y)-B().radius,sp=Math.hypot(G.v.vx,G.v.vy),vz=vr();const a=aMax();
  if(phase===1){G.v.sas='retro';const h=Math.max(alt-40,5);const gAlong=g*Math.max(0,-vz/Math.max(sp,1));const req=sp*sp/(2*h)+gAlong;
    if(req>=0.92*a)started=true;G.v.throttle=started?Math.min(1,req/a*1.05):0;
    if(started&&(sp<6||alt<40)){phase=2;say(`Fase vertical: alt ${alt.toFixed(0)} m, vel ${sp.toFixed(0)} m/s`);} }
  if(phase===2){G.v.sas='radial';const vt=-Math.max(1.2,Math.min(25,0.1*alt));const thrFrac=(g+1.8*(vt-vz))/Math.max(1,a);G.v.throttle=Math.max(0,Math.min(1,thrFrac));
    const e=el();if(alt<5&&false)G.v.throttle=0;}
  step(alt<2000?0.05:0.1);
  if(G.w.t-last>20){last=G.w.t;console.log(`   alt ${alt.toFixed(0)} m, vv ${vz.toFixed(1)}, vel ${sp.toFixed(1)}, thr ${G.v.throttle.toFixed(2)}, combustível Δv ${Math.round(S.currentDv(G.w,G.v))}`);}
}
G.v.throttle=0;
say(G.v.landed&&!G.v.dead?`POUSO NA LUNA concluído, vel ${Math.hypot(G.v.vx,G.v.vy).toFixed(2)} m/s, Δv restante ${Math.round(S.currentDv(G.w,G.v))} m/s`:`FALHA: dead=${G.v.dead} ${G.v.reason}`);
fs.writeFileSync('luna_landed.json',S.serialize(G.w));
