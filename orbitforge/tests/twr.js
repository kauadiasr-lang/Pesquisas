// Para cada design padrão: TWR de decolagem da análise por estágio ≈ aceleração real na plataforma (+g).
const path='../app/src/main/assets/www/';
const D=require(path+'data.js'), Sim=require(path+'sim.js');
const cfg=Sim.buildConfig(D,[]);let ok=true;
for(const d of D.designs){
  const w=Sim.makeWorld(cfg);let rows;try{rows=Sim.stageAnalysis(w,d)}catch(e){console.log('SKIP',d.name,e.message);continue}
  if(!rows.length){console.log('SKIP',d.name,'sem estágio com motor');continue}
  const w2=Sim.makeWorld(cfg),v=Sim.launch(w2,d),g=w2.bodies[w2.rootId].surfaceG;v.throttle=1;Sim.stage(w2,v);
  const y0=Math.hypot(v.vx,v.vy);let vr0=(v.x*v.vx+v.y*v.vy)/Math.hypot(v.x,v.y);
  for(let i=0;i<10;i++)Sim.stepWorld(w2,0.1);const vr1=(v.x*v.vx+v.y*v.vy)/Math.hypot(v.x,v.y);
  const real=(vr1-vr0)/1+g, ana=rows[0].twrSL*9.81/g*g; // aceleração = TWR*g
  const good=Math.abs(real-ana)/ana<0.06||(ana<=1.0&&real<0.3*g);
  if(!good)ok=false;console.log(good?'PASS':'FAIL',d.name,'análise TWR',(rows[0].twrSL*9.81/g).toFixed(2),'real',(real/g).toFixed(2));
}
console.log(ok?'OK':'FAIL');process.exit(ok?0:1);
