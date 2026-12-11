const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({locale:'en-US',viewport:{width:900,height:420}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html')+'');await p.waitForTimeout(400);
const pt=/[ãõçáéíóúâêô]|\b(de|do|da|para|com|não|você|nave|peça|peças|estágio|missão|ajuda|voo)\b/i;
const seen=new Set();
const scan=async(tag)=>{const t=await p.evaluate(()=>{const o=[];document.querySelectorAll('body *').forEach(e=>{if(e.children.length===0&&e.textContent.trim())o.push(e.textContent.trim());});document.querySelectorAll('[title],[placeholder]').forEach(e=>{o.push(e.title||e.placeholder)});return o});for(const s of t)if(pt.test(s)&&!seen.has(s)){seen.add(s);console.log(tag,'|',s.slice(0,100))}};
await p.evaluate(()=>{__dev.save.mode='free';__dev.save.designs.push({name:'Duo',parts:[{pid:'pod',x:0,y:0,stage:99},{pid:'tank_l',x:0,y:2,stage:99},{pid:'port',x:0,y:6,stage:99},{pid:'port',x:0,y:7,stage:99},{pid:'tank_l',x:0,y:8,stage:99},{pid:'probe',x:0.5,y:12,stage:99},{pid:'rcs',x:2,y:0,stage:99}]});});
for(const s of ['build','missions','shop','help']){await p.evaluate(s=>__dev.go(s),s);await p.waitForTimeout(200);await scan(s)}
await p.evaluate(()=>{__dev.save.cur=__dev.save.designs.length-1;__dev.go('build')});await p.click('[data-act=launch]');await p.waitForTimeout(800);await scan('flight');
await p.evaluate(()=>{const d=__dev;d.Sim.undock(d.F.w,d.F.w.active)});await p.waitForTimeout(500);await scan('flight2');
console.log('errs',errs);await b.close();})();
