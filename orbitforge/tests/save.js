// Salvar/retomar voo: o estado restaurado deve evoluir igual ao original.
const path='../app/src/main/assets/www/';
const D=require(path+'data.js'), S=require(path+'sim.js');
let ok=true; const check=(c,m)=>{ if(!c) ok=false; console.log((c?'PASS ':'FAIL ')+m); };
const cfg=S.buildConfig(D,[]), w=S.makeWorld(cfg), v=S.launch(w,D.designs[1]);
v.sas='hold'; S.stage(w,v); v.throttle=1;
for(let i=0;i<400;i++) S.stepWorld(w,0.05,{rot:0});
S.stage(w,v); for(let i=0;i<3;i++) S.stepWorld(w,0.05,{rot:0});   // separa boosters (cria destroços)
check(w.vessels.length>=3,'Foguete Beta separa os dois boosters (aletas não amarram os boosters ao núcleo)');
const json=S.serialize(w), w2=S.restore(cfg,json);
check(w2.vessels.length===w.vessels.length&&w2.active&&w2.active.parts.length===v.parts.length,'restaura naves e peças ('+w.vessels.length+' naves, '+(json.length/1024).toFixed(0)+' kB)');
for(let i=0;i<300;i++){ S.stepWorld(w,0.05,{rot:0}); S.stepWorld(w2,0.05,{rot:0}); }
const a=w.active, b=w2.active;
check(Math.hypot(a.x-b.x,a.y-b.y)<1&&Math.hypot(a.vx-b.vx,a.vy-b.vy)<0.1,'evolução idêntica após restaurar (Δpos '+Math.hypot(a.x-b.x,a.y-b.y).toExponential(1)+' m)');
const f1=a.parts.reduce((s,p)=>s+p.fuel,0), f2=b.parts.reduce((s,p)=>s+p.fuel,0);
check(Math.abs(f1-f2)<1e-6,'combustível idêntico ('+f1.toFixed(1)+')');
process.exit(ok?0:1);
