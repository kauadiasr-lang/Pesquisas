const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let ok=true;const check=(c,m)=>{if(!c)ok=false;console.log((c?'PASS ':'FAIL ')+m)};
const p=await (await b.newContext({viewport:{width:900,height:420}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.click('[data-act=launch]');await p.waitForTimeout(600);
await p.evaluate(()=>{const v=__dev.F.w.active;v.flew=true;v.age=60;// estágio solto pousado por perto
 const S=__dev.Sim,k=S.newVessel(__dev.F.w,[JSON.parse(JSON.stringify(v.parts[0]))].map(q=>Object.assign({},v.parts[0])),'Estágio solto');k.body=v.body;k.x=v.x+30;k.y=v.y;k.landed=true;k.surf=v.surf+0.00005;__dev.F.w.vessels.push(k);});
await p.waitForTimeout(900);
const t=await p.evaluate(()=>[...document.querySelectorAll('#abar button,#abar .abtn,#abar *')].map(e=>e.textContent.trim()).filter(Boolean).join('|'));
check(/Recuperar foguete|Recover rocket/i.test(t),'botão Recuperar aparece mesmo com estágio solto por perto ('+t.slice(0,120)+')');
check(!errs.length,'sem erros '+errs.join('|'));await b.close();process.exit(ok?0:1)})();
