// Dica de pouso (h_land): descendo >30 m/s abaixo de 2,5 km com motor ativo e sem paraquedas, aparece uma vez.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={h_stage:1};__dev.go('build')});await p.tap('[data-act=launch]');await p.waitForTimeout(700);
await p.tap('#bstage');await p.waitForTimeout(300);
await p.evaluate(()=>{const w=__dev.F.w,V=w.active,B=w.bodies[w.rootId];V.parts=V.parts.filter(q=>q.def.type!=='chute');V.landed=false;V.x=0;V.y=B.radius+2000;V.vx=0;V.vy=-120;V.throttle=0;});await p.waitForTimeout(900);
const r=await p.evaluate(()=>({txt:document.querySelector('#coach').textContent,saved:!!__dev.save.hints.h_land}));
console.log(JSON.stringify(r),errs);const ok=r.saved&&/Ground|Chão/.test(r.txt)&&!errs.length;console.log(ok?'OK   hl':'FAIL hl');await b.close();process.exit(ok?0:1)})();
