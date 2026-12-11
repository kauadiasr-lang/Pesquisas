// Aviso de TWR baixo no construtor: remove um motor/usa projeto com TWR<1 e vê o aviso.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(500);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;__dev.go('build')});await p.waitForTimeout(400);
const base=await p.evaluate(()=>document.querySelector('#binfo').innerText);
// aumenta a massa: dobra o combustível via configuração e reconstrói
await p.evaluate(()=>{__dev.cfg.settings.fuelMul=3;__dev.go('build')});await p.waitForTimeout(600);
const low=await p.evaluate(()=>document.querySelector('#binfo').innerText);
console.log(JSON.stringify(base.split('\n')[1]),JSON.stringify(low.split('\n').slice(1,4)),errs);
const ok=!/TWR < 1: will|Low TWR/.test(base)&&/will not lift off|Low TWR/.test(low)&&!errs.length;console.log(ok?'OK   lw':'FAIL lw');await b.close();process.exit(ok?0:1)})();
