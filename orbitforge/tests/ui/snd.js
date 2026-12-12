const {chromium}=require('playwright');const path=require('path');
// Sons gravados: decodificam, tocam sem erro, loops ligam, e o jogo continua sem eles se faltarem
const URL='file://'+path.resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0';
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});let bad=0;const ck=(o,m)=>{if(!o){bad++;console.log('FAIL '+m)}else console.log('ok   '+m)};
const p=await (await b.newContext({viewport:{width:412,height:800},isMobile:true,hasTouch:true})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto(URL);await p.waitForTimeout(300);await p.evaluate(()=>{__dev.save.tour=99;__dev.save.hints={};__dev.save.guide=99});
await p.tap('body');await p.waitForTimeout(1500);
const d=await p.evaluate(()=>OFAudio.debug());ck(d.ctx&&d.samples===true,'16 gravações decodificadas ('+JSON.stringify({samples:d.samples,state:d.state})+')');
await p.evaluate(()=>{for(const n of ['stage','boom','land','chime','click','deny','coin','alarm','dock'])OFAudio.sfx(n)});await p.waitForTimeout(200);
ck(await p.evaluate(()=>OFAudio.debug().voices>0),'efeitos tocam (vozes ativas)');
await p.evaluate(()=>{for(let i=0;i<60;i++)OFAudio.sfx('boom')});ck(await p.evaluate(()=>OFAudio.debug().voices<=14),'limite de vozes respeitado');
await p.evaluate(()=>OFAudio.update({active:true,thr:1,air:1,q:50000,rcs:1}));await p.waitForTimeout(400);
ck(await p.evaluate(()=>OFAudio.debug().eng>0),'loop do motor responde ao acelerador');
// sem amostras: cai para o procedural sem erro
const p2=await (await b.newContext({viewport:{width:412,height:800},isMobile:true,hasTouch:true})).newPage();p2.on('pageerror',e=>er.push(e.message));
await p2.route('**/sfx-data.js',r=>r.fulfill({body:'window.OF_SFX=null;',contentType:'text/javascript'}));await p2.goto(URL);await p2.tap('body');await p2.waitForTimeout(500);
await p2.evaluate(()=>{for(const n of ['stage','boom','deny','coin','dock','click'])OFAudio.sfx(n);OFAudio.update({active:true,thr:1,air:1,q:1000,rcs:0})});
ck(er.length===0,'sem as gravações o jogo segue com o som procedural, sem erros '+er.join('|'));
console.log(bad?'FAIL snd':'OK   snd');await b.close();process.exit(bad?1:0)})();
