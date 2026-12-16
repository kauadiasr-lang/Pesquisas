// SAS MANOBRA: a nave gira para a direção da queima do nó (aqui: nó retrógrado no apoastro).
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={h_stage:1,h_turn:1,h_orbit:1,h_ap:1,h_circ:1};__dev.go('build')});await p.tap('[data-act=launch]');await p.waitForTimeout(600);
await p.evaluate(()=>{const w=__dev.F.w,V=w.active,B=w.bodies[w.rootId],mu=B.surfaceG*B.radius*B.radius,r=B.radius+150000;V.landed=false;V.x=0;V.y=r;V.vx=-Math.sqrt(mu/r)*1.15;V.vy=0;V.throttle=0;V.age=100;V.sas='hold';V.holdAng=0;V.ang=0});
// sem nó, o SAS MANOBRA não deve ser selecionável pelo ciclo
const seen=new Set();await p.tap('[data-act=pop_sas]');await p.waitForTimeout(150);for(const m of await p.evaluate(()=>[...document.querySelectorAll('.popm [data-act=sasset]')].map(e=>e.dataset.m)))seen.add(m);await p.tap('[data-act=pop_sas]');await p.waitForTimeout(100); // 0.33: o modo do SAS agora é escolhido num menu (antes: botão que alternava)
await p.evaluate(()=>{__dev.F.w.active.sas='hold'});
await p.evaluate(()=>{const V=__dev.F.w.active;__dev.F.node={nu:Math.PI,pro:-120,rad:0,body:V.body}});
await p.tap('[data-act=pop_sas]');await p.waitForTimeout(150);await p.tap('.popm [data-act=sasset][data-m=node]');await p.waitForTimeout(150);
const sas=await p.evaluate(()=>__dev.F.w.active.sas);
let err=9;for(let i=0;i<400;i++){await p.waitForTimeout(150);err=await p.evaluate(()=>{const w=__dev.F.w,V=w.active,el=__dev.Sim.elements(w,V),st=__dev.Sim.stateAtNu(el,__dev.F.node.nu);const want=Math.atan2(-st.vx,st.vy)+Math.PI;let d=V.ang-want;d=Math.atan2(Math.sin(d),Math.cos(d));return Math.abs(d)});if(err<0.12)break;}
console.log('ciclo sem nó viu node?',seen.has('node'),'sas',sas,'erro de ângulo',err.toFixed(3),errs);
const ok=!seen.has('node')&&sas==='node'&&err<0.12&&!errs.length;console.log(ok?'OK   sn':'FAIL sn');await b.close();process.exit(ok?0:1)})();
