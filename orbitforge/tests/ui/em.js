// Dica "combustível do estágio acabou" aparece quando o motor ativo fica sem combustível e ainda há estágios.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={h_stage:1,h_turn:1,h_heat:1,h_maxq:1};__dev.go('build')});await p.tap('[data-act=launch]');await p.waitForTimeout(600);
await p.tap('[data-act=stage]');await p.waitForTimeout(300);
await p.evaluate(()=>{const w=__dev.F.w,V=w.active,B=w.bodies[w.rootId];V.landed=false;V.x=0;V.y=B.radius+5000;V.vy=100;V.age=10;V.parts.forEach(q=>{if(q.def.type==='tank'&&q.stage!==undefined)q.fuel=0})});
await p.waitForTimeout(1500);
const r=await p.evaluate(()=>({txt:document.querySelector('#coach').textContent,saved:!!__dev.save.hints.h_empty,dv:__dev.Sim.currentDv(__dev.F.w,__dev.F.w.active)}));
console.log(JSON.stringify(r),errs);const ok=r.saved&&/Stage fuel|acabou/.test(r.txt)&&!errs.length;console.log(ok?'OK   em':'FAIL em');await b.close();process.exit(ok?0:1)})();
