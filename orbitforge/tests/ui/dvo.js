// Painel do construtor mostra se o Δv basta para órbita baixa (≥4500 m/s) ou quanto falta.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(500);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.cur=0;__dev.go('build')});await p.waitForTimeout(500);
const a=await p.evaluate(()=>document.querySelector('#binfo').innerText);
await p.evaluate(()=>{__dev.save.cur=1;__dev.go('build')});await p.waitForTimeout(500);
const c=await p.evaluate(()=>document.querySelector('#binfo').innerText);
console.log(JSON.stringify(a.split('\n').slice(2,5)),JSON.stringify(c.split('\n').slice(2,5)),errs);
const ok=/Enough Δv for low orbit/.test(a)&&/short by \d+/.test(c)&&!errs.length;console.log(ok?'OK   dvo':'FAIL dvo');await b.close();process.exit(ok?0:1)})();
