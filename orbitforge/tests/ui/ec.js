const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({locale:'pt-BR',viewport:{width:900,height:420}});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>{const o=document.querySelector('.overlay');o&&o.remove()});
console.log('info:',(await p.textContent('#binfo, .info, #info').catch(()=>''))||'');
console.log('funds0',await p.evaluate(()=>__dev.save.funds));
await p.screenshot({path:'ec1.png'});
await p.click('[data-act=launch]');await p.waitForTimeout(500);
console.log('funds após lançar',await p.evaluate(()=>__dev.save.funds));
// missão 1 km
await p.evaluate(()=>{const v=__dev.F.w.active;const R=600000,a=Math.PI/2;v.x=(R+1500)*Math.cos(a);v.y=(R+1500)*Math.sin(a);v.landed=false;v.vx=0;v.vy=0;v.age=20});
await p.waitForTimeout(1500);
console.log('funds após missão 1km',await p.evaluate(()=>__dev.save.funds),'missões',await p.evaluate(()=>Object.keys(__dev.save.missions)));
await p.evaluate(()=>{const v=__dev.F.w.active;const R=600000,a=Math.PI/2;v.x=(R+1.2)*Math.cos(a);v.y=(R+1.2)*Math.sin(a);v.vx=-(2*Math.PI/21600)*(R+1.2);v.vy=-1;v.landed=false;v.ang=0;v.angVel=0;v.throttle=0;v.sas='hold';v.holdAng=0;});
await p.waitForTimeout(6000);
console.log('funds após pouso',await p.evaluate(()=>__dev.save.funds),'landed',await p.evaluate(()=>__dev.F.w.active.landed),await p.evaluate(()=>__dev.F.w.active.dead&&__dev.F.w.active.reason));
console.log('errs',errs);await b.close();})();
