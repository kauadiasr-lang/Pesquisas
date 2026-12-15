// Passe de animações e partículas 0.32.30:
// explosão continua animando depois da queda (antes congelava no 1º quadro) e fica no lugar da queda (antes escorregava ~70 m/s com a rotação do planeta);
// reentrada é uma bainha contínua de plasma (poucos preenchimentos), não ~60 fios que pareciam cabelo;
// teto de partículas; separação de estágio solta fumaça no desacoplador e sacode a câmera; pouso solta poeira e sacode;
// sem tremor com "reduzir movimento"; janela de fim de voo anima só na abertura.
const {chromium}=require('playwright');
const URL='file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0&guide=0';
(async()=>{const b=await chromium.launch();let bad=0;const er=[];const chk=(c,m)=>{if(!c){console.log('FAIL fx:',m);bad++}};
const page=async(o)=>{const p=await (await b.newContext({viewport:{width:390,height:780},isMobile:true,hasTouch:true,locale:'pt-BR',...(o||{})})).newPage();p.on('pageerror',e=>er.push(e.message));
  await p.addInitScript(()=>{let s=11;Math.random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}});
  await p.goto(URL);await p.waitForTimeout(300);await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.guide=99;__dev.go('flight')});await p.waitForTimeout(500);return p};

// 1) explosão: continua animando e fica no lugar
{const p=await page();
 await p.evaluate(()=>{const F=__dev.F,w=F.w;window.__c=null;for(const q of w.vessels){q.dead=true;q._boom=false;q.blasts=[{x:q.x,y:q.y,m:4000,s:3,d:0}];if(q===w.active)window.__c={x:q.x,y:q.y,t:w.t}}});
 await p.waitForTimeout(400);
 const a=await p.evaluate(()=>{const F=__dev.F;return{over:!!F.over,life:F.fx.filter(q=>q.k==='smoke').map(q=>q.life)}});
 await p.waitForTimeout(700);
 const r=await p.evaluate(()=>{const F=__dev.F,v=F.w.active,B=F.w.bodies[v.body],om=B.omega||0,sm=F.fx.filter(q=>q.k==='smoke'&&q.life>0);
   // ponto da queda acompanha o chão (gira com o planeta) e a câmera está parada nele: mede a deriva relativa ao chão
   const life=sm.map(q=>q.life);let cx=0,cy=0;for(const q of sm){cx+=q.x;cy+=q.y}cx/=sm.length||1;cy/=sm.length||1;
   return{life,n:sm.length,dx:cx-v.x,dy:cy-v.y,cnt:F.fx.length}});
 chk(a.over,'queda deveria encerrar o voo (F.over)');
 chk(a.life.length>0&&r.life.length>0,'explosão sem fumaça');
 const adv=r.life.length&&a.life.length?Math.max(...r.life)-Math.max(...a.life):0;
 chk(adv>0.4,'explosão congelou depois da queda: fumaça avançou só '+adv.toFixed(2)+' s em 0,7 s');
 const dr=Math.hypot(r.dx,r.dy);chk(dr<40,'nuvem da explosão escorregou '+dr.toFixed(0)+' m do ponto da queda');
 await p.context().close()}

// 2) teto de partículas com muitas explosões ao mesmo tempo
{const p=await page();
 await p.evaluate(()=>{const F=__dev.F,w=F.w;for(const q of w.vessels){q.dead=true;q._boom=false;q.blasts=Array.from({length:40},(_, i)=>({x:q.x+i,y:q.y+i,m:8000,s:4,d:i*0.01}))}});
 let mx=0;for(let i=0;i<6;i++){await p.waitForTimeout(120);mx=Math.max(mx,await p.evaluate(()=>__dev.F.fx.length))}
 chk(mx<=620,'partículas acima do teto: '+mx);chk(mx>100,'explosões múltiplas sem partículas: '+mx);
 await p.context().close()}

// 3) reentrada: bainha contínua, não fios
{const p=await page();
 await p.evaluate(()=>{const o=OFGfx.world;OFGfx.world=function(){window.__args=arguments;return o.apply(this,arguments)};window.__o=o});
 await p.evaluate(()=>{document.querySelectorAll('.overlay').forEach(m=>m.remove());const F=__dev.F,v=F.w.active,B=F.w.bodies[v.body];v.landed=false;v.heatTol=1e9;v.x=0;v.y=B.radius+45000;v.vx=7500;v.vy=-200;v.T=900;F.zoom=0.07});
 await p.waitForTimeout(400);
 const r=await p.evaluate(()=>{const F=__dev.F,v=F.w.active;F.paused=true;const P=CanvasRenderingContext2D.prototype,o={fill:P.fill,stroke:P.stroke};let n=0;P.fill=function(){n++;return o.fill.apply(this,arguments)};P.stroke=function(){n++;return o.stroke.apply(this,arguments)};
   const cnt=()=>{n=0;F.fx=[];__o.apply(OFGfx,__args);return n};const vx=v.vx,vy=v.vy;v.T=2100;const hot=cnt();v.T=300;v.vx=0;v.vy=0;const cold=cnt();v.vx=vx;v.vy=vy;P.fill=o.fill;P.stroke=o.stroke;return{hot,cold}});
 chk(r.hot-r.cold<=20,'reentrada desenhada em fios ('+(r.hot-r.cold)+' traços/preenchimentos a mais; antes eram ~65, esperado ≤20)');
 chk(r.hot>r.cold,'reentrada sem plasma');
 await p.context().close()}

