// Determinismo: mesma entrada = mesmo voo; e o resultado quase não depende do tamanho do quadro (30, 60, 144 fps)
const D=require('../app/src/main/assets/www/data.js'),S=require('../app/src/main/assets/www/sim.js');
function run(fps){const w=S.makeWorld(S.buildConfig(D,[]));const v=S.launch(w,D.designs[0]);S.stage(w,v);v.throttle=1;const dt=1/fps;
 for(let t=0;t<60;t+=dt){S.stepWorld(w,dt,{rot:0});if(Math.abs(t-25)<dt/2&&v.stageIdx<99)S.stage(w,v)}
 return {alt:Math.hypot(v.x,v.y)-600000,vx:v.vx,vy:v.vy,m:v.m,dead:v.dead}}
const a=run(60),b=run(60);let bad=0;
if(JSON.stringify(a)!==JSON.stringify(b)){bad++;console.log('FAIL det: duas execuções iguais divergem',a,b)}
for(const f of [30,144]){const c=run(f);const e=Math.abs(c.alt-a.alt),ev=Math.hypot(c.vx-a.vx,c.vy-a.vy);console.log(f,'fps: dalt',e.toFixed(1),'m  dv',ev.toFixed(2),'m/s  (alt',a.alt.toFixed(0),')');if(e>Math.max(30,a.alt*0.02)||ev>3){bad++;console.log('FAIL det: depende do fps a '+f)}}
// órbita: 1 hora de jogo em quadros de 1/30 s, 1/60 s e 1/5 s (aceleração de tempo) dão a mesma posição
function orb(dt){const w=S.makeWorld(S.buildConfig(D,[]));const v=S.launch(w,D.designs[0]);const B=w.bodies.terra,r=B.radius+300000,sp=Math.sqrt(B.mu/r);v.landed=false;v.x=r;v.y=0;v.vx=0;v.vy=sp;v.ang=0;v.sas='off';v.throttle=0;
 for(let t=0;t<3600;t+=dt)S.stepWorld(w,dt,{rot:0});return [v.x,v.y]}
const o1=orb(1/60);for(const dt of [1/30,0.2,1]){const o=orb(dt),e=Math.hypot(o[0]-o1[0],o[1]-o1[1]);console.log('órbita dt',dt.toFixed(3),'erro',e.toFixed(1),'m');if(e>500){bad++;console.log('FAIL det: órbita depende do passo')}}
console.log(bad?'FAIL det':'OK   det');process.exit(bad?1:0);
