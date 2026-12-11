// Testa contornos (hulls), curva de Mach, vento e peças novas (ogiva/adaptador).
const path='../app/src/main/assets/www/';
const D=require(path+'data.js'), Sim=require(path+'sim.js');
let ok=true; const check=(c,m)=>{ if(!c) ok=false; console.log((c?'PASS ':'FAIL ')+m); };
const cfg=Sim.buildConfig(D,[]), w=Sim.makeWorld(cfg);
check(Sim.machFactor(1.1)>Sim.machFactor(0.3)*1.25,'arrasto transônico maior que o subsônico');
check(Sim.machFactor(4)<Sim.machFactor(1.1),'arrasto cai no hipersônico');
const B=Object.values(w.bodies)[0];
check(Math.abs(Sim.windVec(w,B,0,B.radius+200000)[0])<1e-9,'sem vento fora da atmosfera');
check(Sim.speedOfSound(0)>330&&Sim.speedOfSound(20000)<310,'velocidade do som cai com a altitude');
check(!!cfg.parts.find(p=>p.id==='ogive')&&!!cfg.parts.find(p=>p.id==='adapter'),'peças novas existem');
const h=Sim.hullOf(cfg.parts.find(p=>p.id==='adapter'));
check(h.length===4&&h[2][0]<1&&h[3][0]>0,'adaptador tem contorno trapezoidal');
const d={name:'t',parts:[{pid:'eng_hawk',x:-1,y:0,stage:1},{pid:'tank_l',x:-1,y:1,stage:99},{pid:'adapter',x:-2,y:5,stage:99},{pid:'tank_s',x:-1,y:7,stage:99},{pid:'pod',x:-1,y:9,stage:99},{pid:'ogive',x:-1,y:11,stage:99}]};
const v=Sim.launch(w,d); check(v&&v.parts.length===6,'foguete com peças novas é montado');
process.exit(ok?0:1);
