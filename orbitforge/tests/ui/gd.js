// Tutorial guiado: anel no controle certo, avança sozinho ao fazer a ação, pode ser pulado e não volta depois de concluído.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;const ck=(ok,m)=>{if(!ok){bad++;console.log('FAIL',m)}};
const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+__dirname+'/../../app/src/main/assets/www/index.html?guide=1');await p.waitForTimeout(300);
await p.evaluate(()=>{const sv=__dev.save;sv.mode='free';sv.tour=1;sv.guide=0;sv.hints={};sv.cur=0;__dev.go('build')});await p.waitForTimeout(200);
await p.evaluate(()=>document.querySelector('[data-act=launch]').click());await p.waitForTimeout(900);
const idx=()=>p.evaluate(()=>__dev.F.guideI);
ck(await p.evaluate(()=>!!document.querySelector('#guide')),'cartão do treino aparece');
const ringOk=await p.evaluate(()=>{const r=document.querySelector('#gring').getBoundingClientRect(),t=document.querySelector('#bstage').getBoundingClientRect();return r.width>=t.width&&Math.abs(r.left-t.left)<12});ck(ringOk,'anel sobre o botão ESTÁGIO');
ck(await idx()===0,'passo 1');
await p.evaluate(()=>document.querySelector('#bstage').click());await p.waitForTimeout(700);
ck(await idx()===1,'avançou ao acender o motor: '+await idx());
await p.evaluate(()=>{const v=__dev.F.w.active;v.ang=0.5});await p.waitForTimeout(500);
ck(await idx()===2,'avançou ao girar: '+await idx());
await p.evaluate(()=>{__dev.F.w.active.throttle=0.5});await p.waitForTimeout(500);
ck(await idx()===3,'avançou ao reduzir o gás: '+await idx());
await p.evaluate(()=>{__dev.F.map=true});await p.waitForTimeout(500);
ck(await idx()===4,'avançou ao abrir o mapa: '+await idx());
await p.evaluate(()=>{__dev.F.map=false});await p.waitForTimeout(500);
ck(await p.evaluate(()=>__dev.save.guide)===1&&await p.evaluate(()=>!document.querySelector('#guide')),'concluiu e some');
// pular
await p.evaluate(()=>{__dev.save.guide=0;__dev.F.guideI=0});await p.waitForTimeout(400);
await p.evaluate(()=>document.querySelector('[data-act=gskip]').click());await p.waitForTimeout(300);
ck(await p.evaluate(()=>__dev.save.guide)===1&&await p.evaluate(()=>!document.querySelector('#guide')),'pular treino');
ck(!er.length,'sem pageerror '+er[0]);
await b.close();console.log(bad?'FALHOU':'OK gd');process.exit(bad?1:0)})();
