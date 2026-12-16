// "Ir ao Nó": acelera até ~15 s antes do início da queima do nó de manobra.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={h_stage:1,h_turn:1,h_orbit:1,h_ap:1,h_circ:1};__dev.go('build')});await p.tap('[data-act=launch]');await p.waitForTimeout(600);
await p.evaluate(()=>{const w=__dev.F.w,V=w.active,B=w.bodies[w.rootId],mu=B.surfaceG*B.radius*B.radius,r=B.radius+150000;V.landed=false;V.x=0;V.y=r;V.vx=-Math.sqrt(mu/r)*1.15;V.vy=0;V.throttle=0;V.age=100});
// sem nó: recusa
await p.tap('[data-act=pop_man]');await p.waitForTimeout(150);
await p.evaluate(()=>document.querySelector('[data-act=wnd]').click());await p.waitForTimeout(150);
const noNode=await p.evaluate(()=>!!__dev.F.autoWarp);
await p.evaluate(()=>{const w=__dev.F.w,V=w.active,el=__dev.Sim.elements(w,V);__dev.F.node={nu:Math.PI,pro:100,rad:0,body:V.body}});
await p.tap('[data-act=pop_man]');await p.waitForTimeout(150); // o menu fecha ao escolher um item: reabre para a 2ª tentativa (agora com nó)
await p.evaluate(()=>document.querySelector('[data-act=wnd]').click());await p.waitForTimeout(200);
const started=await p.evaluate(()=>!!__dev.F.autoWarp);
let done=false;for(let i=0;i<300;i++){await p.waitForTimeout(150);done=await p.evaluate(()=>!__dev.F.autoWarp);if(done)break}
const apT=await p.evaluate(()=>{const w=__dev.F.w;return __dev.Sim.eventTimes(w,w.active).ap});
console.log('ap restante',apT.toFixed(1),'sem nó recusado',!noNode,'iniciou',started,'terminou',done,errs);
const ok=!noNode&&started&&done&&apT>10&&apT<40&&!errs.length;console.log(ok?'OK   an':'FAIL an');await b.close();process.exit(ok?0:1)})();
