const {chromium}=require('playwright');const path=require('path');
// Salvamento: versão+migração, cópia de segurança, armazenamento falhando, cartão de erro, voo salvo com backup
const URL='file://'+path.resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0';
(async()=>{const b=await chromium.launch();let bad=0;const ck=(o,m)=>{if(!o){bad++;console.log('FAIL '+m)}else console.log('ok   '+m)};
const mk=async()=>{const c=await b.newContext({viewport:{width:412,height:800},isMobile:true,hasTouch:true,locale:'pt-BR'});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));return p};
const good=JSON.stringify({designs:[{name:'Antigo',parts:[{pid:'pod',x:-1,y:0}]}],mods:[],cur:0,funds:12345,missions:{m_alt1:1}}); // salvamento “v1”: sem ver e sem alien
let p=await mk();await p.goto(URL);await p.evaluate(g=>{localStorage.setItem('orbitforge.v1',g)},good);await p.reload();await p.waitForTimeout(500);
ck(await p.evaluate(()=>__dev.save.ver===3&&!!__dev.save.alien&&__dev.save.funds===12345&&__dev.save.designs[0].name==='Antigo'),'salvamento antigo (v1) migra até a versão atual (3: escudo fino) sem perder nada');
await p.evaluate(()=>{__dev.save.mode='career';__dev.save.funds=900000});
// persiste duas vezes para criar o backup
await p.evaluate(()=>{__dev.act('abuy',(()=>{const e=document.createElement('b');e.setAttribute('data-id','claw');return e})())});await p.evaluate(()=>{__dev.save.funds+=1;__dev.act('abuy',(()=>{const e=document.createElement('b');e.setAttribute('data-id','tank_pump');return e})())});
ck(await p.evaluate(()=>!!localStorage.getItem('orbitforge.v1.bak')),'cópia de segurança criada ao salvar de novo');
// corrompe o principal
await p.evaluate(()=>localStorage.setItem('orbitforge.v1','{quebrado'));await p.reload();await p.waitForTimeout(900);
ck(await p.evaluate(()=>__dev.save.designs.length>0&&__dev.save.designs[0].name==='Antigo'),'principal corrompido: carrega a cópia de segurança');
ck(await p.evaluate(()=>/danificado/.test(document.getElementById('toast').textContent)),'avisa o jogador sobre a recuperação');
// corrompe os dois
await p.evaluate(()=>{localStorage.setItem('orbitforge.v1','xx');localStorage.setItem('orbitforge.v1.bak','yy')});await p.reload();await p.waitForTimeout(600);
ck(await p.evaluate(()=>__dev.save.designs.length>0)&&p.errs.length===0,'os dois corrompidos: começa do zero sem travar');
ck(await p.evaluate(()=>localStorage.getItem('orbitforge.v1.corrompido')==='xx'),'os dois corrompidos: o texto danificado fica guardado (o aviso diz "cópia guardada")');
await p.evaluate(()=>__dev.act('lefty'));await p.waitForTimeout(100);ck(await p.evaluate(()=>localStorage.getItem('orbitforge.v1.corrompido')==='xx'),'a cópia do save danificado sobrevive aos próximos salvamentos');
// armazenamento falhando
p=await mk();await p.goto(URL);await p.waitForTimeout(400);
await p.evaluate(()=>{Storage.prototype.setItem=function(){throw new Error('QuotaExceededError')};__dev.save.mode='career';__dev.save.funds=900000;__dev.act('abuy',(()=>{const e=document.createElement('b');e.setAttribute('data-id','claw');return e})())});
await p.waitForTimeout(700);
ck(p.errs.length===0&&await p.evaluate(()=>/salvar/.test(document.getElementById('toast').textContent)),'armazenamento cheio: o jogo continua e avisa');
// cartão de erro
p=await mk();await p.goto(URL);await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.tour=99;s.hints={};s.guide=99;__dev.go('flight')});await p.waitForTimeout(700);
await p.evaluate(()=>{setTimeout(()=>{throw new Error('erro de teste')},0)});await p.waitForTimeout(300);
ck(await p.evaluate(()=>!!document.getElementById('errcard')),'erro lançado mostra o cartão amigável');
ck(await p.evaluate(()=>/seguro/.test(document.getElementById('errcard').innerText)),'cartão diz que o progresso está seguro');
await p.evaluate(()=>{setTimeout(()=>{throw new Error('outro')},0)});await p.waitForTimeout(200);
ck(await p.evaluate(()=>document.querySelectorAll('#errcard').length===1),'erros repetidos não empilham cartões');
await p.click('#errretry');await p.waitForTimeout(200);
ck(await p.evaluate(()=>!document.getElementById('errcard')),'Tentar de novo fecha o cartão');
await p.evaluate(()=>{Promise.reject(new Error('promessa quebrada'))});await p.waitForTimeout(300);
ck(await p.evaluate(()=>!!document.getElementById('errcard')),'promessa rejeitada também mostra o cartão');
await p.click('#errmenu');await p.waitForTimeout(300);
ck(await p.evaluate(()=>__dev.F===null),'Voltar ao menu sai do voo sem travar');
// voo salvo: principal corrompido usa backup
p=await mk();await p.goto(URL);await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={};s.guide=99;__dev.go('flight')});await p.waitForTimeout(600);
await p.evaluate(()=>{__dev.F.w.t=20;__dev.act('fexit',document.body)});await p.evaluate(()=>{__dev.go('flight')});await p.waitForTimeout(300);
ck(await p.evaluate(()=>!!localStorage.getItem('orbitforge.flight')),'voo salvo existe');
await p.evaluate(()=>{const k='orbitforge.flight';localStorage.setItem(k+'.bak',localStorage.getItem(k));localStorage.setItem(k,'{lixo')});
await p.evaluate(()=>{__dev.act('fexit',document.body)}).catch(()=>{});await p.reload();await p.waitForTimeout(500);
await p.evaluate(()=>{__dev.save.tour=99;__dev.go('flight')});await p.waitForTimeout(600);
ck(await p.evaluate(()=>!!__dev.F&&!!__dev.F.w.active),'voo salvo principal corrompido: abre pelo backup');
console.log(bad?'FAIL safe':'OK   safe');await b.close();process.exit(bad?1:0)})();
