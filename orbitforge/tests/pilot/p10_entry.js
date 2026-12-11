const L=require('./lib.js'),{S,G,say,el,step,stage,cfg}=L;const fs=require('fs');
G.w=S.restore(cfg,fs.readFileSync('terra_ret.json','utf8'));G.v=G.w.active;
// correção de meio de curso: testa deltas prógrados/retrógrados em cópia e mede o Pe da Terra
let best=null;
for(let d=-80;d<=80;d+=2){const w=S.restore(cfg,S.serialize(G.w));const v=w.active;const sp=Math.hypot(v.vx,v.vy);v.vx+=v.vx/sp*d;v.vy+=v.vy/sp*d;const e=S.elements(w,v);
  if(e.peAlt>22000&&e.peAlt<36000&&(!best||Math.abs(d)<Math.abs(best.d)))best={d,pe:e.peAlt};}
say('Correção de meio de curso (calculada em cópia): '+JSON.stringify(best));
if(best&&best.d){const d=best.d;G.v.sas=d>0?'pro':'retro';for(let q=0;q<30;q++)step(0.5);G.v.sas=d>0?'pro':'retro';
  const dv0=S.currentDv(G.w,G.v);G.v.throttle=0.3;let n=0;while(n++<5000&&dv0-S.currentDv(G.w,G.v)<Math.abs(d))step(0.05);G.v.throttle=0;G.v.sas='off';
  say(`Correção feita: Pe da Terra ${(el().peAlt/1000).toFixed(0)} km, Δv restante ${Math.round(S.currentDv(G.w,G.v))} m/s`);}
// coast até 120 km de altitude
const alt=()=>Math.hypot(G.v.x,G.v.y)-G.w.bodies.terra.radius;
let n=0;while(alt()>130000&&n++<1e6){const vz=-(G.v.x*G.v.vx+G.v.y*G.v.vy)/Math.hypot(G.v.x,G.v.y);step(Math.max(1,Math.min(60,(alt()-130000)/Math.max(200,vz)/2)));}
say(`Reentrada iminente: alt ${(alt()/1000).toFixed(0)} km, vel ${Math.hypot(G.v.vx,G.v.vy).toFixed(0)} m/s, calor ${G.v.T.toFixed(0)}`);
G.v.sas='retro';
let last=0,chute=false,maxT=0;n=0;
while(!G.v.dead&&!G.v.landed&&n++<2e6){
  const a=alt(),sp=Math.hypot(G.v.vx,G.v.vy);
  if(!chute&&a<6500&&sp<230){stage();chute=true;say(`Paraquedas acionado: alt ${(a/1000).toFixed(1)} km, vel ${sp.toFixed(0)} m/s`);}
  step(a<20000?0.05:a<100000?0.1:2);maxT=Math.max(maxT,G.v.T);
  if(G.w.t-last>(a<100000?10:600)){last=G.w.t;console.log(`   alt ${(a/1000).toFixed(1)} km vel ${sp.toFixed(0)} calor ${G.v.T.toFixed(0)}/${G.v.heatTol} corpo ${G.v.body}`);}
}
say(G.v.landed&&!G.v.dead?`POUSO NA TERRA: vel ${Math.hypot(G.v.vx,G.v.vy).toFixed(1)} m/s, calor máx ${maxT.toFixed(0)}/${G.v.heatTol}`:`FALHA: ${G.v.reason}, calor máx ${maxT.toFixed(0)}/${G.v.heatTol}`);
console.log((G.w.events||[]).filter(e=>/araquedas|rasg|rompe|impact|quebr|pous/i.test(e.msg)).slice(-8).map(e=>e.msg).join(' | '));fs.writeFileSync('terra_landed.json',S.serialize(G.w));
