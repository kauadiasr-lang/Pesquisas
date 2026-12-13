// Nix: lua com atmosfera. Um módulo com paraquedas pousa vivo; sem paraquedas a queda é fatal.
const path='../app/src/main/assets/www/';
const D=require(path+'data.js'), S=require(path+'sim.js');
let ok=true; const check=(c,m)=>{ if(!c) ok=false; console.log((c?'PASS ':'FAIL ')+m); };
const cfg=S.buildConfig(D,[]);
function drop(parts,arm,alt){ const w=S.makeWorld(cfg), v=S.launch(w,{name:'n',parts}), N=w.bodies.nix; v.body='nix'; v.landed=false; v.age=10; v.sas='off';
  const r=N.radius+alt; v.x=r; v.y=0; v.vx=0; v.vy=0; v.ang=-Math.PI/2; if(arm) S.stage(w,v);
  let opened=false; for(let i=0;i<200000&&!v.dead&&!v.landed;i++){ S.stepWorld(w,0.05,{rot:0}); if(v.parts.some(p=>p.deployed)) opened=true; }
  return {dead:v.dead,landed:v.landed,reason:v.reason,opened}; }
const pod=[{pid:'tank_s',x:-1,y:0,stage:99},{pid:'pod',x:-1,y:2,stage:99}];
const w0=S.makeWorld(cfg); check(!!w0.bodies.nix&&w0.bodies.nix.soi>0&&w0.bodies.nix.atmo.height===30000,'Nix existe com esfera de influência ('+(w0.bodies.nix.soi/1000).toFixed(0)+' km)');
const a=drop(pod.concat([{pid:'chute',x:-1,y:4,stage:1}]),true,25000); console.log(JSON.stringify(a));
check(a.opened&&a.landed&&!a.dead,'paraquedas permite pousar em Nix');
const b=drop(pod,false,25000); check(b.dead,'sem paraquedas a queda em Nix é fatal');
process.exit(ok?0:1);
