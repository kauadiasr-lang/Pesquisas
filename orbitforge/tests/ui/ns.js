// Aviso quando nenhum motor está em estágio.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(500);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;__dev.go('build')});await p.waitForTimeout(400);
const base=await p.evaluate(()=>document.querySelector('#binfo').innerText);
await p.evaluate(()=>{const d=__dev.save.designs[__dev.save.cur];d.parts.forEach(q=>{const t=(__dev.cfg.parts.find(x=>x.id===q.pid)||{}).type;if(t==='engine'||t==='srb')q.stage=99});__dev.go('build')});await p.waitForTimeout(500);
const low=await p.evaluate(()=>document.querySelector('#binfo').innerText);
console.log(/No engine|Nenhum motor/.test(base),/No engine is assigned/.test(low),errs);
const ok=!/No engine/.test(base)&&/No engine is assigned/.test(low)&&!errs.length;console.log(ok?'OK   ns':'FAIL ns');await b.close();process.exit(ok?0:1)})();
