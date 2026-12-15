// apoio no relevo: nave larga pousada encosta nas duas pontas da base (sem flutuar de um lado nem enterrar do outro)
const path='../app/src/main/assets/www/';
const D=require(path+'data.js'), S=require(path+'sim.js');
let ok=true; const check=(c,m)=>{ if(!c) ok=false; console.log((c?'PASS ':'FAIL ')+m); };
const cfg=S.buildConfig(D,[]);
const des={name:'W',parts:[{pid:'leg',x:-4,y:0,stage:99},{pid:'leg',x:3,y:0,stage:99},{pid:'truss_h8',x:-4,y:2,stage:99},{pid:'pod',x:-1,y:3,stage:99}]};
function clear(v,w,B){ const ph=Math.atan2(v.y,v.x),R=B.radius,res=[]; for(const q of v.lowPts){ const [ox,oy]=S.rot(q[0],q[1],v.ang); const px=v.x+ox,py=v.y+oy; res.push(Math.hypot(px,py)-S.groundR(w,B,Math.atan2(py,px))); } return res; }
let worst=0,hover=0,n=0;
for(const bid of ['luna','mira','rusta','vulc']){ const w0=S.makeWorld(cfg); if(!w0.bodies[bid]) continue;
  for(let k=0;k<12;k++){ const w=S.makeWorld(cfg), v=S.launch(w,des), B=w.bodies[bid]; v.body=bid; v.age=10; w.active=v; v.landed=false; const ph=0.3+k*0.517; const g=S.groundR(w,B,ph);
    v.x=(g+6)*Math.cos(ph); v.y=(g+6)*Math.sin(ph); v.vx=-B.omega*v.y; v.vy=B.omega*v.x; v.ang=ph-Math.PI/2; v.angVel=0; v.sas='off';
    for(let i=0;i<4000&&!v.landed&&!v.dead;i++) S.stepWorld(w,0.02,{rot:0,throttle:0});
    if(v.dead||!v.landed) continue; for(let i=0;i<20;i++) S.stepWorld(w,0.05,{rot:0,throttle:0});
    const c=clear(v,w,B); const mn=Math.min(...c), mx=Math.min(...c.filter((x,i)=>true)); n++; worst=Math.min(worst,mn); const ends=c.slice(0,6); hover=Math.max(hover,Math.min(...c)); }
}
console.log('casos',n,'pior penetração',worst.toFixed(2),'m; maior folga mínima',hover.toFixed(2),'m');
check(n>=20,'casos pousados ('+n+')'); check(worst>-0.35,'nenhum ponto da base entra no chão (>0,35 m)'); check(hover<0.5,'a base sempre toca o chão (folga mínima <0,5 m)');
process.exit(ok?0:1);
