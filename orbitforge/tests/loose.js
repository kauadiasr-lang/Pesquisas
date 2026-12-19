// peças soltas no projeto: não impedem o lançamento, viram pedaços próprios e caem; o foguete fica na plataforma
const path='../app/src/main/assets/www/';
const D=require(path+'data.js'), S=require(path+'sim.js');
let ok=true; const check=(c,m)=>{ if(!c) ok=false; console.log((c?'PASS ':'FAIL ')+m); };
const cfg=S.buildConfig(D,[]);
const rocket=[{pid:'eng_hawk',x:-1,y:0,stage:0},{pid:'tank_l',x:-1,y:1,stage:99},{pid:'pod',x:-1,y:5,stage:99}];
const des={name:'L',parts:rocket.concat([{pid:'tank_s',x:6,y:6,stage:99},{pid:'tank_s',x:-9,y:0,stage:99}])};
const w0=S.makeWorld(cfg);
check(!S.validateDesign(w0,des).length,'projeto com peças soltas é válido ('+S.validateDesign(w0,des).join('; ')+')');
check(S.designWarnings(w0,des).some(x=>/soltos/.test(x)),'aviso de peças soltas antes do lançamento');
check(!S.designWarnings(w0,{name:'x',parts:rocket}).some(x=>/soltos/.test(x)),'sem aviso quando tudo está ligado');
const w=S.makeWorld(cfg), v=S.launch(w,des);
check(w.vessels.length===3,'3 naves: foguete + 2 peças soltas ('+w.vessels.length+')');
check(w.active===v&&v.parts.some(p=>p.def.type==='pod'),'a nave ativa é a que tem a cápsula');
check(v.landed,'o foguete continua na plataforma');
const r0=Math.hypot(v.x,v.y), loose=w.vessels.filter(k=>k!==v), h0=loose.map(k=>Math.hypot(k.x,k.y));
for(let i=0;i<200;i++) S.stepWorld(w,1/60,{rot:0,throttle:0});
check(!v.dead&&v.landed&&Math.abs(Math.hypot(v.x,v.y)-r0)<0.3,'o foguete não se moveu ('+(Math.hypot(v.x,v.y)-r0).toFixed(2)+' m)');
const hi=loose.findIndex(k=>k.parts.length===1&&h0[loose.indexOf(k)]===Math.max(...h0));
check(Math.hypot(loose[hi].x,loose[hi].y)<h0[hi]-2,'a peça solta no alto caiu ('+(Math.hypot(loose[hi].x,loose[hi].y)-h0[hi]).toFixed(1)+' m)');
check(loose.every(k=>k.name==='Peça solta'),'pedaços chamados "Peça solta"');
check(Math.abs(v.m-S.launch(S.makeWorld(cfg),{name:'r',parts:rocket}).m)<1e-6,'a massa do foguete não inclui as peças soltas');
// grupo solto COM cápsula: outra nave utilizável (nome próprio, SAS, estágios), não detrito; o maior grupo com cápsula fica ativo
{ const second=[{pid:'eng_hawk',x:-9,y:0,stage:0},{pid:'tank_s',x:-9,y:1,stage:99},{pid:'probe',x:-9,y:3,stage:99}];
  const wn=S.designWarnings(S.makeWorld(cfg),{name:'Duo',parts:rocket.concat(second)}); check(wn.some(x=>/outra nave/.test(x))&&!wn.some(x=>/vai cair/.test(x)),'aviso diz que o grupo com cápsula vira outra nave ('+wn.join(' / ')+')');
  const w=S.makeWorld(cfg), v=S.launch(w,{name:'Duo',parts:rocket.concat(second)}), k=w.vessels.find(q=>q!==v);
  check(w.active===v&&v.parts.some(p=>p.def.id==='pod'),'ativa = maior grupo com cápsula');
  check(k&&k.name==='Duo (2)','segunda nave com nome próprio ('+(k&&k.name)+')');
  check(k&&k.sas==='hold'&&!k.debris&&k.stageIdx===0,'segunda nave com SAS e estágios (stageIdx='+(k&&k.stageIdx)+')');
  for(let i=0;i<240;i++) S.stepWorld(w,1/60,{rot:0,throttle:0});
  check(!k.dead&&k.landed,'segunda nave parada na plataforma, inteira');
  w.active=k; check(S.stage(w,k)&&k.parts.some(p=>p.def.type==='engine'&&p.fired),'estágio da segunda nave acende o motor'); }
// foguetes separados no mesmo lançamento mantêm a distância do projeto e o principal fica no mesmo ponto da plataforma
{ const A=rocket, Bp=[{pid:'eng_hawk',x:9,y:0,stage:0},{pid:'tank_s',x:9,y:1,stage:99},{pid:'probe',x:9,y:3,stage:99}];
  const w=S.makeWorld(cfg), v=S.launch(w,{name:'D',parts:A.concat(Bp)}), k=w.vessels.find(q=>q!==v), R=w.bodies[v.body].radius;
  const ang=q=>Math.atan2(q.y,q.x), gap=()=>Math.abs(Math.atan2(Math.sin(ang(k)-ang(v)),Math.cos(ang(k)-ang(v))))*R;
  const w1=S.makeWorld(cfg), solo=S.launch(w1,{name:'A',parts:A});
  check(Math.abs(gap()-10)<0.15,'distância entre os foguetes = a do projeto (10 m): '+gap().toFixed(2));
  check(Math.abs(Math.atan2(Math.sin(ang(v)-ang(solo)),Math.cos(ang(v)-ang(solo))))*R<0.05,'o foguete principal fica no mesmo ponto da plataforma que sozinho');
  for(let i=0;i<600;i++) S.stepWorld(w,1/60,{rot:0,throttle:0});
  check(Math.abs(gap()-10)<0.15&&v.landed&&k.landed,'depois de 10 s continuam a 10 m, pousados ('+gap().toFixed(2)+')'); }
console.log(ok?'OK':'FALHOU'); process.exit(ok?0:1);
