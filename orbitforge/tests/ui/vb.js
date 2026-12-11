// Vibração: estágio/queda chamam navigator.vibrate; o botão em Ajuda desliga e religa.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__vib=[];navigator.vibrate=function(x){window.__vib.push(x);return true}});
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={h_stage:1,h_turn:1};__dev.go('build')});await p.tap('[data-act=launch]');await p.waitForTimeout(600);
await p.tap('[data-act=stage]');await p.waitForTimeout(500);
const v1=await p.evaluate(()=>window.__vib.slice());
await p.evaluate(()=>__dev.go('help'));await p.waitForTimeout(400);
const label0=await p.evaluate(()=>document.querySelector('[data-act=vib]').textContent);
await p.tap('[data-act=vib]');await p.waitForTimeout(300);
const off=await p.evaluate(()=>({sv:__dev.save.vib,label:document.querySelector('[data-act=vib]').textContent,n:window.__vib.length}));
await p.evaluate(()=>{window.__vib.length=0;window.OFAudio.sfx('boom')});
const afterOff=await p.evaluate(()=>window.__vib.length);
console.log(JSON.stringify({v1,label0,off,afterOff}),errs);
const ok=v1.length>=1&&/On|Ligada/.test(label0)&&off.sv===false&&/Off|Desligada/.test(off.label)&&afterOff===0&&!errs.length;console.log(ok?'OK   vb':'FAIL vb');await b.close();process.exit(ok?0:1)})();
