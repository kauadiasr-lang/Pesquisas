// Áudio: ao ir para segundo plano o contexto é suspenso; ao voltar, retomado.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>{OFAudio.init()});await p.waitForTimeout(300);
const s0=await p.evaluate(()=>OFAudio.debug().state);
await p.evaluate(()=>window.onPauseApp());await p.waitForTimeout(300);const s1=await p.evaluate(()=>OFAudio.debug().state);
await p.evaluate(()=>window.onResumeApp());await p.waitForTimeout(300);const s2=await p.evaluate(()=>OFAudio.debug().state);
console.log(s0,s1,s2,errs);const ok=s0==='running'&&s1==='suspended'&&s2==='running'&&!errs.length;console.log(ok?'OK   au':'FAIL au');await b.close();process.exit(ok?0:1)})();
