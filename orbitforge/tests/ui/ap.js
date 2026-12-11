// "Ir ao Apoastro/Periastro": acelera o tempo sozinho e para perto do evento, sem erro.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={h_stage:1,h_turn:1,h_orbit:1,h_ap:1,h_circ:1};__dev.go('build')});await p.tap('[data-act=launch]');await p.waitForTimeout(600);
await p.evaluate(()=>{const w=__dev.F.w,V=w.active,B=w.bodies[w.rootId],mu=B.surfaceG*B.radius*B.radius,r=B.radius+150000;V.landed=false;V.x=0;V.y=r;V.vx=-Math.sqrt(mu/r)*1.15;V.vy=0;V.throttle=0;V.age=100});
const res={};for(const kind of ['ap','pe']){
  const t0=await p.evaluate(()=>{const w=__dev.F.w;return __dev.Sim.eventTimes(w,w.active)});
  await p.evaluate(()=>document.querySelector('#bmore').click());await p.waitForTimeout(150);
  await p.evaluate(k=>document.querySelector('[data-act='+(k==='ap'?'wap':'wpe')+']').click(),kind);
  let t=null;for(let i=0;i<300;i++){await p.waitForTimeout(150);const o=await p.evaluate(()=>({aw:!!__dev.F.autoWarp,et:__dev.Sim.eventTimes(__dev.F.w,__dev.F.w.active)}));t=o.et;if(!o.aw)break}
  const aw=await p.evaluate(()=>!!__dev.F.autoWarp);res[kind]={before:t0&&Math.round(t0[kind]),after:t&&Math.round(t[kind]),done:!aw};
  await p.evaluate(()=>{__dev.F.warpI=0});
}
console.log(JSON.stringify(res),errs);
// após chegar: tempo restante pequeno (<10 s) ou acabou de passar (próximo evento ~meia órbita/perto de 1 período)
const near=(r,per)=>r.after!==null&&(r.after<12||r.after>per-12);
const ok=res.ap.done&&res.pe.done&&res.ap.before>20&&near(res.ap,6000)&&near(res.pe,6000)&&!errs.length;console.log(ok?'OK   ap':'FAIL ap');await b.close();process.exit(ok?0:1)})();
