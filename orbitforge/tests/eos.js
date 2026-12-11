// Eos: lua distante sem atmosfera. Existe, tem esfera de influência e um módulo com pernas pousa nela.
const path='../app/src/main/assets/www/';
const D=require(path+'data.js'), S=require(path+'sim.js');
let ok=true; const check=(c,m)=>{ if(!c) ok=false; console.log((c?'PASS ':'FAIL ')+m); };
const cfg=S.buildConfig(D,[]), w=S.makeWorld(cfg), E=w.bodies.eos;
check(!!E&&E.soi>0&&E.radius===60000,'Eos existe com esfera de influência ('+(E&&E.soi/1000).toFixed(0)+' km)');
const v=S.launch(w,{name:'l',parts:[{pid:'tank_s',x:-1,y:0,stage:99},{pid:'pod',x:-1,y:2,stage:99},{pid:'leg',x:-2,y:0,stage:99},{pid:'leg',x:1,y:0,stage:99}]});
v.body='eos'; v.landed=false; v.age=10; v.sas='off'; v.x=E.radius+100; v.y=0; v.vx=0; v.vy=0; v.ang=-Math.PI/2; v.landed=false;
for(let i=0;i<200000&&!v.dead&&!v.landed;i++) S.stepWorld(w,0.05,{rot:0});
check(v.landed&&!v.dead,'módulo com pernas cai de 100 m na gravidade de Eos e pousa ('+(v.dead?v.reason:'ok')+')');
process.exit(ok?0:1);
