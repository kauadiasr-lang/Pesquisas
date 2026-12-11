// Dica de superaquecimento aparece (uma vez) quando a temperatura passa de 75% da tolerância em voo.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={h_stage:1};__dev.go('build')});await p.tap('[data-act=launch]');await p.waitForTimeout(700);
await p.evaluate(()=>{const w=__dev.F.w,V=w.active,B=w.bodies[w.rootId],R=B.radius+30000;V.landed=false;V.x=0;V.y=R;V.vx=-1200;V.vy=0;V.throttle=0;V.T=0.9*V.heatTol;});await p.waitForTimeout(1200);
const r=await p.evaluate(()=>({txt:document.querySelector('#coach').textContent,show:document.querySelector('#coach').classList.contains('show'),saved:!!__dev.save.hints.h_heat}));
console.log(JSON.stringify(r),errs);const ok=r.saved&&/uperaquec|verheat/.test(r.txt)&&!errs.length;console.log(ok?'OK   ht':'FAIL ht');await b.close();process.exit(ok?0:1)})();
