// Limpar detritos: após separar estágios, o botão do menu de pausa remove os pedaços sem controle e mantém a nave ativa
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;const chk=(c,m)=>{if(!c){console.log('FAIL db:',m);bad++}};
const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={};s.guide=99;const mk=(pid,x,y,st)=>({pid,x,y,stage:st});
s.designs.push({name:'D',parts:[mk('pod',1,14,99),mk('tank_w',0,10,99),mk('eng_ion',1,9,2),mk('dec',1,8,1),mk('tank_w',0,4,99),mk('eng_big',0,2,0)]});s.cur=s.designs.length-1;__dev.go('build')});await p.waitForTimeout(400);
await p.click('[data-act=launch]');await p.waitForTimeout(600);
for(let i=0;i<2;i++){await p.click('#bstage');await p.waitForTimeout(1500)}
const n1=await p.evaluate(()=>__dev.F.w.vessels.length);chk(n1>=3,'separação não gerou detritos: '+n1);
await p.evaluate(()=>__dev.act('pause'));await p.waitForTimeout(300);
const has=await p.evaluate(()=>!!document.querySelector('[data-act=clrdeb]'));chk(has,'sem botão Limpar detritos');
if(has){await p.evaluate(()=>__dev.act('clrdeb',document.body));await p.waitForTimeout(300);await p.evaluate(()=>document.querySelector('[data-act=clrdebgo]').click());await p.waitForTimeout(300);const n2=await p.evaluate(()=>__dev.F.w.vessels.length);chk(n2===1,'restaram '+n2+' naves');}
chk(!er.length,'pageerror '+er.join('|'));
console.log(bad?'FAIL db':'OK   db');await b.close();process.exit(bad?1:0)})();
