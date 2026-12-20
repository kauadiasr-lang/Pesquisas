// Contato nave–nave segue o contorno traçado da arte (0.32.35): o canto vazio de baixo da antena-espelho (prato largo em cima, mastro fino embaixo)
// não pode estar dentro de nenhum círculo de contato; antes os círculos cobriam a célula inteira. E o prato continua coberto.
const path='../app/src/main/assets/www/';const D=require(path+'data.js'),S=require(path+'sim.js');
let ok=true;const check=(c,m)=>{if(!c)ok=false;console.log((c?'PASS ':'FAIL ')+m)};
const w=S.makeWorld(S.buildConfig(D,[]));const v=S.launch(w,{name:'m',parts:[{pid:'probe',x:1,y:0,stage:99},{pid:'ant_mirror',x:0,y:1,stage:99}] /* antena presa pela base (0.35.1) */});v.ang=0;
const def=D.parts.find(p=>p.id==='ant_mirror'),p=v.parts.find(q=>q.def.id==='ant_mirror'),C=S.contactCircles(v);
const at=(u,vv)=>[v.x+p.lx+(u-0.5)*def.w,v.y+p.ly+(vv-0.5)*def.h],inside=q=>C.some(c=>Math.hypot(c[0]-q[0],c[1]-q[1])<c[2]);
check(!inside(at(0.08,0.12))&&!inside(at(0.92,0.12)),'cantos vazios embaixo do prato ficam fora do contato ('+C.length+' círculos)');
check(inside(at(0.5,0.75))&&inside(at(0.5,0.1)),'prato e mastro continuam com contato');
// e o chão: a broca apoia nas sapatas, de pé
const w2=S.makeWorld(S.buildConfig(D,[]));const d=S.launch(w2,{name:'d',parts:[{pid:'drill_reg',x:-1,y:0,stage:99},{pid:'tank_l',x:-1,y:4,stage:99},{pid:'probe',x:0,y:8,stage:99}]});
check(d.baseX1-d.baseX0>2,'torre de perfuração apoia nas duas sapatas (base '+(d.baseX1-d.baseX0).toFixed(2)+' m)');
process.exit(ok?0:1);
