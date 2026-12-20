// Astronauta sem oxigênio desmaia e, com a saúde zerada, morre: tomba, não anda nem pula, a caminhada termina e ele sai da tripulação.
// Em corpo com ar respirável (Terra) o traje não gasta oxigênio, mesmo longe da nave.
const {chromium}=require('playwright');
const URL='file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0&guide=0';
(async()=>{const b=await chromium.launch();let bad=0;const er=[];const chk=(c,m)=>{if(!c){console.log('FAIL astrodeath:',m);bad++}};
const p=await (await b.newContext({viewport:{width:390,height:780},isMobile:true,hasTouch:true,locale:'pt-BR'})).newPage();p.on('pageerror',e=>er.push(e.message));
await p.goto(URL);await p.waitForTimeout(300);await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.guide=99;__dev.go('flight')});await p.waitForTimeout(400);
// Terra: longe da nave, o oxigênio não cai
await p.evaluate(()=>{const v=__dev.F.w.active;v.landed=true;__dev.act('a_astro',document.body);});await p.waitForTimeout(2300);
await p.evaluate(()=>{OFAstro.phase='out';OFAstro.sx=25;OFAstro.o2=100;OFAstro.dir=0});await p.waitForTimeout(1500);
chk(await p.evaluate(()=>OFAstro.o2>99&&OFAstro.deadT==null),'na Terra o oxigênio caiu longe da nave: '+await p.evaluate(()=>OFAstro.o2));
chk(/respirável/.test(await p.evaluate(()=>document.querySelector('#as-st').textContent)),'cartão não diz que o ar é respirável');
await p.evaluate(()=>{OFAstro.stop();if(OFAstro.onEnd)OFAstro.onEnd();});
// Luna: sem ar; oxigênio zerado = morte
const n0=await p.evaluate(()=>OFCrew.count());
await p.evaluate(()=>{const F=__dev.F,w=F.w,v=w.active,S=__dev.Sim,B=w.bodies.luna;v.body='luna';v.age=100;v.throttle=0;
 const ph=0.4,r=S.groundR(w,B,ph)+3;v.x=r*Math.cos(ph);v.y=r*Math.sin(ph);v.vx=-B.omega*v.y;v.vy=B.omega*v.x;v.ang=ph-Math.PI/2;v.landed=false;
 for(let i=0;i<600&&!v.landed;i++)S.stepWorld(w,0.02,{rot:0});__dev.act('a_astro',document.body);});await p.waitForTimeout(2300);
// 0.36.1: sem ar ele desmaia e a saúde cai 5/s; com a saúde no fim, morre em instantes
await p.evaluate(()=>{OFAstro.phase='out';OFAstro.sx=20;OFAstro.o2=0;OFAstro.hp=1;OFAstro.dir=1});await p.waitForTimeout(600);
const s1=await p.evaluate(()=>({dead:OFAstro.deadT!=null,sx:OFAstro.sx,st:document.querySelector('#as-st').textContent,l:getComputedStyle(document.querySelector('#as-l')).display,j:getComputedStyle(document.querySelector('#as-j')).display}));
chk(s1.dead&&/MORREU/.test(s1.st),'sem oxigênio não morreu: '+JSON.stringify(s1));
chk(s1.l==='none'&&s1.j==='none','morto ainda tem botões de andar/pular: '+JSON.stringify(s1));
await p.evaluate(()=>{OFAstro.dir=1;OFAstro.jump()});await p.waitForTimeout(500);
const s2=await p.evaluate(()=>({sx:OFAstro.sx,jt:OFAstro.jt,o2:OFAstro.o2}));chk(Math.abs(s2.sx-s1.sx)<1e-6&&s2.jt==null&&s2.o2===0,'morto andou, pulou ou recuperou oxigênio: '+JSON.stringify([s1.sx,s2]));
await p.evaluate(()=>{OFAstro.sx=1});await p.waitForTimeout(300);chk(await p.evaluate(()=>!OFAstro.canEnter&&OFAstro.o2===0),'morto perto da nave pode entrar ou recarregar');
await p.waitForTimeout(3000);
const s3=await p.evaluate(()=>({on:OFAstro.on,n:OFCrew.count(),t:(document.querySelector('#toast')||{}).textContent||''}));
chk(!s3.on,'caminhada não terminou depois da morte');chk(s3.n===n0-1,'astronauta morto continua na tripulação: '+n0+'→'+s3.n);chk(/morreu sem oxigênio/.test(s3.t),'sem aviso da morte: '+s3.t);
chk(!er.length,'erros: '+er.join(' | '));
await b.close();if(bad){console.log('astrodeath: '+bad+' falha(s)');process.exit(1)}console.log('astrodeath: OK')})();
