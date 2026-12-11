const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({locale:'en-US',viewport:{width:800,height:360}});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?tour=1');await p.waitForTimeout(500);
console.log('tour aberto:',await p.evaluate(()=>document.querySelector('.overlay h2')&&document.querySelector('.overlay h2').textContent));
await p.screenshot({path:'tr1.png'});
for(let i=0;i<5;i++){await p.click('[data-act=tournext]');await p.waitForTimeout(150)}
console.log('após tour overlay?',await p.evaluate(()=>!!document.querySelector('.overlay')),'save.tour',await p.evaluate(()=>__dev.save.tour));
await p.reload();await p.waitForTimeout(400);console.log('2ª vez overlay?',await p.evaluate(()=>!!document.querySelector('.overlay')));
await p.evaluate(()=>__dev.go('help'));await p.click('[data-act=gfxq]');console.log('gfx',await p.evaluate(()=>[__dev.save.gfx,__dev.ui.q,__dev.ui.qFixed]));
console.log(errs);await b.close();})();
