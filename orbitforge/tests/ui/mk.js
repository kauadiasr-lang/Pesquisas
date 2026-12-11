// Monkey test: toques aleatórios em botões/telas em vários estados; falha se houver pageerror ou travamento.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.dismiss());
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={};});
let seed=+process.env.SEED||12345;const rnd=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff;
let reloads=0;const N=+process.env.N||600;
for(let i=0;i<N;i++){
  let vis=[];try{const hs=await p.$$('button:not([disabled]), [data-act], #nav button, canvas');for(const h of hs){if(await h.isVisible())vis.push(h)}}catch(e){await p.waitForTimeout(500);reloads++;await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99}).catch(()=>{});continue}
  if(!vis.length)continue;
  const h=vis[Math.floor(rnd()*vis.length)];
  try{const bb=await h.boundingBox();if(!bb)continue;
    const x=bb.x+rnd()*bb.width,y=bb.y+rnd()*bb.height;
    if(rnd()<0.15){await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+(rnd()-0.5)*120,y+(rnd()-0.5)*120,{steps:3});await p.mouse.up()}
    else await p.touchscreen.tap(Math.min(411,Math.max(1,x)),Math.min(914,Math.max(1,y)));
  }catch(e){}
  if(rnd()<0.05)await p.waitForTimeout(150);
  if(errs.length)break;
}
const alive=await p.evaluate(()=>!!window.__dev);
console.log(errs.slice(0,3),'alive',alive,'reloads',reloads);const ok=!errs.length&&alive;console.log(ok?'OK   mk':'FAIL mk');await b.close();process.exit(ok?0:1)})();
