// menu de estágios fica aberto ao tocar em Est+/Est- e só fecha ao tocar no botão de novo
const {chromium}=require('playwright');const path=require('path');
const URL='file://'+path.resolve(__dirname,'../../app/src/main/assets/www/index.html');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto(URL);await p.waitForTimeout(300);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={};s.guide=99;s.designs=[{name:'F',parts:[{pid:'eng_hawk',x:-1,y:0,stage:0},{pid:'tank_l',x:-1,y:1,stage:99},{pid:'pod',x:-1,y:5,stage:99}]}];s.cur=0;__dev.go('build')});
await p.waitForTimeout(400);
let ok=true;const open=()=>p.evaluate(()=>!!document.querySelector('.popm'));
await p.evaluate(()=>document.querySelector('[data-act=pop_stg]').click());await p.waitForTimeout(150);ok=ok&&await open();
for(let i=0;i<3;i++){await p.evaluate(()=>document.querySelector('.popm [data-act=sinc]').click());await p.waitForTimeout(150);ok=ok&&await open();}
await p.evaluate(()=>document.querySelector('[data-act=pop_stg]').click());await p.waitForTimeout(150);ok=ok&&!(await open());
console.log(ok&&!er.length?'OK   stagepop':'FAIL stagepop '+er.join('|'));await b.close();process.exit(ok&&!er.length?0:1)})();
