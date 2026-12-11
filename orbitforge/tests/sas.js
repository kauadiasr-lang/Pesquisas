// SAS prógrado/retrógrado deve alcançar e segurar o alvo (sem oscilar) mesmo com pouco torque
const D=require('../app/src/main/assets/www/data.js'),S=require('../app/src/main/assets/www/sim.js');
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)); let bad=0;
for(const mode of ['pro','retro','radial','antiradial']){const w=S.makeWorld(S.buildConfig(D,[]));const v=S.launch(w,D.designs[0]);
const B=w.bodies.terra,r=B.radius+300000,sp=Math.sqrt(B.mu/r)*1.05;v.landed=false;v.x=r*0.6;v.y=r*0.8;v.vx=-sp*0.8;v.vy=sp*0.6;v.ang=2;v.angVel=0;v.sas=mode;v.throttle=0;v.charge=v.batCap;
for(let i=0;i<1600;i++)S.stepWorld(w,0.05,{rot:0});
const t=mode=='radial'?Math.atan2(-v.x,v.y):mode=='antiradial'?Math.atan2(-v.x,v.y)+Math.PI:Math.atan2(-v.vx,v.vy)+(mode==='retro'?Math.PI:0),e=Math.abs(wrap(t-v.ang))*57.3;
console.log(mode,'erro',e.toFixed(1),'°'); if(e>3){bad++;console.log('FAIL sas '+mode)}}
console.log(bad?'FAIL sas':'OK   sas');process.exit(bad?1:0);
