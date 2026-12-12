const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
// Aviso de perigo: banner + alarme quando superaquece / cai rápido / combustível acabando
const URL='file://'+path.resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0';
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});let bad=0;const ck=(o,m)=>{if(!o){bad++;console.log('FAIL '+m)}else console.log('ok   '+m)};
const p=await (await b.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
const w=fs.readFileSync(path.resolve(__dirname,'../pilot/leo.json'),'utf8');
await p.goto(URL);await p.waitForTimeout(300);
await p.evaluate(w=>{__dev.save.tour=99;__dev.save.hints={};__dev.save.guide=99;localStorage['orbitforge.flight']=JSON.stringify({v:1,ver:1,w,zoom:0.5,saved:Date.now()});__dev.ui.modal=null;__dev.act('fresume',document.body)},w);
await p.waitForTimeout(800);
const txt=()=>p.evaluate(()=>document.querySelector('#danger').textContent+'|'+document.querySelector('#danger').className);
ck(/\|$/.test(await txt()),'sem perigo: banner apagado');
await p.evaluate(()=>{const v=__dev.F.w.active;v.T=v.heatTol*0.95});await p.waitForTimeout(500);
ck(/(SUPERAQ|OVERHEAT).*on/.test(await txt()),'superaquecimento: banner '+await txt());
await p.evaluate(()=>{const v=__dev.F.w.active;v.T=300});await p.waitForTimeout(400);
ck(/\|$/.test(await txt()),'banner some quando o perigo passa');
ck(er.length===0,'sem erros '+er.join('|'));
console.log(bad?'FAIL danger':'OK   danger');await b.close();process.exit(bad?1:0)})();
