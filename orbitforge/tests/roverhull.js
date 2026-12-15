// roda tem contorno redondo (não a caixa da célula) e a cabine compacta de rover funciona
const path='../app/src/main/assets/www/';
const D=require(path+'data.js'), S=require(path+'sim.js');
let ok=true; const check=(c,m)=>{ if(!c) ok=false; console.log((c?'PASS ':'FAIL ')+m); };
const cfg=S.buildConfig(D,[]);
const mini=D.parts.find(p=>p.id==='rover_mini'), cab=D.parts.find(p=>p.id==='rover_cab');
check(mini&&mini.w===1&&mini.h===1&&mini.cost>cab.cost&&mini.dryMass<cab.dryMass,'cabine compacta: 1×1, mais leve e mais cara que a cabine comum ('+mini.cost+' > '+cab.cost+')');
const hs=S.hullOf(D.parts.find(p=>p.id==='wheel_s')); check(hs.length>=10,'roda tem contorno redondo ('+hs.length+' pontos)');
const w=S.makeWorld(cfg);
const big=S.launch(w,{name:'A',parts:[{pid:'rover_cab',x:-1,y:1,stage:99},{pid:'wheel_s',x:-1,y:0,stage:99},{pid:'wheel_s',x:0,y:0,stage:99}]});
check(big.baseX1-big.baseX0<1.95&&big.baseX1-big.baseX0>1.0,'base de apoio = contato real dos pneus ('+(big.baseX1-big.baseX0).toFixed(2)+' m, não 2,0)');
const sm=S.launch(w,{name:'M',parts:[{pid:'rover_mini',x:0,y:1,stage:99},{pid:'wheel_s',x:0,y:0,stage:99}]});
check(sm.hasCab&&sm.driveF>0,'cabine compacta comanda as rodas'); check(sm.m<big.m,'rover compacto é mais leve ('+Math.round(sm.m)+' < '+Math.round(big.m)+' kg)');
process.exit(ok?0:1);
