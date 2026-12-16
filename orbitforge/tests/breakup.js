// desintegração progressiva: a nave não some inteira de uma vez
const path='../app/src/main/assets/www/';
const D=require(path+'data.js'), S=require(path+'sim.js');
let ok=true; const check=(c,m)=>{ if(!c) ok=false; console.log((c?'PASS ':'FAIL ')+m); };
const cfg=S.buildConfig(D,[]);
const des={name:'R',parts:[{pid:'eng_hawk',x:-1,y:0,stage:0},{pid:'tank_w',x:-2,y:1,stage:99},{pid:'tank_l',x:-1,y:5,stage:99},{pid:'pod',x:-1,y:9,stage:99},{pid:'leg',x:-3,y:0,stage:99},{pid:'leg',x:2,y:0,stage:99}]}; // duas pernas: desde que o pé da perna desce abaixo do motor, uma perna só de um lado faz a nave tombar (coerente)
function drop(vy,h){ h=h||200; const w=S.makeWorld(cfg), v=S.launch(w,des); const B=w.bodies.terra; w.active=v; v.landed=false; v.age=10; v.ang=0; v.sas='off';
  v.x=0; v.y=B.radius+h; v.vx=-B.omega*v.y; v.vy=-vy+B.omega*v.x*0; v.parts.forEach(p=>{p.fuel=p.def.fuel?p.def.fuel*0.6:0;});
  let t=0; for(;t<400&&!v.dead;t++) S.stepWorld(w,0.02,{rot:0,throttle:0}); return {w,v,t}; }
{ const {w,v}=drop(120); check(v.dead,'impacto a 120 m/s destrói a nave principal');
  const deb=w.vessels.filter(q=>q.debris&&!q.dead); check(deb.length>=2,'viram destroços independentes ('+deb.length+')');
  check(v.blasts&&v.blasts.length>=1,'tanques com combustível explodem ('+(v.blasts?v.blasts.length:0)+' clarões)');
  const vs=deb.map(q=>Math.hypot(q.vx-v.vx,q.vy-v.vy)); check(Math.max(...vs)-Math.min(...vs)>1,'velocidades espalhadas diferentes ('+Math.min(...vs).toFixed(1)+'…'+Math.max(...vs).toFixed(1)+' m/s)');
  check(deb.some(q=>Math.abs(q.angVel)>0.05),'destroços giram');
  const n0=deb.length; for(let i=0;i<500;i++) S.stepWorld(w,0.05,{rot:0}); const live=w.vessels.filter(q=>q.debris&&!q.dead);
  check(live.length>0,'destroços continuam na simulação depois ('+live.length+' vivos, '+n0+' no início)');
  const r=live.map(q=>Math.hypot(q.x,q.y)-w.bodies.terra.radius); check(r.every(x=>x>-5),'nenhum atravessa o chão'); }
{ const a=drop(120), b=drop(120); check(a.w.vessels.length===b.w.vessels.length,'determinístico (mesmo nº de destroços)'); }
{ const {v}=drop(2,1.5); check(!v.dead,'queda lenta (3 m/s) não destrói'); }
process.exit(ok?0:1);
