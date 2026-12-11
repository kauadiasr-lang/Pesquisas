// Painel do construtor: empuxo/TWR de decolagem = só o 1º estágio (não a soma de todos os motores) e bate com a aceleração real na plataforma.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(500);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;__dev.go('build')});await p.waitForTimeout(500);
const txt=await p.evaluate(()=>document.querySelector('#binfo').innerText);
const kn=+(txt.match(/(\d+) kN/)||[])[1],twr=+(txt.match(/TWR ([\d.]+)/)||[])[1];
const r=await p.evaluate(()=>{const S=__dev.Sim,w=__dev.F&&__dev.F.w;return null});
await p.tap('[data-act=launch]');await p.waitForTimeout(500);
const real=await p.evaluate(()=>{const w=__dev.F.w,V=w.active,g=w.bodies[w.rootId].surfaceG;const m=V.m;__dev.Sim.stage(w,V);V.throttle=1;const y0=V.vy;for(let i=0;i<20;i++)__dev.Sim.stepWorld(w,0.1);return {a:(V.vy-y0)/2+g,g,m}});
const twrReal=real.a/real.g;
console.log(txt.split('\n')[1],'| aceleração real TWR',twrReal.toFixed(2),errs);
const ok=!errs.length&&Math.abs(twr-twrReal)<0.06&&kn>0;console.log(ok?'OK   tw':'FAIL tw');await b.close();process.exit(ok?0:1)})();
