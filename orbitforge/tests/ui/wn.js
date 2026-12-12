// Aviso antes de lançar: modal com pendências, "Cancelar" volta ao editor, "Lançar mesmo assim" voa; em inglês traduz
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;const chk=(c,m)=>{if(!c){console.log('FAIL wn:',m);bad++}};
for(const loc of ['pt-BR','en-US']){
const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true,locale:loc})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html?warn=1'));await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={};s.guide=99;const mk=(pid,x,y,st)=>({pid,x,y,stage:st});
s.designs.push({name:'W',parts:[mk('pod',1,6,99),mk('tank_s',1,4,99),mk('eng_big',0,2,0)]});s.cur=s.designs.length-1;__dev.go('build')});await p.waitForTimeout(400);
await p.click('[data-act=launch]');await p.waitForTimeout(300);
let txt=await p.evaluate(()=>(document.querySelector('.overlay .box')||{}).innerText||'');
chk(/parachute|paraquedas/i.test(txt),loc+' sem aviso de paraquedas: '+txt.slice(0,80));
chk(/heat shield|escudo/i.test(txt),loc+' sem aviso de escudo');
if(loc==='en-US')chk(!/não|Seu foguete/.test(txt),'PT no modo inglês: '+txt.slice(0,120));
await p.click('.box button[data-act=mclose]');await p.waitForTimeout(200);
chk(await p.evaluate(()=>!document.querySelector('.overlay')),loc+' Cancelar não fechou');
chk(await p.evaluate(()=>__dev.ui.screen==='build'),loc+' saiu do editor ao cancelar');
await p.click('[data-act=launch]');await p.waitForTimeout(300);await p.click('[data-act=launchwarn]');await p.waitForTimeout(500);
chk(await p.evaluate(()=>__dev.ui.screen==='flight'),loc+' "Lançar mesmo assim" não voou');
chk(!er.length,loc+' pageerror '+er.join('|'));await p.close()}
console.log(bad?'FAIL wn':'OK   wn');await b.close();process.exit(bad?1:0)})();
