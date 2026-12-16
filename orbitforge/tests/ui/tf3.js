// Botões de giro por toque em retrato: ↺ e ↻ aplicam velocidade angular em sentidos opostos e o comando zera ao soltar.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;__dev.go('build')});await p.tap('[data-act=launch]');await p.waitForTimeout(700);
await p.tap('#bstage');await p.waitForTimeout(2500);
await p.evaluate(()=>{const V=__dev.F.w.active;V.sas='off';V.landed=false});
const btns=await p.$$('[data-hold]');const info=[];for(const bt of btns){const bb=await bt.boundingBox();if(bb)info.push([+await bt.getAttribute('data-hold'),bb]);} // só os botões visíveis (o painel RCS escondido também tem data-hold)
const ang=()=>p.evaluate(()=>__dev.F.w.active.angVel);
const res={};
for(const [dir,bb] of info){const a0=await ang();await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);await p.mouse.down();await p.waitForTimeout(700);await p.mouse.up();await p.waitForTimeout(100);const a1=await ang();res[dir]=a1-a0;
 const iv=await p.evaluate(()=>__dev.F.input.rot);res['up'+dir]=iv;}
console.log(JSON.stringify(res),errs);
const keys=Object.keys(res).filter(k=>!k.startsWith('up'));
const ok=keys.length===2&&res[keys[0]]*res[keys[1]]<0&&Math.abs(res[keys[0]])>0.005&&Math.abs(res[keys[1]])>0.005&&res['up'+keys[0]]===0&&res['up'+keys[1]]===0&&!errs.length;
console.log(ok?'OK   tf3':'FAIL tf3');await b.close();process.exit(ok?0:1)})();
