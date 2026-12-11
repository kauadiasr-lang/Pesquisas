const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:900,height:420}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(500);
await p.click('[data-act=dana]');await p.waitForTimeout(300);
await p.screenshot({path:'/tmp/claude-0/s/378376803129/scratchpad/of/an.png'});console.log(errs);await b.close();})();
