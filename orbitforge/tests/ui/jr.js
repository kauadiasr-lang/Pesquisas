// Jornada do jogador: modo Carreira, foguete padrão, tocar ESTÁGIO e subir; missão "Decolagem" (1 km) conclui e paga recompensa.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.tour=99;__dev.go('build')});
const f0=await p.evaluate(()=>({mode:__dev.save.mode,funds:__dev.save.funds}));
await p.tap('[data-act=launch]');await p.waitForTimeout(700);
const f1=await p.evaluate(()=>__dev.save.funds);
await p.tap('#bstage');
let alt=0,done=false;for(let i=0;i<60&&!done;i++){await p.waitForTimeout(500);const r=await p.evaluate(()=>{const V=__dev.F.w.active;return {alt:Math.hypot(V.x,V.y)-__dev.F.w.bodies[V.body].radius,m:!!__dev.save.missions.m_alt1,dead:V.dead}});alt=r.alt;done=r.m;if(r.dead)break;}
const f2=await p.evaluate(()=>__dev.save.funds);
console.log(JSON.stringify({f0,f1,f2,alt:Math.round(alt),done}),errs);
const ok=done&&f1<f0.funds&&f2>f1&&!errs.length;console.log(ok?'OK   jr':'FAIL jr');await b.close();process.exit(ok?0:1)})();
