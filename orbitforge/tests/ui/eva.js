// 0.36.1: caminhada com as mecânicas dos tripulantes — traje e acessórios valem de verdade, saúde e queda, desmaio, amostras pagas na volta,
// bandeira, foto panorâmica, temperatura, traje rasgado + kit, caixa de oxigênio, memorial, recordes e desmaio por força G no voo.
const {chromium}=require('playwright');
const URL='file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0&guide=0';
(async()=>{const b=await chromium.launch();let bad=0;const er=[];const chk=(c,m)=>{if(!c){console.log('FAIL eva:',m);bad++}else console.log('ok  ',m)};
const p=await (await b.newContext({viewport:{width:390,height:780},isMobile:true,hasTouch:true,locale:'pt-BR'})).newPage();p.on('pageerror',e=>er.push(e.message));
await p.goto(URL);await p.waitForTimeout(300);
// tripulante de teste com traje Explorador, tanque extra, jato-pack, bolsa, câmera e lanterna (embarcado em 1º)
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.guide=99;s.funds=100000;OFCrew.count();const S=OFCrew.state();const a=OFCrew.candidate(4242);a.name='Teste Um';a.skills=[1,14,25];a.lv=1;a.xp=0;a.suit='exp';a.acs=['tank2','jet','bag','cam','lamp'];S.roster.push(a);S.board=[a.id];localStorage.setItem('orbitforge.crew.proto2',JSON.stringify(S));__dev.go('flight')});
await p.waitForTimeout(400);
const land=async(body)=>{await p.evaluate(bd=>{if(OFAstro.on){OFAstro.stop();if(OFAstro.onEnd)OFAstro.onEnd();}const F=__dev.F,w=F.w,v=w.active,S=__dev.Sim,B=w.bodies[bd];v.body=bd;v.age=100;v.throttle=0;
 let ph=0.4,best=1e9;for(let k=0;k<400;k++){const q=0.4+k*7/B.radius;let sl=0;for(let m=-8;m<=8;m+=2)sl=Math.max(sl,Math.abs(S.groundR(w,B,q+(m+2)/B.radius)-S.groundR(w,B,q+m/B.radius)));if(sl<best){best=sl;ph=q}} /* chão plano: a nave de teste não tomba */const r=S.groundR(w,B,ph)+3;v.x=r*Math.cos(ph);v.y=r*Math.sin(ph);v.vx=-B.omega*v.y;v.vy=B.omega*v.x;v.ang=ph-Math.PI/2;v.landed=false;
 for(let i=0;i<600&&!v.landed;i++)S.stepWorld(w,0.02,{rot:0});__dev.act('a_astro',document.body);},body);await p.waitForTimeout(2300);
 await p.evaluate(()=>{OFAstro.phase='out';OFAstro.dir=0;OFAstro.hold=0;OFAstro.jt=null});await p.waitForTimeout(100);};
