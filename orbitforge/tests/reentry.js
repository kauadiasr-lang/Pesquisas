// Reentrada: sem escudo térmico a cápsula superaquece vindo da órbita; com escudo e paraquedas pousa.
const path='../app/src/main/assets/www/';
const D=require(path+'data.js'), S=require(path+'sim.js');
let ok=true; const check=(c,m)=>{ if(!c) ok=false; console.log((c?'PASS ':'FAIL ')+m); };
const cfg=S.buildConfig(D,[]);
function run(parts,pe){ const w=S.makeWorld(cfg), v=S.launch(w,{name:'r',parts}), T=w.bodies.terra; v.landed=false; v.age=10; v.sas='pro';
  const r0=T.radius+120000, rp=T.radius+pe, a=(r0+rp)/2; v.x=r0; v.y=0; v.vx=0; v.vy=Math.sqrt(T.mu*(2/r0-1/a)); v.ang=Math.PI; S.stage(w,v);
  let maxT=0; for(let i=0;i<400000&&!v.dead&&!v.landed;i++){ S.stepWorld(w,0.05,{rot:0}); maxT=Math.max(maxT,v.T); } return {dead:v.dead,reason:v.reason,landed:v.landed,maxT}; }
const sh=[{pid:'shield',x:-1,y:0,stage:99},{pid:'pod',x:-1,y:0.25,stage:99},{pid:'chute',x:-1,y:2.25,stage:1}], ns=[{pid:'pod',x:-1,y:0,stage:99},{pid:'chute',x:-1,y:2,stage:1}];
// pe 20 km: reentrada normal. (Antes usava 40 km, mas isso só "matava" a cápsula por causa do degrau de densidade em 45 km, corrigido na 0.32.24: a atmosfera agora some suavemente.)
const a=run(sh,20000), b=run(ns,20000);
console.log(JSON.stringify(a),JSON.stringify(b));
check(a.landed&&!a.dead&&a.maxT<1200,'com escudo térmico a reentrada é sobrevivida (pico '+a.maxT.toFixed(0)+' K)');
check(b.dead&&/superaqueceu/.test(b.reason),'sem escudo a cápsula superaquece');
{ const B=cfg.bodies.find(x=>x.id==='terra'), h=B.atmo.height, d1=S.densityAt(B,h-10), d2=S.densityAt(B,h+10); check(d1<B.atmo.density0*Math.exp(-h/B.atmo.scaleHeight)*0.05 && d2===0,'densidade vai a ~0 de forma contínua no topo da atmosfera ('+d1.toExponential(1)+' kg/m³ a 10 m abaixo)'); }
process.exit(ok?0:1);
