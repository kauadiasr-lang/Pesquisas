// Montagem por toque em retrato: selecionar peça na paleta e tocar na grade monta um foguete válido que lança.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.designs.push({name:'Toque',parts:[]});s.cur=s.designs.length-1;__dev.go('build')});await p.waitForTimeout(300);
const n=()=>p.evaluate(()=>__dev.save.designs[__dev.save.cur].parts.length);
async function put(pid,gx,gy){ // toca na paleta e depois na célula (gx,gy)
  const pi=p.locator('[data-part='+pid+']');await pi.scrollIntoViewIfNeeded();await pi.tap();await p.waitForTimeout(120);
  const pos=await p.evaluate(([gx,gy])=>{const cv=document.querySelector('canvas');const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,__dev.ui.q||2);return [r.left+__dev.B.ox/d+(gx+0.5)*__dev.B.cell,r.top+__dev.B.oy/d-(gy+0.5)*__dev.B.cell]},[gx,gy]);
  await p.touchscreen.tap(pos[0],pos[1]);await p.waitForTimeout(150);}
await put('eng_hawk',-1,0);const a=await n();
await put('tank_s',-1,1);const c=await n();
await put('pod',-1,3);const d=await n();
await p.evaluate(()=>document.querySelector('[data-act=undo]').scrollIntoView&&0);
await p.tap('[data-act=undo]');await p.waitForTimeout(150);const u=await n();
await p.tap('[data-act=redo]');await p.waitForTimeout(150);const r2=await n();
console.log('partes',a,c,d,'undo',u,'redo',r2);
const ok=a===1&&c===2&&d===3&&u===2&&r2===3&&!errs.length;
if(ok){await p.tap('[data-act=launch]');await p.waitForTimeout(800);}
const fl=await p.evaluate(()=>__dev.ui.screen);
console.log(ok&&fl==='flight'?'OK   tb':'FAIL tb '+fl,errs);await b.close();process.exit(ok&&fl==='flight'?0:1)})();
