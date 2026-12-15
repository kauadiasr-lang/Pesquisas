// Arte × colisão de todas as peças (0.32.34): a arte desenhada não pode sobrar fora do contorno de colisão (Sim.partPts),
// inclusive girada (rotK 0–3) e invertida (fx/fy). Antes: esteira usava o contorno em T da perna (49% da arte fora),
// cabines de rover e cápsula modular usavam a cúpula da cápsula (~20%), aleta de grade usava a ponta da aleta (19%),
// e a inversão vertical não mexia na colisão (cone invertido com a ponta da colisão para cima).
// Pernas: pousada, a nave não recolhe as pernas (a colisão conta a perna inteira; recolhida a nave parecia flutuar).
const {chromium}=require('playwright');
const URL='file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0&guide=0';
(async()=>{const b=await chromium.launch();let bad=0;const er=[];const chk=(c,m)=>{if(!c){console.log('FAIL partfit:',m);bad++}};
const p=await (await b.newContext({viewport:{width:390,height:780},isMobile:true,hasTouch:true,locale:'pt-BR'})).newPage();p.on('pageerror',e=>er.push(e.message));
await p.goto(URL);await p.waitForTimeout(300);
// 1) arte dentro do contorno, todas as peças, em pé; peças assimétricas na vertical também giradas e invertidas
const r=await p.evaluate(()=>{
 const Sim=__dev.Sim,S=24,pad=1,res=[];
 // ficam fora: pernas (arte articulada que muda com a abertura), paraquedas e escudos (contorno entra na referência de física: pendente)
 const skip=new Set(['leg','leg_t1','leg_t2','leg_t3','leg_anchor','chute','chute_s','chute_l','shield','shield_rock']);
 const turn=new Set(['cone','nose','ogive','eng_side','eng_hawk','adapter','adp_up','grid_fin','track','pod','rover_cab','probe']);
 const meas=(def,k,fx,fy)=>{const W=k%2?def.h:def.w,H=k%2?def.w:def.h,cv=document.createElement('canvas');cv.width=(W+2*pad)*S;cv.height=(H+2*pad)*S;const c=cv.getContext('2d');
  c.setTransform(S,0,0,-S,pad*S,(H+pad)*S);OFGfx.drawPartR(c,def,k,{fx,fy});const a=c.getImageData(0,0,cv.width,cv.height).data;
  const m=document.createElement('canvas');m.width=cv.width;m.height=cv.height;const mc=m.getContext('2d');mc.setTransform(S,0,0,-S,pad*S,(H+pad)*S);
  const pts=Sim.partPts({def,rotK:k,fx,fy,lx:W/2,ly:H/2});mc.beginPath();pts.forEach(([x,y],j)=>j?mc.lineTo(x,y):mc.moveTo(x,y));mc.closePath();mc.fillStyle='#fff';mc.fill();
  const h=mc.getImageData(0,0,m.width,m.height).data;let n=0,o=0;for(let i=3;i<a.length;i+=4)if(a[i]>40){n++;if(h[i]<128)o++}return 100*o/Math.max(1,n)};
 for(const def of __dev.cfg.parts){if(skip.has(def.id))continue;const lim=def.wheel&&def.look!=='track'?15:8; // pneus: cravos da banda ficam fora do círculo de contato
  const cases=turn.has(def.id)?[[0,0,0],[1,0,0],[2,0,0],[3,0,0],[0,0,1],[1,0,1],[0,1,0],[2,1,1]]:[[0,0,0]];
  for(const [k,fx,fy] of cases){const o=meas(def,k,fx,fy);if(o>lim)res.push(def.id+' giro'+k+(fx?' fx':'')+(fy?' fy':'')+': '+o.toFixed(1)+'% da arte fora da colisão')}}
 return res});
chk(!r.length,r.slice(0,12).join(' | ')+(r.length>12?' …(+'+(r.length-12)+')':''));
// 2) junções (carenagem/arrasto) seguem a inversão: ogiva invertida embaixo do tanque é larga em cima
const j=await p.evaluate(()=>{const js=__dev.Sim.joints(__dev.Sim.instParts(__dev.Sim.makeWorld(__dev.cfg),{name:'j',parts:[{pid:'tank_s',x:-1,y:2,stage:99},{pid:'cone',x:-1,y:0,stage:99,fy:1}]}));return js.map(q=>+q.wB.toFixed(2))});
chk(j.length===1&&j[0]>1.9,'cone invertido sob o tanque deveria fazer junção larga (~2 m), deu '+JSON.stringify(j));
// 3) pernas não recolhem com a nave pousada
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.guide=99;s.designs=[{name:'L',parts:[{pid:'pod',x:-1,y:4,stage:99},{pid:'tank_s',x:-1,y:2,stage:99},{pid:'leg_t1',x:-2,y:0,stage:99},{pid:'leg_t1',x:1,y:0,stage:99}]}];s.cur=0;__dev.go('flight')});
await p.waitForTimeout(700);
const l0=await p.evaluate(()=>{const v=__dev.F.w.active;return{landed:v.landed,lx:v.parts.filter(q=>q.def.tele).map(q=>q._lx)}});
chk(l0.landed&&l0.lx.every(x=>x===1),'pousada na plataforma, pernas deveriam estar abertas: '+JSON.stringify(l0));
const btn=await p.$('[data-act=a_legs]');chk(!!btn,'botão de pernas sumiu');
if(btn){await btn.click();await p.waitForTimeout(1300);
 const l1=await p.evaluate(()=>{const v=__dev.F.w.active;return{want:v.legsWant,lx:v.parts.filter(q=>q.def.tele).map(q=>q._lx),toast:(document.querySelector('.toast')||{}).textContent||document.body.innerText.match(/decole para recolher/)?.[0]||''}});
 chk(l1.want!==false,'pousada, o botão recolheu as pernas (legsWant=false)');chk(l1.lx.every(x=>x===1),'pousada, a arte recolheu as pernas: '+JSON.stringify(l1.lx));
 chk(/decole/.test(l1.toast),'faltou o aviso de por que não recolhe: '+JSON.stringify(l1.toast))}
// mesmo forçando legsWant=false, pousada a arte fica aberta
await p.evaluate(()=>{__dev.F.w.active.legsWant=false});await p.waitForTimeout(1300);
const l2=await p.evaluate(()=>__dev.F.w.active.parts.filter(q=>q.def.tele).map(q=>q._lx));chk(l2.every(x=>x===1),'legsWant=false pousada recolheu a arte: '+JSON.stringify(l2));
chk(!er.length,'erros: '+er.join(' | '));
console.log(bad?'FAIL partfit ('+bad+')':'PASS partfit: arte dentro da colisão em todas as peças (girada e invertida), junções seguem a inversão, pernas não recolhem pousada');
await b.close();process.exit(bad?1:0)})();
