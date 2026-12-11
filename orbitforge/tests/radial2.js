// Queda vertical pura (momento angular 0) continua sendo órbita LIGADA (energia negativa), com periastro dentro do corpo.
const path='../app/src/main/assets/www/';
const D=require(path+'data.js'), Sim=require(path+'sim.js');
const cfg=Sim.buildConfig(D,[]),w=Sim.makeWorld(cfg),B=w.bodies.luna;let ok=true;
for(const [alt,vr] of [[3000,-40],[50000,-100],[500,-5],[100000,0]]){
  const el=Sim.elementsFrom(B,0,B.radius+alt,0,vr);
  const good=el.bound&&isFinite(el.apAlt)&&el.peAlt<0&&el.apAlt>=alt-1;
  if(!good)ok=false;console.log(good?'PASS':'FAIL','alt',alt,'vr',vr,'bound',el.bound,'apAlt',el.apAlt.toFixed(0),'peAlt',el.peAlt.toFixed(0));
}
// órbita circular e elíptica continuam iguais
const mu=B.mu,r=B.radius+50000,e1=Sim.elementsFrom(B,0,r,-Math.sqrt(mu/r),0);
if(!(e1.bound&&e1.e<1e-6))ok=false;console.log(e1.bound&&e1.e<1e-6?'PASS':'FAIL','circular e',e1.e.toExponential(2));
console.log(ok?'OK':'FAIL');process.exit(ok?0:1);
