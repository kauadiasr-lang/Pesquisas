// Relevo: pista plana, montanhas/crateras fora dela, altitude coerente com o pouso.
const path='../app/src/main/assets/www/';
const D=require(path+'data.js'), S=require(path+'sim.js');
let ok=true; const check=(c,m)=>{ if(!c) ok=false; console.log((c?'PASS ':'FAIL ')+m); };
const cfg=S.buildConfig(D,[]);
const w=S.makeWorld(cfg);
const T=w.bodies.terra, L=w.bodies.luna;
check(S.hasTerrain(T)&&S.hasTerrain(L),'Terra e Luna têm relevo');
check(Math.abs(S.terrainH(T,Math.PI/2,0))<1e-6,'pista de lançamento da Terra é plana (h=0)');
let mn=1e9,mx=-1e9; for(let i=0;i<4000;i++){ const h=S.terrainH(L,i*2*Math.PI/4000,0); mn=Math.min(mn,h); mx=Math.max(mx,h); }
check(mx-mn>300,'Luna varia em altura ('+Math.round(mn)+'..'+Math.round(mx)+' m)');
check(mn<-50,'Luna tem crateras (vales < -50 m)');
let tm=-1e9; for(let i=0;i<4000;i++) tm=Math.max(tm,S.terrainH(T,i*2*Math.PI/4000,0));
check(tm>800,'Terra tem montanhas altas ('+Math.round(tm)+' m)');
const v=S.launch(w,{name:'x',parts:[{pid:'pod',x:0,y:0,stage:99}]});
check(Math.abs(S.groundAlt(w,v))<5,'veículo na pista tem altitude ~0');
process.exit(ok?0:1);
