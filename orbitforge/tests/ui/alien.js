const {chromium}=require('playwright');const fs=require('fs');
// Colônia: pouso perto da colônia abre a loja; compra libera a peça; Joaquim embarca, chega à Terra e ganha aba; queda devolve o dinheiro
const lang=process.env.LANG2||'pt-BR';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true,locale:lang})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
let bad=0;const ck=(o,m)=>{if(!o){bad++;console.log('FAIL '+m)}else console.log('ok   '+m)};
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html?warn=0'));await p.waitForTimeout(400);
const w=fs.readFileSync(require('path').resolve(__dirname,'../pilot/leo.json'),'utf8');
await p.evaluate(w=>{const s=__dev.save;s.mode='career';s.tour=99;s.hints={};s.guide=99;s.funds=500000;s.missions=s.missions||{};localStorage.setItem('orbitforge.flight',JSON.stringify({v:1,ver:1,w,zoom:0.5,saved:Date.now()}))},w);
await p.evaluate(()=>__dev.act('fresume',document.body));await p.waitForTimeout(400);
await p.evaluate(()=>{const F=__dev.F;F.paused=false;__dev.ui.modal=null;document.querySelectorAll('.modal,.overlay').forEach(m=>m.remove());const v=F.w.active,B=F.w.bodies.luna;v.body='luna';v.landed=true;v.surf=B.colony.surf+200/B.radius;v.tilt=0;v.vx=0;v.vy=0;v.throttle=0;});
await p.waitForTimeout(900);
ck(await p.evaluate(()=>!document.querySelector('.overlay .box')&&/cúpula|dome/i.test((document.querySelector('#toast')||{}).innerText||'')),'pouso perto da colônia não abre a loja: avisa da cúpula');
// entrada a pé: o astronauta anda até a eclusa e toca ENTRAR NA COLÔNIA
await p.evaluate(()=>{const F=__dev.F,v=F.w.active,B=F.w.bodies.luna;v.surf=B.colony.surf+(__dev.Sim.domeOf(B).w+10)/B.radius;if(!OFCrew.count())OFCrew.count=()=>1;__dev.act('a_astro',document.body);OFAstro.dir=1;});
const atDoor=await p.waitForFunction(()=>OFAstro.colDoor&&getComputedStyle(document.querySelector('#as-col')).display!=='none',null,{timeout:15000}).then(()=>true,()=>false);
ck(atDoor,'astronauta chega à eclusa e o botão ENTRAR NA COLÔNIA aparece');
ck(await p.evaluate(()=>{const F=__dev.F,B=F.w.bodies.luna,u=__dev.Sim.domeLocal(F.w,B,F.w.active.x,F.w.active.y)[0]-OFAstro.sx;return u>=__dev.Sim.domeOf(B).w}),'o vidro barra o astronauta (não atravessa a cúpula)');
await p.evaluate(()=>{OFAstro.dir=0;document.querySelector('#as-col').click()});await p.waitForTimeout(300);
ck(await p.evaluate(()=>!!document.querySelector('.overlay .box')&&/Joaquim/.test(document.querySelector('.overlay .box').innerText)),'astronauta entra na colônia pela eclusa: loja abre');
ck(await p.evaluate(()=>getComputedStyle(document.querySelector('#astro-ui')).visibility==='hidden'),'com a loja aberta a interface do astronauta some (não cobre o modal)');
const scan=async tag=>{if(lang!=='en-US')return;const t=await p.evaluate(()=>{const out=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const s=n.nodeValue.trim();if(s&&n.parentElement&&n.parentElement.offsetParent!==null)out.push(s)}return out});const bad2=[...new Set(t.filter(s=>!/Módulo/.test(s)&&(/[ãõçáéíóúâêôà]/i.test(s)||/\b(de|do|da|com|para|nave|foguete|missão|peça|voo|tanque|motor|você|não|até|Loja)\b/i.test(s))))];if(bad2.length){bad++;console.log('FAIL i18n '+tag+': '+bad2.slice(0,8).join(' || '))}};
await scan('colony');
const f0=await p.evaluate(()=>__dev.save.funds);
await p.evaluate(()=>__dev.act('abuy',(()=>{const e=document.createElement('b');e.setAttribute('data-id','claw');return e})()));
ck(await p.evaluate(f0=>!!__dev.save.alien.owned.claw&&__dev.save.funds<f0,f0),'compra do item desconta fundos e libera');
await p.evaluate(()=>__dev.act('ainvite',document.body));
ck(await p.evaluate(()=>__dev.F.w.active.joaquim===true&&__dev.save.alien.pending>0),'Joaquim embarcou (pago)');
await p.evaluate(()=>{OFAstro.stop();});
const f1=await p.evaluate(()=>__dev.save.funds);
// morre: reembolso
await p.evaluate(()=>{const v=__dev.F.w.active;v.landed=false;v.y*=1;v.dead=true;v.reason='teste'});await p.waitForFunction(()=>__dev.save.alien.pending===0,null,{timeout:4000}).catch(()=>{});await p.waitForTimeout(200);
ck(await p.evaluate(f=>__dev.save.alien.pending===0&&__dev.save.funds>f&&!__dev.save.alien.joaquim,f1),'nave destruída: reembolso, Joaquim fica na Lua');
await p.evaluate(()=>{__dev.F.over=null;__dev.F.overT=0;document.querySelectorAll('.overlay').forEach(m=>m.remove());__dev.ui.modal=null});
// novo embarque e chegada à Terra
await p.evaluate(()=>{const F=__dev.F,w=F.w;const v=w.vessels.find(x=>!x.dead);w.active=v;v.body='luna';v.landed=true;v.surf=w.bodies.luna.colony.surf;v.joaquim=true;__dev.save.alien.pending=100000;v.rocks=450;F.colSeen=true;F.over=null;F.overT=0;});await p.waitForTimeout(300);
await p.evaluate(()=>{const F=__dev.F,v=F.w.active;v.body='terra';v.landed=true;v.surf=Math.PI/2;F.paused=false;});await p.waitForTimeout(900);
ck(await p.evaluate(()=>__dev.save.alien.joaquim===true&&__dev.save.alien.rocks>=450),'chegada à Terra: Joaquim mora aqui + pedras entregues');
ck(await p.evaluate(()=>!![...document.querySelectorAll('#nav button')].find(x=>x.dataset.go==='joaquim')),'aba JOAQUIM aparece');
await p.evaluate(()=>__dev.go('joaquim'));await p.waitForTimeout(300);await scan('joaquim');
ck(await p.evaluate(()=>document.querySelectorAll('.item').length>=8),'loja lista os 8 itens');
await p.evaluate(()=>__dev.go('build'));await p.waitForTimeout(300);await scan('build');
console.log(er.join('|')||'sem erros JS');if(er.length)bad++;
console.log(bad?'FAIL alien-ui':'OK   alien-ui');await b.close();process.exit(bad?1:0)})();
