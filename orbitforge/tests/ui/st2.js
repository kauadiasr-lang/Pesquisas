// Rótulo de status do HUD: reentrada (descendo na atmosfera com Pe≥0) e órbita instável (Pe baixo, fora de descida).
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={h_stage:1,h_turn:1,h_orbit:1,h_ap:1,h_circ:1,h_land:1,h_heat:1,h_maxq:1};__dev.go('build')});await p.tap('[data-act=launch]');await p.waitForTimeout(600);
const status=async()=>p.evaluate(()=>[...document.querySelectorAll('#hud .tl')].map(e=>e.innerText).join(' ').match(/STATUS\s+([A-Z ]+)/)?.[1]);
async function set(alt,vx,vy){await p.evaluate(([alt,vx,vy])=>{const w=__dev.F.w,V=w.active,B=w.bodies[w.rootId];V.landed=false;V.x=0;V.y=B.radius+alt;V.vx=vx;V.vy=vy;V.throttle=0;V.age=100;V.sas='off';V.T=0},[alt,vx,vy]);await p.waitForTimeout(500)}
await set(38000,-2800,-500);const a=await status();
const vx=await p.evaluate(()=>{const w=__dev.F.w,B=w.bodies[w.rootId],r=B.radius+150000;for(let v=2200;v>1000;v-=5){const el=__dev.Sim.elementsFrom(B,0,r,-v,0);if(el.peAlt>=20000&&el.peAlt<=40000)return v}return 0});
await set(150000,-vx,0);const c=await status(); // apoastro: Pe dentro da atmosfera, ainda longe dela
console.log(JSON.stringify({a,c}),errs);
const ok=/REENTRY/.test(a)&&/UNSTABLE/.test(c||'')&&!errs.length;console.log(ok?'OK   st2':'FAIL st2');await b.close();process.exit(ok?0:1)})();
