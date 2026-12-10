// Teste de física: sobe o foguete padrão com um piloto automático simples e verifica se entra em órbita.
const path='../app/src/main/assets/www/';
const D=require(path+'data.js'), Sim=require(path+'sim.js');
const cfg=Sim.buildConfig(D,[]), w=Sim.makeWorld(cfg);
const v=Sim.launch(w,D.designs[0]);
let ok=true; const check=(c,m)=>{ if(!c) ok=false; console.log((c?'PASS ':'FAIL ')+m); };
const liquid=()=>v.parts.filter(p=>p.def.type==='tank').reduce((s,p)=>s+p.fuel,0);
console.log('massa',v.m.toFixed(0),'kg  TWR',(160000/(v.m*9.8)).toFixed(2),'  combustível',liquid());
let phase='ascent', maxAlt=0, staged2=false, last=-1;
v.sas='hold'; v.throttle=1; Sim.stage(w,v);
for(let i=0;i<400000 && !v.dead;i++){
  const B=w.bodies[v.body], r=Math.hypot(v.x,v.y), alt=r-B.radius, el=Sim.elements(w,v), ph=Math.atan2(v.y,v.x), radAng=ph-Math.PI/2;
  maxAlt=Math.max(maxAlt,alt);
  const log=()=>console.log('t',w.t.toFixed(0),'alt',(alt/1000).toFixed(1),'km vs',Sim.surfaceSpeed(w,v).toFixed(0),'m',v.m.toFixed(0),'ap',(el.apAlt/1000).toFixed(0),'pe',(el.peAlt/1000).toFixed(0),'fuel',liquid().toFixed(0),'st',v.stageIdx,phase);
  if(Math.floor(w.t)%20===0 && Math.floor(w.t)!==last){ last=Math.floor(w.t); log(); }
  if(phase==='ascent'){
    const tilt=Math.min(88,Math.max(0,(alt-1500)/38000*88))*Math.PI/180;
    v.holdAng=radAng-tilt; v.throttle=1;
    if(!staged2 && v.stageIdx===2 && liquid()<=v.parts.filter(p=>p.gy>=10&&p.def.type==='tank').reduce((s,p)=>s+p.fuel,0)+1){ Sim.stage(w,v); Sim.stage(w,v); staged2=true; }
    if(el.bound&&el.apAlt>=100000){ v.throttle=0; phase='coast'; console.log('Apoapsis 100 km atingido'); }
    if(liquid()<=0.5){ console.log('sem combustível na ascensão'); break; }
  } else if(phase==='coast'){
    v.sas='pro'; v.throttle=0;
    const vr=(v.x*v.vx+v.y*v.vy)/r;
    if(alt>70000 && vr<15){ phase='circ'; console.log('Circularizar em alt',(alt/1000).toFixed(1)); }
  } else if(phase==='circ'){
    v.sas='pro'; v.throttle=1;
    if(el.peAlt>90000||(el.e<0.003&&el.peAlt>60000)){ v.throttle=0; phase='done'; break; }
    if(liquid()<=0.5){ console.log('sem combustível na circularização'); break; }
  }
  const warp=(phase==='coast'&&alt>75000)?30:1;
  Sim.stepWorld(w,0.02*warp,{rot:0});
}
const el=Sim.elements(w,v);
console.log('FIM phase',phase,'dead',v.dead,v.reason,'ap',(el.apAlt/1000).toFixed(1),'pe',(el.peAlt/1000).toFixed(1),'e',el.e.toFixed(4),'maxAlt',(maxAlt/1000).toFixed(1),'km',w.events.map(e=>e.msg).slice(-5));
check(!v.dead,'nave sobreviveu'); check(el.stable,'órbita estável (periapsis acima da atmosfera)');
process.exit(ok?0:1);
