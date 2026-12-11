const {chromium}=require('playwright');
// Nenhuma nave some sozinha: foguete pousado (sem antena) fica ao sair; novo lançamento pergunta e mantém; Frota apaga só o escolhido
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:800},isMobile:true,hasTouch:true,locale:'pt-BR'})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
let bad=0;const ck=(o,m)=>{if(!o){bad++;console.log('FAIL '+m)}else console.log('ok   '+m)};
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html?warn=0&add=1'));await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={};s.guide=99;s.cur=0;__dev.go('build')});await p.waitForTimeout(400);
await p.click('[data-act=launch]');await p.waitForTimeout(500);
await p.evaluate(()=>{__dev.ui.modal=null;document.querySelectorAll('.overlay').forEach(e=>e.remove());__dev.F.paused=false;__dev.F.w.t=30});await p.waitForTimeout(600);
// sai pelo "Abandonar voo": foguete pousado deve continuar salvo
await p.evaluate(()=>__dev.act('tobuild',document.body));await p.waitForTimeout(300);
ck(await p.evaluate(()=>{const o=JSON.parse(localStorage.getItem('orbitforge.flight')||'null');return !!o}),'foguete pousado continua salvo ao voltar à montagem');
await p.click('[data-act=launch]');await p.waitForTimeout(600);
ck(await p.evaluate(()=>/mantendo minhas naves/i.test(document.body.innerText)),'lançar de novo oferece manter as naves');
await p.click('[data-act=launchadd]');await p.waitForTimeout(800);
ck(await p.evaluate(()=>__dev.F.w.vessels.filter(v=>!v.dead).length===2),'duas naves no mundo');
// nova nave explode: a outra continua e o "repetir" mantém o mundo
await p.evaluate(()=>{const v=__dev.F.w.active;v.dead=true;v.reason='teste'});await p.waitForTimeout(2500);
await p.evaluate(()=>{const b=document.querySelector('[data-act=retry]');b&&b.click()});await p.waitForTimeout(800);
ck(await p.evaluate(()=>__dev.F.w.vessels.filter(v=>!v.dead).length===2),'repetir voo após destruição mantém a nave antiga');
await p.evaluate(()=>{__dev.ui.modal=null;document.querySelectorAll('.overlay').forEach(e=>e.remove());__dev.F.paused=false;__dev.act('fleet',document.body)});await p.waitForTimeout(300);
ck(await p.evaluate(()=>document.querySelectorAll('.overlay [data-act=fdel]').length===2),'Frota lista as 2 naves');
await p.evaluate(()=>{const b=document.querySelector('.overlay [data-act=fdel]:not([data-i="'+__dev.F.w.vessels.indexOf(__dev.F.w.active)+'"])');__dev.act('fdel',b)});await p.waitForTimeout(200);
await p.evaluate(()=>{const b=[...document.querySelectorAll('.overlay [data-act=fdel]')].find(x=>/Confirmar/.test(x.textContent));__dev.act('fdel',b)});await p.waitForTimeout(300);
ck(await p.evaluate(()=>__dev.F.w.vessels.filter(v=>!v.dead).length===1),'apagar na Frota remove só a escolhida');
console.log(er.join('|')||'sem erros JS');if(er.length)bad++;console.log(bad?'FAIL fleet':'OK   fleet');await b.close();process.exit(bad?1:0)})();
