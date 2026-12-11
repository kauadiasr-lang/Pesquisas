const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({locale:'en-US',viewport:{width:900,height:520}});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>__dev.go('missions'));await p.waitForTimeout(300);await p.screenshot({path:'ms1.png'});console.log(errs);await b.close();})();
