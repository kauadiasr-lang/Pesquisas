// separação por porta ajustável, colisão entre estágios (pouso suave, batida forte quebra) e jato empurrando estágios soltos
const path='../app/src/main/assets/www/';
const D=require(path+'data.js'), S=require(path+'sim.js');
let ok=true; const check=(c,m)=>{ if(!c) ok=false; console.log((c?'PASS ':'FAIL ')+m); };
const cfg=S.buildConfig(D,[]);
const stack=sep=>({name:'S',parts:[{pid:'tank_l',x:-1,y:0,stage:99},{pid:'port',x:-1,y:4,stage:99,sep},{pid:'probe',x:-1,y:5,stage:99},{pid:'ant_s',x:-1,y:6,stage:99}]});
function sepTest(sep){ const w=S.makeWorld(cfg), v=S.launch(w,stack(sep)); v.landed=false; const B=w.bodies.terra; v.x=0; v.y=B.radius+3e5; v.vx=-Math.sqrt(B.mu/v.y); v.vy=0; v.ang=0; v.age=10;
  v.parts.find(p=>p.def.port).docked=true; const ok1=S.undock(w,v); const k=w.vessels.find(q=>q!==v); return {ok1,w,v,k, rel: k? Math.hypot(k.vx-v.vx,k.vy-v.vy):0}; }
{ const a=sepTest(), b=sepTest(4), c=sepTest(0); check(a.ok1,'desacopla pela porta');
  check(a.rel>0.6&&a.rel<1.6,'padrão ≈1 m/s relativo ('+a.rel.toFixed(2)+')'); check(Math.abs(b.rel-4)<0.5,'força 4 → ≈4 m/s ('+b.rel.toFixed(2)+')'); check(c.rel<0.2,'força 0 → sem empurrão ('+c.rel.toFixed(2)+')');
  // a parte de cima sobe (v.y é o eixo "para cima" = +y quando ang=0)
  const top=a.k.y>a.v.y?a.k:a.v, bot=top===a.k?a.v:a.k; check(top.vy-bot.vy>0.5,'a parte superior é arremessada para cima'); }
// nave nova da Luna: rover cai devagar sobre um estágio pousado e fica em cima (sem atravessar)
{ const w=S.makeWorld(cfg), L=w.bodies.luna; const st=S.launch(w,{name:'E',parts:[{pid:'tank_l',x:-1,y:0,stage:99},{pid:'pod',x:-1,y:4,stage:99}]}); const rv=S.launch(w,{name:'R',parts:[{pid:'pod',x:-1,y:0,stage:99}]});
  for(const q of [st,rv]){ q.body='luna'; q.age=10; } const ph=0.5; st.surf=ph; st.landed=true; st.tilt=0; S.stepWorld(w,0.05,{rot:0});
  const top=st.y*Math.sin(ph)+st.x*Math.cos(ph); rv.landed=false; const R=Math.hypot(st.x,st.y)+12; rv.x=R*Math.cos(ph); rv.y=R*Math.sin(ph); rv.vx=-L.omega*rv.y; rv.vy=L.omega*rv.x; /* cai com a velocidade do chão (a Luna agora gira, travada por maré) */ rv.ang=ph-Math.PI/2; w.active=rv;
  let dead=false; for(let i=0;i<400&&!rv.dead;i++) S.stepWorld(w,0.05,{rot:0});
  const dr=Math.hypot(rv.x,rv.y)-Math.hypot(st.x,st.y); check(!rv.dead&&!st.dead,'queda suave de ~8 m na Luna não destrói'); check(dr>4,'o rover ficou em cima do estágio ('+dr.toFixed(1)+' m acima do centro dele)'); check(rv.landed&&rv.rideOn===st.id,'e passou a contar como pousado sobre ele (pode dirigir)'); }
// soltar pela porta com tudo pousado: a parte de cima NÃO desce para o chão (sem teleporte)
{ const w=S.makeWorld(cfg), L=w.bodies.luna, v=S.launch(w,stack(1)); v.body='luna'; v.surf=0.5; v.landed=true; v.tilt=0; v.age=10; w.active=v; S.stepWorld(w,0.05,{rot:0}); const r0=Math.hypot(v.x,v.y); v.parts.find(p=>p.def.port).docked=true; S.undock(w,v);
  const up=w.vessels.find(q=>q!==v&&q.parts.some(p=>p.def.id==='probe'))||v, lo=w.vessels.find(q=>q.parts.some(p=>p.def.id==='tank_l'));
  for(let i=0;i<300;i++) S.stepWorld(w,0.05,{rot:0}); const top=w.vessels.find(q=>q.parts.some(p=>p.def.id==='probe')), bot=w.vessels.find(q=>q.parts.some(p=>p.def.id==='tank_l'));
  check(!top.dead&&!bot.dead,'separar pousado não destrói'); const h=Math.hypot(top.x,top.y)-Math.hypot(bot.x,bot.y); check(h>2.5,'a parte de cima ficou em cima da de baixo ('+h.toFixed(1)+' m entre centros)'); }
// batida forte quebra
{ const w=S.makeWorld(cfg), a=S.launch(w,D.designs[0]), b=S.launch(w,D.designs[0]); w.t+=100; a.landed=false; b.landed=false; b.x=a.x+1; b.y=a.y; b.vx=30; S.collideVessels(w,[a,b]); check(a.dead&&b.dead,'colisão rápida entre estágios destrói'); }
// jato empurra estágio solto que fica atrás do bocal
{ const run=burn=>{ const w=S.makeWorld(cfg), v=S.launch(w,{name:'F',parts:[{pid:'eng_hawk',x:-1,y:0,stage:0},{pid:'tank_l',x:-1,y:1,stage:99},{pid:'probe',x:-1,y:5,stage:99}]}), d=S.launch(w,{name:'D',parts:[{pid:'probe',x:-1,y:0,stage:99},{pid:'tank_s',x:-1,y:1,stage:99}]});
    const B=w.bodies.terra; for(const q of [v,d]){q.landed=false;q.age=10;q.ang=0;q.vx=0;q.vy=0;q.x=0;q.y=B.radius+2e5;q.sas='off';} d.y=v.y-9; w.active=v; v.born=d.born=-999;
    if(burn){ v.parts.filter(p=>p.def.type==='engine').forEach(p=>{p.active=true;p.fired=true;}); v.throttle=1; }
    for(let i=0;i<10;i++) S.stepWorld(w,0.05,{rot:0,throttle:burn?1:0}); return {vy:d.vy,d,v}; };
  const a=run(false), b=run(true); check(b.v.thrustN>0,'motor aceso (empuxo '+Math.round(b.v.thrustN)+' N)'); check(b.vy<a.vy-0.2,'o jato empurra o estágio solto para trás ('+(b.vy-a.vy).toFixed(2)+' m/s a mais)'); }
process.exit(ok?0:1);
