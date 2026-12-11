// Δv restante do estágio atual coincide com a análise por estágio (antes de queimar) e cai ao queimar.
const path='../app/src/main/assets/www/';
const D=require(path+'data.js'), S=require(path+'sim.js');
let ok=true; const check=(c,m)=>{ if(!c) ok=false; console.log((c?'PASS ':'FAIL ')+m); };
const cfg=S.buildConfig(D,[]), w=S.makeWorld(cfg), rows=S.stageAnalysis(w,D.designs[0]);
const v=S.launch(w,D.designs[0]); check(S.currentDv(w,v)===null,'sem motor ativo: null'); S.stage(w,v); v.throttle=1;
const d0=S.currentDv(w,v); check(Math.abs(d0-rows[0].dv)/rows[0].dv<0.01,'Δv do 1º estágio = análise ('+d0.toFixed(0)+' vs '+rows[0].dv.toFixed(0)+')');
for(let i=0;i<400;i++) S.stepWorld(w,0.05,{rot:0});
const d1=S.currentDv(w,v); check(d1<d0-300,'Δv cai ao queimar ('+d1.toFixed(0)+' m/s)');
process.exit(ok?0:1);