// 4) separação de estágio: fumaça no desacoplador e tranco na câmera
{const p=await page();
 await p.evaluate(()=>{const v=__dev.F.w.active;document.querySelector('[data-act=stage]').click();v.throttle=1});await p.waitForTimeout(3000);
 const r=await p.evaluate(()=>new Promise(res=>{const F=__dev.F,v=F.w.active;const dec=v.parts.filter(q=>q.def.type==='decoupler'&&!q.fired);const n0=F.fx.length;document.querySelector('[data-act=stage]').click();
   let mt=0;const t0=performance.now();const loop=()=>{mt=Math.max(mt,F.trauma||0);if(performance.now()-t0<250)requestAnimationFrame(loop);else{const fired=dec.filter(q=>q.fired);let near=0;
     for(const d of fired){for(const u of F.w.vessels){if(!u.parts.includes(d))continue;const o=__dev.Sim.rot(d.lx,d.ly,u.ang),x=u.x+o[0],y=u.y+o[1];near+=F.fx.filter(q=>q.k==='smoke'&&!q.hot&&Math.hypot(q.x-x,q.y-y)<25).length}}
     res({fired:fired.length,near,mt})}};loop()}));
 chk(r.fired>0,'separação não disparou o desacoplador');
 chk(r.near>=6,'separação sem fumaça no desacoplador ('+r.near+')');chk(r.mt>0.1,'separação sem tranco na câmera (trauma '+r.mt.toFixed(3)+')');
 await p.context().close()}

// 5) pouso: poeira e tranco; 6) reduzir movimento: sem tremor
for(const red of [false,true]){const p=await page(red?{reducedMotion:'reduce'}:{});
 await p.evaluate(()=>{const F=__dev.F,w=F.w,v=w.active,B=w.bodies[v.body];const r=Math.hypot(v.x,v.y),ux=v.x/r,uy=v.y/r;v.landed=false;v.x+=ux*6;v.y+=uy*6;const om=B.omega||0;v.vx=-om*v.y-ux*5;v.vy=om*v.x-uy*5;v.throttle=0;
   window.__tr=0;window.__du=0;const t0=performance.now();const loop=()=>{__tr=Math.max(__tr,F.trauma||0);__du=Math.max(__du,F.fx.filter(q=>q.k==='dust').length);if(performance.now()-t0<1500)requestAnimationFrame(loop)};loop()});
 await p.waitForTimeout(1700);
 const r=await p.evaluate(()=>({landed:__dev.F.w.active.landed,dead:__dev.F.w.active.dead,tr:__tr,du:__du,sh:typeof OFGfx.shakePx==='function'?OFGfx.shakePx({trauma:0.5},2):-1}));
 const tag=red?' (reduzir movimento)':'';
 chk(r.landed&&!r.dead,'pouso de teste falhou'+tag);chk(r.du>=8,'pouso sem poeira ('+r.du+')'+tag);
 if(!red){chk(r.tr>0.1,'pouso sem tranco na câmera');chk(r.sh>0,'tranco não desloca a câmera')}
 else chk(r.sh===0,'"reduzir movimento" ainda sacode a câmera ('+r.sh+' px)');
 await p.context().close()}

// 7) janela de fim de voo anima só na abertura
{const p=await page();
 await p.evaluate(()=>{const F=__dev.F;for(const q of F.w.vessels){q.dead=true;q._boom=false;q.blasts=[{x:q.x,y:q.y,m:1000,s:2,d:0}]}});
 const seen=await p.evaluate(()=>new Promise(res=>{let ent=false;const t0=performance.now();const loop=()=>{const o=document.querySelector('#main .overlay');if(o&&o.classList.contains('enter'))ent=true;if(performance.now()-t0<3000)requestAnimationFrame(loop);else res({ent,left:!!document.querySelector('#main .overlay.enter'),has:!!document.querySelector('#main .overlay')})};loop()}));
 chk(seen.has,'janela de fim de voo não abriu');chk(seen.ent,'janela sem animação de entrada');chk(!seen.left,'classe de entrada ficou presa (reanimaria)');
 await p.context().close()}

chk(!er.length,'erros de página: '+er.slice(0,3).join(' | '));
await b.close();if(bad){console.log('fx: '+bad+' falha(s)');process.exit(1)}console.log('fx: OK');})();
