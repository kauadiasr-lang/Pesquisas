// Nós de manobra: queima prógrada no periastro eleva o apoastro como previsto por vis-viva e é consistente com a simulação.
const path='../app/src/main/assets/www/';
const D=require(path+'data.js'), S=require(path+'sim.js');
let ok=true; const check=(c,m)=>{ if(!c) ok=false; console.log((c?'PASS ':'FAIL ')+m); };
const w=S.makeWorld(S.buildConfig(D,[])), T=w.bodies.terra, r=T.radius+100000, sp=Math.sqrt(T.mu/r);
const el=S.elementsFrom(T,r,0,0,sp);
check(Math.abs(el.e)<1e-6&&Math.abs(el.a-r)<1,'elementsFrom: órbita circular');
const st=S.stateAtNu(el,1.0); check(Math.abs(Math.hypot(st.x,st.y)-r)<1&&Math.abs(Math.hypot(st.vx,st.vy)-sp)<1e-6,'stateAtNu: ponto na circular');
const e2=S.applyNode(T,el,{nu:0,pro:300,rad:0});
const vp=sp+300, aExp=1/(2/r-vp*vp/T.mu);
check(Math.abs(e2.a-aExp)/aExp<1e-9,'applyNode: semi-eixo pelo vis-viva');
check(e2.apAlt>el.apAlt+500000,'apoastro sobe ('+(e2.apAlt/1000).toFixed(0)+' km)');
const el3=S.elementsFrom(T,r,0,0,vp); const s3=S.stateAtNu(el3,2.0), el4=S.elementsFrom(T,s3.x,s3.y,s3.vx,s3.vy);
check(Math.abs(el4.e-el3.e)<1e-9&&Math.abs(el4.a-el3.a)/el3.a<1e-9,'estado ↔ elementos consistente');
const lander={name:'x',parts:[{pid:'pod',x:-1,y:0,stage:99}]}; const v=S.launch(w,lander); v.landed=false; v.age=10; v.sas='off';
v.x=r; v.y=0; v.vx=0; v.vy=sp+300;
let maxAlt=0; for(let i=0;i<3000;i++){ S.stepWorld(w,5,{rot:0}); maxAlt=Math.max(maxAlt,Math.hypot(v.x,v.y)-T.radius); }
check(Math.abs(maxAlt-e2.apAlt)<2000,'apoastro simulado ('+(maxAlt/1000).toFixed(1)+' km) = previsto ('+(e2.apAlt/1000).toFixed(1)+' km)');
process.exit(ok?0:1);
