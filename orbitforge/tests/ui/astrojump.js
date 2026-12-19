// 0.33.5: botão PULAR (e espaço/seta para cima) faz o astronauta pular fora da nave; não pula sem oxigênio; o botão fica desabilitado durante o pulo.
// 0.33.7: segurar ◀/▶ e tocar PULAR com outro dedo não para a caminhada (antes soltar qualquer dedo zerava a direção).
// 0.33.6: pulo com física — altura v0²/2g pela gravidade da superfície (Luna bem mais alto que a Terra) e, andando, o pulo segue na direção do passo.
const {chromium}=require('playwright');
const URL='file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0&guide=0';
(async()=>{const b=await chromium.launch();let bad=0;const er=[];const chk=(c,m)=>{if(!c){console.log('FAIL astrojump:',m);bad++}};
const p=await (await b.newContext({viewport:{width:390,height:780},isMobile:true,hasTouch:true,locale:'pt-BR'})).newPage();p.on('pageerror',e=>er.push(e.message));
await p.goto(URL);await p.waitForTimeout(300);await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.guide=99;__dev.go('flight')});await p.waitForTimeout(400);
await p.evaluate(()=>{const F=__dev.F,w=F.w,v=w.active,S=__dev.Sim,B=w.bodies.luna;v.body='luna';v.landed=true;v.age=100;v.throttle=0;
 const ph=0.4,r=S.groundR(w,B,ph)+3;v.x=r*Math.cos(ph);v.y=r*Math.sin(ph);v.vx=-B.omega*v.y;v.vy=B.omega*v.x;v.ang=ph-Math.PI/2;v.landed=false;
 for(let i=0;i<600&&!v.landed;i++)S.stepWorld(w,0.02,{rot:0});OFAstro.start();OFAstro.phase='out';OFAstro.sx=9;OFAstro.o2=100});
await p.waitForTimeout(300);
chk(await p.isVisible('#as-j'),'botão PULAR não aparece ao ar livre');
await p.tap('#as-j');await p.waitForTimeout(150);
const j1=await p.evaluate(()=>({jt:OFAstro.jt,dis:document.querySelector('#as-j').disabled}));
chk(j1.jt!=null&&j1.jt<0.5,'pulo não começou ('+JSON.stringify(j1)+')');
chk(j1.dis,'botão não desabilitou no ar');
await p.tap('#as-j');await p.waitForTimeout(100);
const j2=await p.evaluate(()=>OFAstro.jt);chk(j2!=null&&j2<0.5,'segundo toque reiniciou o pulo no ar');
const plan=await p.evaluate(()=>({lu:OFAstro.jumpPlan(OFAstro.g),te:OFAstro.jumpPlan(9.8)}));
chk(plan.lu.h>2&&plan.lu.h>4*plan.te.h,'Luna deveria pular bem mais alto que a Terra ('+plan.lu.h.toFixed(2)+' m × '+plan.te.h.toFixed(2)+' m)');
let peak=0;for(let i=0;i<40;i++){peak=Math.max(peak,await p.evaluate(()=>OFAstro.jy||0));await p.waitForTimeout(60)}
chk(peak>1.8,'pico do pulo na Luna baixo: '+peak.toFixed(2)+' m');
await p.waitForTimeout((plan.lu.T+0.6)*1000);
const j3=await p.evaluate(()=>({jt:OFAstro.jt,dis:document.querySelector('#as-j').disabled}));
chk(j3.jt===null&&!j3.dis,'pulo não terminou ('+JSON.stringify(j3)+')');
await p.keyboard.press('Space');await p.waitForTimeout(100);
chk(await p.evaluate(()=>OFAstro.jt!=null),'espaço não pulou');
await p.evaluate(()=>{OFAstro.o2=0;OFAstro.jt=null});await p.waitForTimeout(50);
await p.keyboard.press('Space');await p.waitForTimeout(50);
chk(await p.evaluate(()=>OFAstro.jt===null),'pulou sem oxigênio');
await p.evaluate(()=>{OFAstro.o2=100;OFAstro.deadT=null;OFAstro.deadDone=false;OFAstro.jt=null;OFAstro.sx=-3});// sem oxigênio ele morre (astrodeath); aqui só revive para seguir testando o puloawait p.waitForTimeout(80);
const x0=await p.evaluate(()=>{OFAstro.dir=1;OFAstro.hold=1;return OFAstro.sx});await p.waitForTimeout(150);await p.evaluate(()=>OFAstro.jump());
await p.waitForTimeout(plan.lu.T*1000+400);const x1=await p.evaluate(()=>{const s=OFAstro.sx;OFAstro.dir=0;OFAstro.hold=0;return s});
// andando a 1,6 m/s por ~3,7 s no ar + o controle no ar: avança bem mais que parado
chk(x1-x0>5,'pulo andando não seguiu na direção ('+(x1-x0).toFixed(1)+' m)');
await p.evaluate(()=>{OFAstro.jt=null;OFAstro.dir=0;OFAstro.hold=0;OFAstro.sx=-3});await p.waitForTimeout(80);
const mt=await p.evaluate(async()=>{const ev=(el,type,id)=>el.dispatchEvent(new PointerEvent(type,{pointerId:id,bubbles:true,cancelable:true,pointerType:'touch'}));
  const R=document.querySelector('#as-r'),J=document.querySelector('#as-j');ev(R,'pointerdown',1);const x0=OFAstro.sx;
  ev(J,'pointerdown',2);ev(J,'pointerup',2);const d1=OFAstro.dir;await new Promise(r=>setTimeout(r,500));const x1=OFAstro.sx;ev(R,'pointerup',1);return{d1,dx:x1-x0,d2:OFAstro.dir}});
chk(mt.d1===1,'soltar o dedo do PULAR parou a caminhada (dir '+mt.d1+')');
chk(mt.dx>0.4,'não andou enquanto pulava ('+mt.dx.toFixed(2)+' m em 0,5 s)');
chk(mt.d2===0,'soltar o ▶ não parou');
chk(er.length===0,'erros de página: '+er.join('|'));
await b.close();if(bad){console.log('astrojump: '+bad+' falha(s)');process.exit(1)}console.log('astrojump: OK')})();
