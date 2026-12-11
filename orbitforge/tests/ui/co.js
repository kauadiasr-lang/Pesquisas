const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:900,height:420}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.click('[data-act=launch]');await p.waitForTimeout(900);
await p.screenshot({path:'co1.png'});
console.log(await p.evaluate(()=>document.querySelector('#coach').textContent), errs);await b.close();})();
