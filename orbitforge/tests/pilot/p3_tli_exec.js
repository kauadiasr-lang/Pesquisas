const L=require('./lib.js'),{S,G,say,el,alt,step,stage,cfg}=L;const fs=require('fs');
G.w=S.restore(cfg,fs.readFileSync('leo.json','utf8'));G.v=G.w.active;
const T=G.w.bodies.terra,moon=G.w.bodies.luna,plan=JSON.parse(fs.readFileSync('plan_tli.json','utf8'));
// ap alvo do plano (após o impulso)
{const w=S.restore(cfg,S.serialize(G.w));let v=w.active;for(let t=0;t<plan.offset;t+=10)S.stepWorld(w,10,{rot:0});
 const sp=Math.hypot(v.vx,v.vy);v.vx+=v.vx/sp*plan.dvPlan;v.vy+=v.vy/sp*plan.dvPlan;const e=S.elements(w,v);plan.apR=e.ap;say(`Plano: queimar ${plan.dvPlan} m/s centrado em T+${((G.w.t+plan.offset)/60).toFixed(1)} min; apoastro alvo ${(e.ap/1000).toFixed(0)} km do centro da Terra`);}
const m=G.v.m,thr=G.v.parts.filter(p=>p.def.type==='engine'&&!p.fired).reduce((s,p)=>s+p.def.thrust,0)||70000;
const burnT=(plan.dvPlan/(thr/m))*0.95;const tStart=G.w.t+plan.offset-burnT/2,tEnd0=G.w.t+plan.offset;
say(`Aguardando a janela (salto de tempo no espaço); queima de ~${burnT.toFixed(0)} s`);
G.v.sas='pro';G.v.throttle=0;
while(G.w.t<tStart-30){step(Math.min(10,tStart-30-G.w.t));}
while(G.w.t<tStart){step(0.5);}
say('Ignição: queima de transferência para a Luna (prógrado)');G.v.throttle=1;
while(!G.v.dead&&el().ap<plan.apR&&G.w.t<tEnd0+400)step(0.1);
G.v.throttle=0;G.v.sas='off';const e=el();say(`Corte do motor: Ap ${(e.apAlt/1000).toFixed(0)} km, Pe ${(e.peAlt/1000).toFixed(0)} km, Δv restante ${Math.round(S.currentDv(G.w,G.v))} m/s`);
fs.writeFileSync('tli_done.json',S.serialize(G.w));
// coast até a esfera de influência da Luna, com correção de meio de curso
let corrected=false,n=0;
while(!G.v.dead&&G.v.body==='terra'&&n++<4e5){
  step(20);
  if(!corrected&&G.w.t>tEnd0+3*3600){ // correção de meio de curso: testa pequenos ajustes prógrados/retrógrados em cópias
    corrected=true;let bestC=null;
    for(let d=-40;d<=40;d+=2){const w=S.restore(cfg,S.serialize(G.w));let v=w.active;const sp=Math.hypot(v.vx,v.vy);v.vx+=v.vx/sp*d;v.vy+=v.vy/sp*d;
      for(let t=0;t<9e4&&!v.dead;t+=20){S.stepWorld(w,20,{rot:0});v=w.active;if(v.body==='luna'){const e2=S.elements(w,v);if(e2.peAlt>25000&&(!bestC||Math.abs(e2.peAlt-70000)<Math.abs(bestC.pe-70000)))bestC={d,pe:e2.peAlt};break;}}}
    say('Correção de meio de curso: '+JSON.stringify(bestC));
    if(bestC&&bestC.d){const d=bestC.d,sgn=Math.sign(d);G.v.sas=sgn>0?'pro':'retro';for(let q=0;q<30;q++)step(0.5);const aMax=thr/G.v.m;const t0=G.w.t;const sp0=Math.hypot(G.v.vx,G.v.vy);
      for(let k=0;k<1000;k++){G.v.throttle=Math.min(1,Math.abs(d)/aMax/0.5>1?1:0.4);step(0.1);if(Math.abs(Math.hypot(G.v.vx,G.v.vy)-sp0)>=Math.abs(d))break;}G.v.throttle=0;G.v.sas='off';}
  }
}
const e3=el();say(`Entrei na esfera de influência da Luna (${G.v.body}): altitude ${(e3.alt/1000).toFixed(0)} km, Pe ${(e3.peAlt/1000).toFixed(0)} km, Δv restante ${Math.round(S.currentDv(G.w,G.v))} m/s`);
fs.writeFileSync('soi.json',S.serialize(G.w));
