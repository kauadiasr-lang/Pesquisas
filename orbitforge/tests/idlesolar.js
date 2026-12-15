// bateria de nave pousada que não é a ativa continua carregando (painel solar) em segundo plano
const path='../app/src/main/assets/www/';
const D=require(path+'data.js'), S=require(path+'sim.js');
let ok=true; const check=(c,m)=>{ if(!c) ok=false; console.log((c?'PASS ':'FAIL ')+m); };
const cfg=S.buildConfig(D,[]);
const des={name:'P',parts:[{pid:'pod',x:-1,y:2,stage:99},{pid:'battery',x:-1,y:1,stage:99},{pid:'solar',x:-4,y:1,stage:99},{pid:'leg',x:-1,y:-1,stage:99},{pid:'leg',x:0,y:-1,stage:99}]};
const w=S.makeWorld(cfg), a=S.launch(w,des), b=S.launch(w,des);
for(const q of [a,b]){ q.body='luna'; q.age=10; q.landed=true; q.tilt=0; }
a.surf=0.2; b.surf=Math.PI+0.2; // lados opostos: um deles pode ficar na noite, mas a Luna gira devagar
w.active=a; b.charge=b.batCap*0.1; a.charge=a.batCap*0.1;
let t0=Date.now(); for(let i=0;i<600;i++) S.stepWorld(w,1,{rot:0,throttle:0}); const ms=Date.now()-t0;
const sunA=S.sunAngleAt(w,'luna',w.t);
console.log('carga a',a.charge.toFixed(1),'b',b.charge.toFixed(1),'cap',b.batCap, 'ms',ms);
check(a.charge>a.batCap*0.1+1||b.charge>b.batCap*0.1+1,'alguma nave carregou');
// a nave do lado iluminado: a inativa deve carregar igual à ativa
const lit=[a,b].filter(q=>Math.cos(Math.atan2(q.y,q.x)-sunA)>0.3);
for(const q of lit) check(q.charge>q.batCap*0.1+1,(q===a?'ativa':'inativa')+' carregou no lado iluminado');
const bb=lit.find(q=>q!==w.active); if(bb&&lit.length===2) check(Math.abs(a.charge-b.charge)<a.batCap*0.05,'ativa e inativa carregam igual');
check(ms<2000,'sem travar ('+ms+' ms para 600 s simulados)');
process.exit(ok?0:1);
