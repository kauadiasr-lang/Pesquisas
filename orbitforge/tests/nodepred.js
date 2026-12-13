// Previsão do nó de manobra: atmosfera, chão e encontro com a Luna (cônicas remendadas)
const path='../app/src/main/assets/www/';
const D=require(path+'data.js'), S=require(path+'sim.js');
let ok=true; const check=(c,m)=>{ if(!c) ok=false; console.log((c?'PASS ':'FAIL ')+m); };
const cfg=S.buildConfig(D,[]);
const lander={name:'L',parts:[{pid:'pod',x:-1,y:0,stage:99}]};
function mk(t0){ const w=S.makeWorld(cfg); w.t=t0; const v=S.launch(w,lander); const T=w.bodies.terra; v.landed=false; v.age=10;
  const r=T.radius+100000, sp=Math.sqrt(T.mu/r); v.x=r; v.y=0; v.vx=0; v.vy=sp; v.ang=0; return {w,v,T}; }
{ const {w,v}=mk(0);
  const p1=S.predictNode(w,v,{nu:0,pro:0,rad:0,body:'terra'},null,0); check(p1.atm===0&&!p1.enc,'sem manobra: órbita limpa, sem aviso');
  const p2=S.predictNode(w,v,{nu:0,pro:-400,rad:0,body:'terra'},null,0); check(p2.atm>=1,'frear 400 m/s mergulha na atmosfera/chão (atm='+p2.atm+', pe='+Math.round(p2.peAlt)+' m)');
  const p3=S.predictNode(w,v,{nu:0,pro:-1500,rad:0,body:'terra'},null,0); check(p3.atm===2,'frear 1500 m/s bate no chão'); }
// varre fases e pontos da órbita atrás de um encontro com a Luna
let hit=null, miss=null; const T0=D.bodies[0];
for(let k=0;k<30&&!hit;k++){ const {w,v,T}=mk(k*2000); const r=T.radius+100000, a=(r+15e6)/2, vp=Math.sqrt(T.mu*(2/r-1/a)), dv=vp-Math.sqrt(T.mu/r);
  for(let nuDeg=0;nuDeg<360&&!hit;nuDeg+=10){ const nu=nuDeg*Math.PI/180; const el=S.elements(w,v);
    const n=2*Math.PI/el.period; const eta=nu/n; const pr=S.predictNode(w,v,{nu,pro:dv,rad:0,body:'terra'},'luna',eta);
    if(pr.enc) hit={pr,nuDeg,k}; else if(!miss&&pr.minAlt!=null) miss=pr; } }
check(!!hit,'acha um nó de transferência com encontro com a Luna'+(hit?' (periastro '+Math.round(hit.pr.enc.peAlt/1000)+' km)':''));
{ const {w,v}=mk(0); miss=S.predictNode(w,v,{nu:0,pro:60,rad:0,body:'terra'},'luna',0); }
check(!!miss&&miss.minAlt>1e6&&!miss.enc,'um nó que erra a Luna informa a distância de passagem');
// confere o encontro simulando de verdade
if(hit){ const {w,v}=mk(hit.k*2000); const el=S.elements(w,v), n=2*Math.PI/el.period, nu=hit.nuDeg*Math.PI/180;
  const e2=S.applyNode(w.bodies.terra,el,{nu,pro:hit.pr.enc?(function(){const T=w.bodies.terra,r=T.radius+1e5,a=(r+15e6)/2;return Math.sqrt(T.mu*(2/r-1/a))-Math.sqrt(T.mu/r)})():0,rad:0});
  check(e2.apAlt>1e7,'a órbita pós-nó chega à altura da Luna (apoastro '+Math.round(e2.apAlt/1000)+' km)'); }
process.exit(ok?0:1);
