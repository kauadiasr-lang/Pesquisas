// Paraquedas de 1 célula sobre cápsula de 2 células encaixa centralizado (meia célula), sem erro de JS.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:900,height:600}})).newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await p.goto('file://'+__dirname+'/../../app/src/main/assets/www/index.html?warn=0');await p.waitForTimeout(500);
await p.evaluate(()=>{const s=__dev.save;s.funds=1e9;s.designs.push({name:'C',parts:[{pid:'pod',x:0,y:0,stage:99}]});s.cur=s.designs.length-1;__dev.go('build')});await p.waitForTimeout(800);
await p.click('.pitem[data-part=chute_s]');
const r=await p.evaluate(()=>{const B=__dev.B,cv=document.getElementById('bc'),q=cv.getBoundingClientRect(),dp=cv.width/q.width;return{x:q.left+B.ox/dp+B.cell,y:q.top+B.oy/dp-2.4*B.cell}});
await p.mouse.move(r.x,r.y);await p.mouse.down();await p.mouse.up();await p.waitForTimeout(300);
const ps=await p.evaluate(()=>__dev.save.designs[__dev.save.cur].parts);const c=ps.find(x=>x.pid==='chute_s');
const ok=c&&c.x===0.5&&!e.length;console.log(ok?'OK cc':'FAIL cc '+JSON.stringify(ps)+e);await b.close();process.exit(ok?0:1)})()
