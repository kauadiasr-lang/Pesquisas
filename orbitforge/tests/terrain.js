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
// queda livre na Luna em 40 pontos: tem que pousar em pé (sem tombar) e com altitude ~0 em relação ao chão
{ let bad=0, maxTilt=0, n=0; const lander={name:'L',parts:[{pid:'pod',x:-1,y:5,stage:99},{pid:'tank_l',x:-1,y:1,stage:99},{pid:'leg',x:1,y:0,stage:99},{pid:'leg',x:-2,y:0,stage:99}]};
  for(let k=0;k<40;k++){ const w2=S.makeWorld(cfg), v2=S.launch(w2,lander), B=w2.bodies.luna; S.setLegs(w2,v2,true); v2.body='luna'; v2.landed=false; v2.age=10; v2.sas='off'; v2.throttle=0;
    const ph=0.3+k*0.157; const r=S.groundR(w2,B,ph)+30; v2.x=r*Math.cos(ph); v2.y=r*Math.sin(ph); v2.vx=-B.omega*v2.y; v2.vy=B.omega*v2.x; v2.ang=ph-Math.PI/2;
    for(let i=0;i<6000&&!v2.landed&&!v2.dead;i++) S.stepWorld(w2,0.05,{rot:0});
    n++; if(v2.dead||!v2.landed) {bad++; console.log('k',k,v2.dead,v2.reason,v2.landed); continue;} for(let i=0;i<200;i++) S.stepWorld(w2,0.05,{rot:0}); if(v2.dead){bad++;continue;} maxTilt=Math.max(maxTilt,Math.abs(v2.tilt)*180/Math.PI); if(Math.abs(S.groundAlt(w2,v2))>9) /* 0.33.3: pernas ~2 m mais longas (pé 2 m abaixo da peça) elevam o ponto de referência da nave pousada */ {bad++; console.log('alt',k,S.groundAlt(w2,v2));} }
  check(bad===0,'40 quedas livres na Luna pousam em pé ('+bad+' falhas, inclinação máx '+maxTilt.toFixed(1)+'°)'); }
process.exit(ok?0:1);
