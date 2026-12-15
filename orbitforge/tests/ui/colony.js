// distância da colônia (HUD) não muda sozinha com a nave pousada: a colônia gira junto com a Luna
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let ok=true;const check=(c,m)=>{if(!c)ok=false;console.log((c?'PASS ':'FAIL ')+m)};
const p=await (await b.newContext({viewport:{width:900,height:420}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.click('[data-act=launch]');await p.waitForTimeout(600);
const r=await p.evaluate(async()=>{const F=__dev.F,w=F.w,v=w.active,L=w.bodies.luna;v.body='luna';v.landed=true;v.flew=true;v.age=60;v.tilt=0;v.surf=L.colony.surf+0.02;w.t+=1;F.warpI=0;
 const out=[];for(let i=0;i<4;i++){await new Promise(r=>setTimeout(r,500));out.push(F.colD);w.t+=20000;}return out;});
console.log(r.map(x=>Math.round(x)).join(' '));
check(r.every(x=>x!=null)&&Math.max(...r)-Math.min(...r)<30,'distância fixa ao longo de 60 000 s simulados ('+r.map(x=>Math.round(x)).join(', ')+' m)');
check(!errs.length,'sem erros '+errs.join('|'));await b.close();process.exit(ok?0:1)})();
