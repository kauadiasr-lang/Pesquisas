// Fluxo de voo por toque em retrato: decolar, girar, SAS, mapa, pausar/continuar — sem erros e com estados coerentes.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;__dev.go('build')});await p.tap('[data-act=launch]');await p.waitForTimeout(700);
const g=()=>p.evaluate(()=>{const V=__dev.F.w.active;return {thr:V.throttle,sas:V.sas,map:__dev.F.map,paused:__dev.F.paused,ang:V.ang}});
const r={};
await p.tap('#bstage');await p.waitForTimeout(3500);r.fly=await g();
const sas0=r.fly.sas;await p.tap('[data-act=pop_sas]');await p.waitForTimeout(150);await p.tap('.popm [data-act=sasset]:not(.on)');await p.waitForTimeout(150);r.sas=(await g()).sas;r.sasChanged=r.sas!==sas0; // 0.33: o SAS é escolhido num menu (antes: botão que alternava)
await p.tap('[data-act=map]');await p.waitForTimeout(300);r.map=(await g()).map;
await p.tap('[data-act=map]');await p.waitForTimeout(300);r.mapOff=!(await g()).map;
await p.tap('[data-act=pause]');await p.waitForTimeout(400);r.paused=(await g()).paused;r.modal=await p.evaluate(()=>!!document.querySelector('.overlay,.modal'));
await p.tap('.overlay [data-act=mclose], .modal [data-act=mclose]');await p.waitForTimeout(300);r.resumed=!(await g()).paused;
await p.tap('[data-act=tcut]');await p.waitForTimeout(100);r.cut=(await g()).thr===0;
await p.tap('[data-act=tmax]');await p.waitForTimeout(100);r.max=(await g()).thr===1;
const ok=r.fly.thr>0&&r.sasChanged&&r.map&&r.mapOff&&r.paused&&r.resumed&&r.cut&&r.max&&!errs.length;
console.log(JSON.stringify(r),errs);console.log(ok?'OK   tf2':'FAIL tf2');await b.close();process.exit(ok?0:1)})();
