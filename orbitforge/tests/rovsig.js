// Rover só anda com sinal; nave no fundo de uma cratera não perde o enlace por causa do relevo
const path='../app/src/main/assets/www/';
const D=require(path+'data.js'), S=require(path+'sim.js');
let ok=true; const check=(c,m)=>{ if(!c) ok=false; console.log((c?'PASS ':'FAIL ')+m); };
const cfg=S.buildConfig(D,[]);
const rover={name:'R',parts:[{pid:'rover_cab',x:-1,y:1,stage:99},{pid:'wheel_s',x:-1,y:0,stage:99},{pid:'wheel_s',x:0,y:0,stage:99},{pid:'ant_rv',x:-1,y:2,stage:99}]};
const w=S.makeWorld(cfg), v=S.launch(w,rover), T=w.bodies.terra;
// na Terra, na pista: tem sinal -> anda
v.charge=Math.max(v.charge,1000); 
for(let i=0;i<120;i++) S.stepWorld(w,0.05,{drive:1,rot:0});
check(S.hasSignal(w,v),'rover na pista tem sinal'); check(Math.abs(v.drvV)>0.1,'com sinal o rover anda ('+v.drvV.toFixed(2)+' m/s)');
// rodas com cápsula comum (sem cabine de rover) não dirigem
{ const w0=S.makeWorld(cfg), v0=S.launch(w0,{name:'P',parts:[{pid:'pod',x:-1,y:1,stage:99},{pid:'wheel_s',x:-1,y:0,stage:99},{pid:'wheel_s',x:0,y:0,stage:99}]}); v0.charge=1000;
  for(let i=0;i<60;i++) S.stepWorld(w0,0.05,{drive:1,rot:0}); check(!(v0.driveF>0)&&Math.abs(v0.drvV||0)<1e-6,'cápsula comum não comanda rodas'); }
// leva a Luna (sem relé): sem sinal -> não anda
const w2=S.makeWorld(cfg), v2=S.launch(w2,rover), L=w2.bodies.luna; v2.body='luna'; const ph=1.0; v2.surf=ph; v2.landed=true; v2.tilt=0; v2.charge=1000; v2.age=10;
for(let i=0;i<10;i++) S.stepWorld(w2,0.05,{drive:1,rot:0});
check(!S.hasSignal(w2,v2),'rover na Luna sem relé está sem sinal');
for(let i=0;i<120;i++) S.stepWorld(w2,0.05,{drive:1,rot:0});
check(Math.abs(v2.drvV)<1e-6&&v2.drvNoSig,'sem sinal o rover não obedece');
// cratera: dois veículos com antena, um no ponto mais fundo e outro 50 km acima na vertical, têm enlace entre si
let best=0,bh=1e9; for(let i=0;i<20000;i++){ const a=i*2*Math.PI/20000, h=S.terrainH(L,a,0); if(h<bh){bh=h;best=a;} }
const w3=S.makeWorld(cfg), A=S.launch(w3,rover), Bv=S.launch(w3,{name:'Sat',parts:[{pid:'probe',x:-1,y:0,stage:99},{pid:'ant_s',x:-1,y:1,stage:99}]});
for(const q of [A,Bv]){ q.body='luna'; q.landed=false; q.charge=1000; q.age=10; }
const rA=L.radius+bh+2, rB=L.radius+50000; A.x=rA*Math.cos(best); A.y=rA*Math.sin(best); Bv.x=rB*Math.cos(best); Bv.y=rB*Math.sin(best);
const net=S.commsNet(w3); const linked=net.edges.some(e=>(e.a.id===A.id&&e.b.id===Bv.id)||(e.a.id===Bv.id&&e.b.id===A.id));
check(rA<L.radius*0.999,'o ponto mais fundo ('+Math.round(bh)+' m) fica abaixo de 0,999·raio (o caso que travava)'); check(linked,'enlace entre a nave na cratera e o relé acima');
process.exit(ok?0:1);
