// Árvore de progresso: todas as missões aparecem em algum ramo; estados done/next/lock coerentes.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;const ck=(ok,m)=>{if(!ok){bad++;console.log('FAIL',m)}};
const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+__dirname+'/../../app/src/main/assets/www/index.html');await p.waitForTimeout(300);
await p.evaluate(()=>{const sv=__dev.save;sv.mode='career';sv.tour=99;sv.missions={m_alt1:1,m_alt10:1};__dev.go('missions')});await p.waitForTimeout(400);
const r=await p.evaluate(()=>({n:document.querySelectorAll('.tn').length,done:document.querySelectorAll('.tn.done').length,next:document.querySelectorAll('.tn.next').length,total:document.querySelectorAll('#main .item').length}));
ck(r.n>=19,'nós da árvore '+r.n);ck(r.done===2,'2 concluídos '+r.done);ck(r.next===7,'um próximo por ramo (BRANCHES tem 7 ramos desde a 0.32: Subida, Estágios, Órbita, Lua, Mundos, Rovers, Sistema solar) '+r.next);
await p.screenshot({path:'tr2_shot.png'});
ck(!er.length,'sem pageerror '+er[0]);
await b.close();console.log(bad?'FALHOU':'OK tr2');process.exit(bad?1:0)})();
