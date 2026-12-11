const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({locale:'pt-BR',viewport:{width:800,height:360},deviceScaleFactor:2,hasTouch:true,isMobile:true});const p=await ctx.newPage();
const cdp=await ctx.newCDPSession(p);
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(500);
const T=async(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
// builder: novo projeto, selecionar cápsula e tocar na grade
await p.evaluate(()=>{const d=__dev.save.designs;d.push({name:'T',parts:[]});__dev.save.cur=d.length-1;__dev.go('missions');__dev.go('build')});await p.waitForTimeout(300);
await p.tap('[data-part=pod]');
const bc=await p.evaluate(()=>{const r=document.querySelector('#bc').getBoundingClientRect();return [r.x,r.y,r.width,r.height]});
const g=await p.evaluate(()=>{const d=window.devicePixelRatio||1;return [__dev.B.ox/d,__dev.B.oy/d,__dev.B.cell]});await p.touchscreen.tap(bc[0]+g[0]+0.5*g[2],bc[1]+g[1]-g[2]);await p.waitForTimeout(300);
console.log('partes após toque:',await p.evaluate(()=>__dev.save.designs[__dev.save.cur].parts.length));
// arrastar do canvas: tocar e arrastar a peça colocada
await p.tap('[data-part=tank_l]');
await T('touchStart',bc[0]+bc[2]*0.5,bc[1]+bc[3]*0.3);for(let i=1;i<=8;i++){await T('touchMove',bc[0]+bc[2]*0.5,bc[1]+bc[3]*(0.3+i*0.04));await p.waitForTimeout(16)}await T('touchEnd');await p.waitForTimeout(300);
console.log('partes após arrasto:',await p.evaluate(()=>__dev.save.designs[__dev.save.cur].parts.map(x=>x.pid+'@'+x.x+','+x.y).join(' ')));
// voo
await p.evaluate(()=>{__dev.save.cur=0});await p.evaluate(()=>{__dev.go('missions');__dev.go('build')});await p.waitForTimeout(300);
await p.tap('[data-act=launch]');await p.waitForTimeout(600);
const thr=await p.evaluate(()=>{const r=document.querySelector('#thr').getBoundingClientRect();return [r.x,r.y,r.width,r.height]});
await T('touchStart',thr[0]+thr[2]/2,thr[1]+thr[3]*0.9);await T('touchMove',thr[0]+thr[2]/2,thr[1]+thr[3]*0.1);await T('touchEnd');await p.waitForTimeout(200);
console.log('throttle após arrastar slider:',await p.evaluate(()=>__dev.F.w.active.throttle.toFixed(2)));
await p.tap('#bstage');await p.waitForTimeout(3500);
const rb=await p.evaluate(()=>{const r=document.querySelector('[data-hold="-1"]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]});
const a0=await p.evaluate(()=>__dev.F.w.active.ang);
await T('touchStart',rb[0],rb[1]);await p.waitForTimeout(300);console.log('input.rot durante toque',await p.evaluate(()=>__dev.F.input.rot),'landed',await p.evaluate(()=>__dev.F.w.active.landed));await p.waitForTimeout(500);await T('touchEnd');await p.waitForTimeout(300);
console.log('alt',await p.evaluate(()=>(Math.hypot(__dev.F.w.active.x,__dev.F.w.active.y)-600000).toFixed(0)),'ang mudou com botão segurado:',(await p.evaluate(()=>__dev.F.w.active.ang)).toFixed(3),'vs',a0.toFixed(3));
console.log('errs',errs);await b.close();})();
