// Aviso de motor sem combustível (tanques vazios/sem ligação): usa fuelMul=0.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(500);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;__dev.go('build')});await p.waitForTimeout(400);
const base=await p.evaluate(()=>document.querySelector('#binfo').innerText);
await p.evaluate(()=>{__dev.cfg.settings.fuelMul=0;__dev.go('build')});await p.waitForTimeout(500);
const low=await p.evaluate(()=>document.querySelector('#binfo').innerText);
console.log(JSON.stringify(low),errs);
const ok=!/no fuel/.test(base)&&/no fuel/.test(low)&&!errs.length;console.log(ok?'OK   nf':'FAIL nf');await b.close();process.exit(ok?0:1)})();
