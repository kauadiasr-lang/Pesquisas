const L=require('./lib.js'),{S,G,say,el,step,cfg}=L;const fs=require('fs');
G.w=S.restore(cfg,fs.readFileSync('luna_landed_ok.json','utf8'));G.v=G.w.active;
const B=()=>G.w.bodies.luna;const rad=()=>Math.atan2(-G.v.x,G.v.y);
const alt=()=>Math.hypot(G.v.x,G.v.y)-B().radius;
say(`Na superfície: carga da bateria ${G.v.charge.toFixed(0)} Wh, Δv ${Math.round(S.currentDv(G.w,G.v))} m/s`);
G.v.sas='radial';G.v.throttle=0.45;let n=0,last=0,turned=false;
while(!G.v.dead&&n++<30000){
  step(0.1);const a=alt(),sp=Math.hypot(G.v.vx,G.v.vy);
  if(!turned&&a>60){turned=true;G.v.sas='hold';G.v.holdAng=rad()+1.0;say('Inclinando a trajetória (início do gravity turn)');}
  if(turned&&Math.abs(G.v.ang-rad())>0.85&&G.v.sas==='hold'){G.v.sas='pro';G.v.throttle=0.7;}
  const e=el();
  if(G.w.t-last>2){last=G.w.t;console.log(`   alt ${(a/1000).toFixed(1)} km vel ${sp.toFixed(0)} Ap ${e.apAlt?(e.apAlt/1000).toFixed(0):'—'} Pe ${(e.peAlt/1000).toFixed(0)} Δv ${Math.round(S.currentDv(G.w,G.v))} tilt ${(G.v.ang-rad()).toFixed(2)} sas ${G.v.sas}`);}
  if(e.bound&&e.apAlt>=90000&&a>2000)break;
}
G.v.throttle=0;say(`Corte: Ap ${(el().apAlt/1000).toFixed(0)} km, Pe ${(el().peAlt/1000).toFixed(0)} km, alt ${(alt()/1000).toFixed(0)} km, Δv ${Math.round(S.currentDv(G.w,G.v))}`);
G.v.sas='off';
const vr=()=>(G.v.x*G.v.vx+G.v.y*G.v.vy)/Math.hypot(G.v.x,G.v.y);
n=0;while(vr()>0&&n++<1e5){const t=Math.max(0.5,Math.min(20,vr()>1?(el().apAlt-alt())/vr()/3:5));step(t);if(el().apAlt-alt()<2000&&false)break;}
// perto do apoastro
G.v.sas='pro';for(let k=0;k<20;k++)step(0.5);
say(`No apoastro: alt ${(alt()/1000).toFixed(0)} km, vel ${Math.hypot(G.v.vx,G.v.vy).toFixed(0)} m/s`);
G.v.throttle=1;n=0;while(n++<4000){step(0.05);const e=el();if(e.bound&&e.peAlt>=60000)break;}
G.v.throttle=0;say(`Órbita lunar: Pe ${(el().peAlt/1000).toFixed(0)} km Ap ${(el().apAlt/1000).toFixed(0)} km, Δv restante ${Math.round(S.currentDv(G.w,G.v))} m/s`);
G.v.sas='off';fs.writeFileSync('lunorbit2.json',S.serialize(G.w));
