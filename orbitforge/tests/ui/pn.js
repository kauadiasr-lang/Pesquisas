// Pintura do foguete: editor persiste a escolha, só um tanque leva texto/emblema, duplicar mantém, voo usa a pintura.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;const ck=(ok,m)=>{if(!ok){bad++;console.log('FAIL',m)}};
const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+__dirname+'/../../app/src/main/assets/www/index.html');await p.waitForTimeout(300);
await p.evaluate(()=>{const sv=__dev.save;sv.mode='free';sv.tour=99;sv.cur=0;__dev.go('build')});await p.waitForTimeout(300);
await p.evaluate(()=>{document.querySelector('[data-act=dpaint]').click()});await p.waitForTimeout(200);
ck(await p.evaluate(()=>!!document.querySelector('#pprev')),'modal de pintura abre');
await p.evaluate(()=>{document.querySelector('[data-act=pp][data-k=hull][data-v="#9fb4c8"]').click()});await p.waitForTimeout(100);
await p.evaluate(()=>{document.querySelector('[data-act=pp][data-k=acc][data-v="#8a5cc2"]').click()});await p.waitForTimeout(100);
await p.evaluate(()=>{document.querySelector('[data-act=pp][data-k=pat][data-v=chev]').click()});await p.waitForTimeout(100);
await p.evaluate(()=>{document.querySelector('[data-act=pp][data-k=emb][data-v=star]').click()});await p.waitForTimeout(100);
await p.fill('#ptext','KAUA-1');await p.waitForTimeout(150);
await p.screenshot({path:'pn_modal.png'});
const pt=await p.evaluate(()=>JSON.stringify(__dev.save.designs[0].paint));
ck(/"hull":"#9fb4c8"/.test(pt)&&/"acc":"#8a5cc2"/.test(pt)&&/"pat":"chev"/.test(pt)&&/"emb":"star"/.test(pt)&&/KAUA-1/.test(pt),'pintura gravada '+pt);
await p.evaluate(()=>{document.querySelector('[data-act=mclose]').click()});await p.waitForTimeout(200);
await p.screenshot({path:'pn_build.png'});
const mk=await p.evaluate(()=>{const w=__dev.B?null:null;const Sim=__dev.Sim;const d=__dev.save.designs[0];const bw=__dev.F&&__dev.F.w;return null});
await p.evaluate(()=>{document.querySelector('[data-act=launch]').click()});await p.waitForTimeout(700);
const info=await p.evaluate(()=>{const v=__dev.F.w.active;const ps=v.parts;return {n:ps.length,marks:ps.filter(q=>q.mark).length,paint:ps.every(q=>q.paint&&q.paint.hull==='#9fb4c8')}});
ck(info.marks===1,'exatamente 1 peça marcada: '+info.marks);ck(info.paint,'todas as peças levam a pintura');
await p.evaluate(()=>{__dev.F.zoom*=2});await p.waitForTimeout(400);await p.screenshot({path:'pn_fly.png'});
// pintura por peça
await p.evaluate(()=>__dev.go('build'));await p.waitForTimeout(300);
await p.evaluate(()=>{__dev.ui.sel=1});
await p.evaluate(()=>{document.querySelector('[data-act=dpaint]').click()});await p.waitForTimeout(200);
await p.evaluate(()=>{document.querySelector('[data-act=ppp][data-k=hull][data-v="#b9503d"]').click()});await p.waitForTimeout(200);
ck(await p.evaluate(()=>(__dev.save.designs[0].parts[1].col||{}).hull)==='#b9503d','peça recebeu cor própria');
await p.evaluate(()=>{document.querySelector('[data-act=mclose]').click()});await p.waitForTimeout(200);
await p.evaluate(()=>{document.querySelector('[data-act=launch]').click()});await p.waitForTimeout(600);
ck(await p.evaluate(()=>{const ps=__dev.F.w.active.parts;return ps.some(q=>q.paint.hull==='#b9503d')&&ps.some(q=>q.paint.hull==='#9fb4c8')}),'voo usa a cor da peça e a do foguete');
// duplicar mantém
await p.evaluate(()=>__dev.go('build'));await p.waitForTimeout(300);
await p.evaluate(()=>{document.querySelector('[data-act=ddup]').click()});await p.waitForTimeout(200);
ck(await p.evaluate(()=>__dev.save.designs[__dev.save.cur].paint&&__dev.save.designs[__dev.save.cur].paint.text==='KAUA-1'),'duplicar mantém a pintura');
// automática volta a variar por nome
await p.evaluate(()=>{document.querySelector('[data-act=dpaint]').click()});await p.waitForTimeout(150);
await p.evaluate(()=>{document.querySelector('[data-act=pauto]').click()});await p.waitForTimeout(150);
ck(await p.evaluate(()=>!__dev.save.designs[__dev.save.cur].paint),'automática remove a escolha');
ck(!er.length,'sem pageerror: '+er[0]);
await b.close();console.log(bad?'FALHOU':'OK pn');process.exit(bad?1:0)})();
