// Dica de pressão máxima (Max-Q) aparece antes do superaquecimento crítico.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={h_stage:1};__dev.go('build')});await p.tap('[data-act=launch]');await p.waitForTimeout(700);
await p.evaluate(()=>{const w=__dev.F.w,V=w.active,B=w.bodies[w.rootId],R=B.radius+10000;V.landed=false;V.x=0;V.y=R;V.vx=400;V.vy=0;V.throttle=1;V.T=0.55*V.heatTol;});await p.waitForTimeout(1200);
const r=await p.evaluate(()=>({txt:document.querySelector('#coach').textContent,show:document.querySelector('#coach').classList.contains('show'),saved:!!__dev.save.hints.h_maxq}));
console.log(JSON.stringify(r),errs);const ok=r.saved&&/Pressão máxima|Max-Q/.test(r.txt)&&!errs.length;console.log(ok?'OK   mq':'FAIL mq');await b.close();process.exit(ok?0:1)})();
