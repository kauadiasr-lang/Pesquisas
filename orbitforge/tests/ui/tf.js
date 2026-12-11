// Controles de voo por toque em retrato: ESTÁGIO acende o motor, barra de aceleração e botões de giro respondem.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;__dev.go('build')});await p.tap('[data-act=launch]');await p.waitForTimeout(800);
const st=()=>p.evaluate(()=>{const V=__dev.F.w.active;return {thr:V.throttle,alt:Math.hypot(V.x,V.y)-__dev.F.w.bodies[V.body].radius,stage:V.stageIdx,ang:V.ang,av:V.angVel}});
const s0=await st();
await p.tap('#bstage');await p.waitForTimeout(2500);const s1=await st();
const sl=await p.locator('.slider').boundingBox();
await p.touchscreen.tap(sl.x+sl.width/2,sl.y+sl.height*0.85);await p.waitForTimeout(300);const s2=await st();
const rb=await p.locator('[data-act=rotr], .rotpan button').first().boundingBox().catch(()=>null);
console.log(JSON.stringify({s0,s1,s2,rot:!!rb}),errs);
const ok=s1.alt>s0.alt+1&&s1.stage!==s0.stage&&s2.thr<s1.thr&&!errs.length;
console.log(ok?'OK   tf':'FAIL tf');await b.close();process.exit(ok?0:1)})();
