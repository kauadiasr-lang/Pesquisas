// Exploração: transferência Terra→Luna (esfera de influência, continuidade), captura e pouso lunar.
const path='../app/src/main/assets/www/';
const D=require(path+'data.js'), S=require(path+'sim.js');
let ok=true; const check=(c,m)=>{ if(!c) ok=false; console.log((c?'PASS ':'FAIL ')+m); };
const cfg=S.buildConfig(D,[]);
const lander={name:'L',parts:[{pid:'eng_vac',x:-1,y:0,stage:1},{pid:'tank_l',x:-1,y:1,stage:99},{pid:'pod',x:-1,y:5,stage:99},{pid:'leg',x:1,y:0,stage:99},{pid:'leg',x:-2,y:0,stage:99}]};
function mk(t0){ const w=S.makeWorld(cfg); w.t=t0; const v=S.launch(w,lander); const T=w.bodies.terra; v.landed=false; v.age=10; v.sas='off'; return {w,v,T}; }
function orbit(v,T,alt,ph){ const r=T.radius+alt, sp=Math.sqrt(T.mu/r); v.x=r*Math.cos(ph); v.y=r*Math.sin(ph); v.vx=-Math.sin(ph)*sp; v.vy=Math.cos(ph)*sp; v.ang=ph; }
const moonP=2*Math.PI*Math.sqrt(Math.pow(15e6,3)/D.bodies[0].mu||1);
// 1) transferência: varre fases lunares até haver encontro
let found=null, cons=true;
const T0=D.bodies[0];
for(let k=0;k<48&&!found;k++){
  const {w,v,T}=mk(k*3000); orbit(v,T,100000,0);
  const r=T.radius+100000, a=(r+15e6)/2, vp=Math.sqrt(T.mu*(2/r-1/a)), sp=Math.hypot(v.vx,v.vy); const f=vp/sp; v.vx*=f; v.vy*=f;
  let prevAbs=null, enc=false;
  for(let i=0;i<4e6&&!v.dead;i++){
    const before=v.body, A0=S.bodyAbs?S.bodyAbs(w,w.bodies[v.body],w.t):null;
    S.stepWorld(w,20,{rot:0});
    if(v.body==='luna'){ enc=true; break; }
    if(w.t>k*3000+400000) break;
  }
  if(enc) found={k,w,v,T};
}
check(!!found,'transferência com a fase certa entra na esfera de influência da Luna');
if(found){
  const {w,v}=found, L=w.bodies.luna, el=S.elements(w,v);
  check(v.body==='luna'&&el.alt<L.soi,'nave está no referencial da Luna ('+(el.alt/1000).toFixed(0)+' km de altitude)');
  // captura: queima retrógrada impulsiva no periastro
  for(let i=0;i<4e5&&!v.dead;i++){ const e=S.elements(w,v); if(e.alt<L.radius*0.6+80000||e.r<L.radius+120000) break; S.stepWorld(w,10,{rot:0}); }
  const e0=S.elements(w,v); const circ=Math.sqrt(L.mu/e0.r); const sp=Math.hypot(v.vx,v.vy), tan=[-v.y/e0.r, v.x/e0.r]; const sgn=e0.hz>=0?1:-1;
  v.vx=tan[0]*circ*sgn; v.vy=tan[1]*circ*sgn;
  const e1=S.elements(w,v); check(e1.bound&&e1.stable,'captura/circularização lunar produz órbita estável (pe '+(e1.peAlt/1000).toFixed(0)+' km)');
  for(let i=0;i<20000&&!v.dead;i++) S.stepWorld(w,10,{rot:0}); const e2=S.elements(w,v);
  check(!v.dead&&e2.stable&&Math.abs(e2.a-e1.a)/e1.a<0.01,'órbita lunar permanece estável por 200 000 s');
}
// 2) pouso lunar com controle simples
{
  const {w,v}=mk(0); const L=w.bodies.luna; v.body='luna'; const r=L.radius+15000; v.x=0; v.y=r; v.vx=0; v.vy=0; v.ang=0; v.holdAng=0; v.sas='hold'; v.throttle=0; S.stage(w,v);
  v.throttle=0;
  for(let i=0;i<200000&&!v.dead&&!v.landed;i++){
    const alt=Math.hypot(v.x,v.y)-L.radius, vv=(v.x*v.vx+v.y*v.vy)/Math.hypot(v.x,v.y), g=L.surfaceG;
    const aMax=v.thrustN/v.m, net=aMax-g, stop=vv<0?vv*vv/(2*Math.max(net,0.1)):0;
    if(vv<0&&alt<stop*1.25+30) v.throttle=1; else v.throttle=0;
    if(alt<stop*1.25+30&&-vv<6) v.throttle=Math.min(1,g*(-vv>2?1.0:0.85)/aMax);
    S.stepWorld(w,0.05,{rot:0});
  }
  check(v.landed&&!v.dead,'pouso lunar propulsivo bem-sucedido'+(v.dead?' ('+v.reason+')':''));
}
process.exit(ok?0:1);
