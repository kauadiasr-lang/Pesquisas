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
// rover na eclusa: a colônia abre sozinha e aparece o botão Entrar na colônia; foguete ao lado da cúpula não abre
const q=await p.evaluate(async()=>{const F=__dev.F,w=F.w,S=__dev.Sim,L=w.bodies.luna,Dm=S.domeOf(L);document.querySelectorAll('.overlay').forEach(m=>m.remove());__dev.ui.modal=null;F.paused=false;
 const v=w.active;v.surf=L.colony.surf+(Dm.w+8)/L.radius;F.colSeen=false;await new Promise(r=>setTimeout(r,700));const rocket=!!document.querySelector('.overlay .box');
 const rv=S.launch(w,{name:'rv',parts:[{pid:'rover_cab',x:-1,y:1,stage:99},{pid:'wheel_s',x:-1,y:0,stage:99},{pid:'wheel_s',x:0,y:0,stage:99}]});rv.body='luna';rv.landed=true;rv.tilt=0;rv.surf=L.colony.surf-(Dm.w+2.5)/L.radius;w.active=rv;F.colSeen=false;F.colDoorSeen=false;
 await new Promise(r=>setTimeout(r,900));const box=document.querySelector('.overlay .box');const auto=!!box&&/Joaquim/.test(box.innerText)&&/rover/.test(box.innerText);
 document.querySelectorAll('.overlay').forEach(m=>m.remove());__dev.ui.modal=null;F.paused=false;await new Promise(r=>setTimeout(r,500));
 return {rocket,auto,btn:!!document.querySelector('[data-act=colshop]'),u:S.domeLocal(w,L,rv.x,rv.y)[0]}});
check(!q.rocket,'foguete pousado ao lado da cúpula não abre a loja');
check(q.auto,'rover na eclusa abre a colônia sozinho');
check(q.btn,'botão Entrar na colônia aparece com o rover na eclusa (u = '+q.u.toFixed(1)+' m)');
check(!errs.length,'sem erros '+errs.join('|'));await b.close();process.exit(ok?0:1)})();
