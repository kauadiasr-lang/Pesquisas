// Aceleração de tempo máxima rumo ao planeta não destrói a nave num único quadro: o salto é limitado e o jogador tem janela de reação na entrada da atmosfera.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={h_stage:1,h_turn:1,h_orbit:1,h_land:1,h_heat:1,h_maxq:1};__dev.go('build')});await p.tap('[data-act=launch]');await p.waitForTimeout(600);
await p.evaluate(()=>{const w=__dev.F.w,V=w.active,B=w.bodies[w.rootId];V.landed=false;V.x=0;V.y=B.radius+300000;V.vx=0;V.vy=-300;V.throttle=0;V.age=100});
for(let i=0;i<8;i++){await p.tap('[data-act=wup]');await p.waitForTimeout(40)}
const samples=[];for(let i=0;i<60;i++){await p.waitForTimeout(100);samples.push(await p.evaluate(()=>{const w=__dev.F.w,V=w.active,B=w.bodies[w.rootId];return {alt:(Math.hypot(V.x,V.y)-B.radius)/1000,dead:!!V.dead}}));if(samples[samples.length-1].dead)break}
const above=samples.filter(s=>s.alt>20&&s.alt<120&&!s.dead).length;const toast=await p.evaluate(()=>[...document.querySelectorAll('.toast,#toast')].map(e=>e.textContent).join('|'));
console.log('amostras vivas entre 20 e 120 km (janela de reação):',above,'de',samples.length,toast.slice(0,80),errs);
const ok=above>=4&&!errs.length;console.log(ok?'OK   wl':'FAIL wl');await b.close();process.exit(ok?0:1)})();