await land('luna');
// 1) equipamento
const g=await p.evaluate(()=>({G:OFAstro.G,name:OFAstro.W&&OFAstro.W.name,lu:OFAstro.jumpPlan(1.62).h}));
chk(g.name==='Teste Um','sai da nave o 1º embarcado ('+g.name+')');
chk(Math.abs(g.G.o2Cap-1.75)<1e-9&&Math.abs(g.G.speed-0.81)<1e-9&&Math.abs(g.G.jump-1.6)<1e-9&&g.G.bag===6&&g.G.cam&&g.G.lamp&&g.G.jet,'traje+acessórios viram números reais: '+JSON.stringify(g.G));
chk(g.lu>4.4,'jato-pack pula mais alto na Luna ('+g.lu.toFixed(2)+' m; sem ele 2,78 m)');
const o2a=await p.evaluate(async()=>{OFAstro.sx=30;OFAstro.o2=100;await new Promise(r=>setTimeout(r,2000));return OFAstro.o2});
chk(o2a<100&&o2a>98.9,'longe da nave gasta devagar com tanque maior ('+o2a.toFixed(2)+'% em 2 s; 150 s×1,75 de ar)');
chk(/TESTE UM/.test(await p.evaluate(()=>document.querySelector('#as-nm').textContent)),'cartão mostra o nome do astronauta');
// 2) desmaio sem ar e resgate perto da nave
await p.evaluate(()=>{OFAstro.o2=0;OFAstro.hp=100});await p.waitForTimeout(700);
const f1=await p.evaluate(()=>({f:OFAstro.faint!=null,hp:OFAstro.hp,st:document.querySelector('#as-st').textContent,l:getComputedStyle(document.querySelector('#as-l')).display,dead:OFAstro.deadT!=null}));
chk(f1.f&&!f1.dead&&f1.hp<99&&f1.hp>90&&/DESMAIADO/.test(f1.st)&&f1.l==='none','sem ar desmaia (não morre na hora) e a saúde cai: '+JSON.stringify(f1));
await p.evaluate(()=>{OFAstro.sx=1});await p.waitForTimeout(1200);
const f2=await p.evaluate(()=>({f:OFAstro.faint!=null,o2:OFAstro.o2}));chk(!f2.f&&f2.o2>15,'perto da nave o oxigênio volta e ele acorda: '+JSON.stringify(f2));
// 3) queda: ~8 m na Luna (o chão desce um pouco) ≈ 5,2 m/s; o jato-pack freia 40% → 3,1 m/s, sem dano. Sem jato: dano e traje rasgado
const fallTest=async()=>p.evaluate(async()=>{OFAstro.sx=12;OFAstro.hp=100;OFAstro.o2=100;OFAstro.tear=false;await new Promise(r=>setTimeout(r,150));OFAstro.ftop=OFAstro.ft=OFAstro.ft+8;OFAstro.falling=true;OFAstro.fvy=0;await new Promise(r=>setTimeout(r,4500));return{hp:OFAstro.hp,tear:OFAstro.tear,fall:OFAstro.ses.fall,falling:OFAstro.falling}});
const q1=await fallTest();chk(!q1.falling&&q1.hp>99.9&&!q1.tear,'com jato-pack a queda de 8 m na Luna não machuca: '+JSON.stringify(q1));
await p.evaluate(()=>{OFAstro.G=Object.assign({},OFAstro.G,{jet:false})});
const q2=await fallTest();chk(q2.hp<85&&q2.hp>60&&q2.tear&&q2.fall>7,'sem jato a queda machuca (~24) e rasga o traje: '+JSON.stringify(q2));
// 4) traje rasgado: vaza 3×; conserta com o kit
chk(await p.isVisible('#as-fix'),'botão CONSERTAR aparece com o traje rasgado');
await p.evaluate(()=>{OFAstro.o2=80});const lk=await p.evaluate(async()=>{const a=OFAstro.o2;await new Promise(r=>setTimeout(r,1000));return a-OFAstro.o2});
chk(lk>1.0,'rasgado gasta 3× mais ar ('+lk.toFixed(2)+'%/s; inteiro 0,38%/s)');
await p.tap('#as-fix');await p.waitForTimeout(400);chk(await p.evaluate(()=>OFAstro.busy&&OFAstro.busy.kind==='repair'),'consertando (fica parado)');
await p.waitForTimeout(4000);const rp=await p.evaluate(()=>({t:OFAstro.tear,k:OFAstro.kits}));chk(!rp.t&&rp.k===0,'traje consertado, kit gasto: '+JSON.stringify(rp));
// andar de verdade conta nos recordes
await p.evaluate(()=>{OFAstro.dir=1});await p.waitForTimeout(1500);await p.evaluate(()=>{OFAstro.dir=0});
// 5) amostra, bandeira e foto
const f0=await p.evaluate(()=>__dev.save.funds);
await p.tap('#as-smp');await p.waitForTimeout(2100);chk(await p.evaluate(()=>OFAstro.bag.length===1&&OFAstro.bag[0]==='luna'),'amostra da Luna na bolsa');
await p.tap('#as-flag');await p.waitForTimeout(2500);const fl=await p.evaluate(()=>({f:__dev.save.eva.flags.luna,fu:__dev.save.funds}));
chk(fl.f&&fl.f.name==='Teste Um'&&fl.fu-f0===5000,'bandeira fincada na Luna paga 2× a amostra: '+JSON.stringify(fl));
chk(!(await p.isVisible('#as-flag')),'só uma bandeira por corpo');
const z0=await p.evaluate(()=>__dev.F.zoom);await p.tap('#as-cam');await p.waitForTimeout(1500);const zm=await p.evaluate(()=>__dev.F.zoom);
await p.waitForTimeout(1800);const ph=await p.evaluate(()=>({f:__dev.save.eva.photos.luna,fu:__dev.save.funds,z:__dev.F.zoom}));
chk(zm>z0*1.5,'panorâmica afasta a câmera ('+z0.toFixed(3)+'→'+zm.toFixed(3)+')');chk(ph.f&&ph.fu-f0===7500&&Math.abs(ph.z-z0)<1e-9,'foto paga e a câmera volta: '+JSON.stringify(ph));
// 6) caixa de oxigênio
await p.evaluate(()=>{OFAstro.sx=40});await p.waitForTimeout(150);const fb=await p.evaluate(()=>__dev.save.funds);await p.tap('#as-box');await p.waitForTimeout(150);
const bx=await p.evaluate(()=>({n:__dev.save.eva.boxes.length,fu:__dev.save.funds,c:OFAstro.boxes}));chk(bx.n===1&&fb-bx.fu===400&&bx.c===0,'caixa de O₂ no chão por $ 400: '+JSON.stringify(bx));
await p.evaluate(()=>{OFAstro.o2=40});await p.waitForTimeout(800);const br=await p.evaluate(()=>({o2:OFAstro.o2,box:__dev.save.eva.boxes[0].o2}));
chk(br.o2>55&&br.box<140,'perto da caixa o traje recarrega e a caixa esvazia: '+JSON.stringify(br));
// 7) entrar guarda as amostras na nave; pouso na Terra paga
await p.evaluate(()=>{OFAstro.sx=1;OFAstro.enter()});await p.waitForTimeout(2600);
const sv=await p.evaluate(()=>({s:__dev.F.w.active.samples,k:OFAstro.kits,b:OFAstro.boxes}));chk(sv.s&&sv.s.length===1&&sv.k===1&&sv.b===1,'amostra guardada na nave; kit e caixa repostos: '+JSON.stringify(sv));
const dl=await p.evaluate(()=>{const v=__dev.F.w.active;const r=OFAstro.deliver({samples:['luna','luna','luna','luna']});return{r,c:__dev.save.eva.samp.luna,keep:v.samples.length}});
chk(dl.r.pay===2500*3+250&&dl.c===4,'3 primeiras amostras de um corpo pagam cheio, a 4ª 10%: '+JSON.stringify(dl));
// 8) recordes gravados
const rec=await p.evaluate(()=>OFCrew.walker().a.rec);chk(rec&&rec.walk>1.5&&rec.samples===1&&rec.flags===1&&rec.photos===1&&rec.evas>=1&&rec.bodies.includes('luna')&&rec.fall>7,'recordes pessoais gravados: '+JSON.stringify(rec));
// 9) temperatura: Vulcano machuca sem traje térmico e não machuca com ele
await land('vulc');await p.evaluate(()=>{OFAstro.sx=12;OFAstro.hp=100;OFAstro.o2=100});await p.waitForTimeout(1000);
const v1=await p.evaluate(()=>({hp:OFAstro.hp,ch:document.querySelector('#as-chips').textContent}));chk(v1.hp<99.2&&/Calor 430/.test(v1.ch),'Vulcano sem traje térmico tira saúde: '+JSON.stringify(v1));
await p.evaluate(()=>{OFAstro.G=Object.assign({},OFAstro.G,{thermal:true});OFAstro.hp=100});await p.waitForTimeout(1000);
const v2=await p.evaluate(()=>({hp:OFAstro.hp,ch:document.querySelector('#as-chips').textContent}));chk(v2.hp===100&&/traje térmico/.test(v2.ch),'traje térmico protege: '+JSON.stringify(v2));
// 10) morte na queda vai para o memorial
await p.evaluate(()=>{OFAstro.G=Object.assign({},OFAstro.G,{jet:false,thermal:false})});
await p.evaluate(async()=>{OFAstro.hp=5;OFAstro.ftop=OFAstro.ft=OFAstro.ft+12;OFAstro.falling=true;OFAstro.fvy=0});await p.waitForFunction(()=>!OFAstro.on,null,{timeout:15000}).catch(()=>{});await p.waitForTimeout(200);
const m=await p.evaluate(()=>({on:OFAstro.on,mem:OFCrew.state().memorial,t:(document.querySelector('#toast')||{}).textContent||''}));
chk(!m.on&&m.mem&&m.mem[0]&&m.mem[0].name==='Teste Um'&&/queda/.test(m.mem[0].cause)&&m.mem[0].bodyName==='Vulcano'&&m.mem[0].rec&&m.mem[0].rec.flags===1,'morte na queda entra no memorial com os recordes: '+JSON.stringify(m.mem&&m.mem[0]));
chk(/morreu na queda/.test(m.t),'aviso diz a causa: '+m.t);
// 11) força G: acima de 8 G por 1,5 s a tripulação desmaia e o giro não responde
const gf=await p.evaluate(async()=>{const S=OFCrew.state();S.board=[0];localStorage.setItem('orbitforge.crew.proto2',JSON.stringify(S));const F=__dev.F,w=F.w,v=w.active,B=w.bodies.terra,r=B.radius+150000;v.body='terra';v.landed=false;v.x=r;v.y=0;v.vx=0;v.vy=Math.sqrt(B.mu/r);v.angVel=0;v.sas='off';F.crewT=0;
 await new Promise(r=>setTimeout(r,1200));const t0=performance.now();let lt=t0;await new Promise(res=>{const f=t=>{const dt=(t-lt)/1000;lt=t;v.vx+=95*Math.min(dt,0.05);if(t-t0<3200)requestAnimationFrame(f);else res();};requestAnimationFrame(f);});
 const g=F.gst?{faint:F.gst.faint,e:F.gst.e}:null;F.input.rot=1;const a0=v.angVel;await new Promise(r=>setTimeout(r,500));return{g,dA:Math.abs(v.angVel-a0),crew:F.crewOn,veil:+(document.getElementById('gfaint')||{style:{opacity:0}}).style.opacity}});
chk(gf.crew&&gf.g&&gf.g.faint>0,'9,7 G por 3 s: tripulação desmaia: '+JSON.stringify(gf));chk(gf.dA<1e-6,'desmaiada, o giro não responde (Δω '+gf.dA+')');chk(gf.veil>0.5,'véu escuro na tela ('+gf.veil+')');
await p.evaluate(()=>{__dev.F.input.rot=0});
chk(!er.length,'sem erros JS: '+er.join(' | '));
await b.close();if(bad){console.log('eva: '+bad+' falha(s)');process.exit(1)}console.log('eva: OK')})();
