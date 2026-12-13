// Limpar detritos: após separar estágios, o botão do menu de pausa remove os pedaços sem controle e mantém a nave ativa
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;const chk=(c,m)=>{if(!c){console.log('FAIL db:',m);bad++}};
const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={};s.guide=99;const mk=(pid,x,y,st)=>({pid,x,y,stage:st});
s.designs.push({name:'D',parts:[mk('pod',1,14,99),mk('tank_w',0,10,99),mk('eng_ion',1,9,2),mk('dec',1,8,1),mk('tank_w',0,4,99),mk('eng_big',0,2,0)]});s.cur=s.designs.length-1;__dev.go('build')});await p.waitForTimeout(400);
// Esperas por CONDIÇÃO (não por tempo fixo): o teste não depende da velocidade da máquina; cada espera tem prazo de 20 s e, se estourar, a verificação falha.
const until=async(fn,arg,what)=>{try{await p.waitForFunction(fn,arg,{timeout:20000,polling:50});return true}catch(e){chk(false,'condição não atingida: '+what);return false}};
await p.click('[data-act=launch]');
await until(()=>__dev.ui.screen==='flight'&&__dev.F&&__dev.F.w&&__dev.F.w.active&&__dev.F.stp&&__dev.F.stp.frames>2,null,'voo iniciado');
// 1º toque acende o motor (estágio 0→1); 2º toque separa o desacoplador (1→2) e gera detritos
await p.click('#bstage');await until(()=>__dev.F.w.active.stageIdx>=1&&!__dev.F.w.active.landed,null,'motor aceso');
await p.click('#bstage');await until(()=>__dev.F.w.active.stageIdx>=2&&__dev.F.w.vessels.length>=3,null,'estágio separado');
const n1=await p.evaluate(()=>__dev.F.w.vessels.length);chk(n1>=3,'separação não gerou detritos: '+n1);
await p.evaluate(()=>__dev.act('pause'));
const has=await until(()=>!!document.querySelector('[data-act=clrdeb]'),null,'botão Limpar detritos');chk(has,'sem botão Limpar detritos');
if(has){await p.evaluate(()=>__dev.act('clrdeb',document.body));
 if(await until(()=>!!document.querySelector('[data-act=clrdebgo]'),null,'confirmação de limpar detritos')){await p.evaluate(()=>document.querySelector('[data-act=clrdebgo]').click());
  await until(()=>__dev.F.w.vessels.length===1,null,'detritos removidos');const n2=await p.evaluate(()=>__dev.F.w.vessels.length);chk(n2===1,'restaram '+n2+' naves');}}
chk(!er.length,'pageerror '+er.join('|'));
console.log(bad?'FAIL db':'OK   db');await b.close();process.exit(bad?1:0)})();
