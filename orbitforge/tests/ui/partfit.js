// Arte × colisão de todas as peças (0.32.34): a arte desenhada não pode sobrar fora do contorno de colisão (Sim.partPts),
// inclusive girada (rotK 0–3) e invertida (fx/fy). Antes: esteira usava o contorno em T da perna (49% da arte fora),
// cabines de rover e cápsula modular usavam a cúpula da cápsula (~20%), aleta de grade usava a ponta da aleta (19%),
// e a inversão vertical não mexia na colisão (cone invertido com a ponta da colisão para cima).
// 0.32.35: e o contrário — colisão onde não há arte (paredes invisíveis): no máximo 25% da área do contorno fora da silhueta desenhada
// (antes: perfurador 52%, antena-espelho 58%, arpão 51%, rotor 51%, pá coletora 47%, RCS 42–50%, garra 33%…). Vigas treliçadas ficam retangulares de propósito.
// Pernas: só abrem pelo botão (0.33.9); pousada, a nave não recolhe as pernas (está apoiada nelas).
const {chromium}=require('playwright');
const URL='file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0&guide=0';
(async()=>{const b=await chromium.launch();let bad=0;const er=[];const chk=(c,m)=>{if(!c){console.log('FAIL partfit:',m);bad++}};
const p=await (await b.newContext({viewport:{width:390,height:780},isMobile:true,hasTouch:true,locale:'pt-BR'})).newPage();p.on('pageerror',e=>er.push(e.message));
await p.goto(URL);await p.waitForTimeout(300);
// 1) arte dentro do contorno, todas as peças, em pé; peças assimétricas na vertical também giradas e invertidas
const r=await p.evaluate(()=>{
 const Sim=__dev.Sim,S=24,pad=1,res=[];
 // 0.32.40: paraquedas e escudo térmico também traçados da arte (referência de física regenerada com autorização)
 const skip=new Set([]);
 const turn=new Set(['cone','nose','ogive','eng_side','eng_hawk','adapter','adp_up','grid_fin','track','pod','rover_cab','probe']);
 const meas=(def,k,fx,fy)=>{const W=k%2?def.h:def.w,H=k%2?def.w:def.h,cv=document.createElement('canvas');cv.width=(W+2*pad)*S;cv.height=(H+2*pad)*S;const c=cv.getContext('2d');
  c.setTransform(S,0,0,-S,pad*S,(H+pad)*S);OFGfx.drawPartR(c,def,k,def.type==='leg'?{fx,fy,ext:1,anch:'L'}:{fx,fy});const a=c.getImageData(0,0,cv.width,cv.height).data;
  const m=document.createElement('canvas');m.width=cv.width;m.height=cv.height;const mc=m.getContext('2d');mc.setTransform(S,0,0,-S,pad*S,(H+pad)*S);
  const pts=Sim.partPts({def,rotK:k,fx,fy,lx:W/2,ly:H/2});mc.beginPath();pts.forEach(([x,y],j)=>j?mc.lineTo(x,y):mc.moveTo(x,y));mc.closePath();mc.fillStyle='#fff';mc.fill();
  const h=mc.getImageData(0,0,m.width,m.height).data;let n=0,o=0;for(let i=3;i<a.length;i+=4)if(a[i]>40){n++;if(h[i]<128)o++}return 100*o/Math.max(1,n)};
 // colisão sem arte: área do contorno fora da silhueta preenchida (extremos esq./dir. de cada linha da arte, em pé; pernas abertas)
 const empty=def=>{const S=48,W=def.w,H=def.h,cw=(W+2*pad)*S,ch=(H+2*pad)*S,cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const c=cv.getContext('2d');c.setTransform(S,0,0,-S,pad*S,(H+pad)*S);
  OFGfx.drawPart(c,def,W,H,def.type==='leg'?{ext:1,anch:'L'}:{});if(def.id==='leg')OFGfx.drawPart(c,def,W,H,{ext:1,anch:'R'}); /* perna articulada: o lado do pé depende do lado do casco */const a=c.getImageData(0,0,cw,ch).data;const m=document.createElement('canvas');m.width=cw;m.height=ch;const mc=m.getContext('2d');mc.setTransform(S,0,0,-S,pad*S,(H+pad)*S);
  const pts=Sim.partPts({def,rotK:0,lx:W/2,ly:H/2});mc.beginPath();pts.forEach(([x,y],j)=>j?mc.lineTo(x,y):mc.moveTo(x,y));mc.closePath();mc.fillStyle='#fff';mc.fill();const h=mc.getImageData(0,0,cw,ch).data;let n=0,e=0;
  for(let y=0;y<ch;y++){let x0=-1,x1=-1;for(let x=0;x<cw;x++)if(a[(y*cw+x)*4+3]>40){if(x0<0)x0=x;x1=x}for(let x=0;x<cw;x++)if(h[(y*cw+x)*4+3]>128){n++;if(x0<0||x<x0||x>x1)e++}}return 100*e/Math.max(1,n)};
 for(const def of __dev.cfg.parts){if(skip.has(def.id))continue;const lim=5; // 0.32.36: pneus com o círculo até a ponta dos cravos (antes 13% fora); motores e sondas traçados da arte (antes 3,5%)
  const cases=turn.has(def.id)?[[0,0,0],[1,0,0],[2,0,0],[3,0,0],[0,0,1],[1,0,1],[0,1,0],[2,1,1]]:[[0,0,0]];
  for(const [k,fx,fy] of cases){const o=meas(def,k,fx,fy);if(o>lim)res.push(def.id+' giro'+k+(fx?' fx':'')+(fy?' fy':'')+': '+o.toFixed(1)+'% da arte fora da colisão')}
  if(!/^truss/.test(def.id)){const e=empty(def);if(e>(/^(ant_|plug|rail)/.test(def.id)?25:12))res.push(def.id+': '+e.toFixed(1)+'% da colisão sem arte')}}
 return res});
chk(!r.length,r.slice(0,12).join(' | ')+(r.length>12?' …(+'+(r.length-12)+')':''));
// 1a) pernas de pistão (0.33.1): lados D/E e giros 0–3 — o contorno de colisão (Sim.partPts com gx) acompanha a arte aberta (anch L/R); no máx. 6% da arte fora
const lg=await p.evaluate(()=>{const Sim=__dev.Sim,S=32,pad=3,out=[];
 for(const id of ['leg','leg_t1','leg_t2','leg_t3'])for(const k of [0,1,2,3])for(const gx of [2,-3]){const def=__dev.cfg.parts.find(d=>d.id===id),W=k%2?def.h:def.w,H=k%2?def.w:def.h,cx=gx+W/2,anch=(k===0?cx>=0:k===2?cx<0:true)?'L':'R';
  const cv=document.createElement('canvas');cv.width=(W+2*pad)*S;cv.height=(H+2*pad+3)*S;const c=cv.getContext('2d');c.setTransform(S,0,0,-S,pad*S,(H+pad+1)*S);OFGfx.drawPartR(c,def,k,{ext:1,anch});const a=c.getImageData(0,0,cv.width,cv.height).data;
  const m=document.createElement('canvas');m.width=cv.width;m.height=cv.height;const mc=m.getContext('2d');mc.setTransform(S,0,0,-S,pad*S,(H+pad+1)*S);
  const pts=Sim.partPts({def,rotK:k,gx,w:W,lx:W/2,ly:H/2});mc.beginPath();pts.forEach(([x,y],j)=>j?mc.lineTo(x,y):mc.moveTo(x,y));mc.closePath();mc.fillStyle='#fff';mc.fill();const h=mc.getImageData(0,0,m.width,m.height).data;
  let n=0,o=0;for(let i=3;i<a.length;i+=4)if(a[i]>40){n++;if(h[i]<128)o++}const pc=100*o/n;if(pc>6)out.push(id+' giro'+k+' gx'+gx+' '+anch+': '+pc.toFixed(1)+'% da arte fora da colisão')}
 return out});
chk(!lg.length,'pernas de pistão: '+lg.join(' | '));
// 1b) vigas (0.32.37): as duas pontas fechadas por placa de fixação (antes a treliça terminava aberta, sem onde aparafusar)
const tr=await p.evaluate(()=>{const S=48,bad=[];for(const def of __dev.cfg.parts){if(def.shape!=='truss')continue;const W=def.w,H=def.h,vert=H>W,cv=document.createElement('canvas');cv.width=W*S;cv.height=H*S;const c=cv.getContext('2d');c.setTransform(S,0,0,-S,0,H*S);OFGfx.drawPart(c,def,W,H,{});
 const a=c.getImageData(0,0,cv.width,cv.height).data,cov=k=>{let n=0,m=0;const len=vert?cv.width:cv.height;for(let j=0;j<len;j++){const x=vert?j:k,y=vert?k:j;m++;if(a[(y*cv.width+x)*4+3]>200)n++}return n/m};
 const e0=vert?3:3,e1=(vert?cv.height:cv.width)-4;for(const k of [e0,e1]){const f=cov(k);if(f<0.85)bad.push(def.id+' ponta '+(k===e0?'A':'B')+' '+Math.round(f*100)+'% fechada')}}return bad});
chk(!tr.length,'vigas com ponta aberta: '+tr.join(' | '));
// 2) junções (carenagem/arrasto) seguem a inversão: ogiva invertida embaixo do tanque é larga em cima
const j=await p.evaluate(()=>{const js=__dev.Sim.joints(__dev.Sim.instParts(__dev.Sim.makeWorld(__dev.cfg),{name:'j',parts:[{pid:'tank_s',x:-1,y:2,stage:99},{pid:'cone',x:-1,y:0,stage:99,fy:1}]}));return js.map(q=>+q.wB.toFixed(2))});
chk(j.length===1&&j[0]>1.9,'cone invertido sob o tanque deveria fazer junção larga (~2 m), deu '+JSON.stringify(j));
// 3) pernas (0.33.9): só abrem pelo botão. Na plataforma começam recolhidas; o botão abre (no chão a nave sobe sobre elas); pousada, não recolhem
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.guide=99;s.designs=[{name:'L',parts:[{pid:'pod',x:-1,y:4,stage:99},{pid:'tank_s',x:-1,y:2,stage:99},{pid:'leg_t1',x:-2,y:0,stage:99},{pid:'leg_t1',x:1,y:0,stage:99}]}];s.cur=0;__dev.go('flight')});
await p.waitForTimeout(700);
const l0=await p.evaluate(()=>{const v=__dev.F.w.active;return{landed:v.landed,want:!!v.legsWant,lx:v.parts.filter(q=>q.def.tele).map(q=>q._lx)}});
chk(l0.landed&&!l0.want&&l0.lx.every(x=>x===0),'na plataforma as pernas deveriam começar recolhidas: '+JSON.stringify(l0));
const btn=await p.$('[data-act=a_legs]');chk(!!btn,'botão de pernas sumiu');
if(btn){await btn.click();await p.waitForTimeout(1300);
 const l1=await p.evaluate(()=>{const v=__dev.F.w.active;return{want:v.legsWant,landed:v.landed,dead:v.dead,lx:v.parts.filter(q=>q.def.tele).map(q=>q._lx)}});
 chk(l1.want===true&&l1.landed&&!l1.dead&&l1.lx.every(x=>x===1),'o botão deveria abrir as pernas no chão: '+JSON.stringify(l1));
 await (await p.$('[data-act=a_legs]')).click();await p.waitForTimeout(400);
 const l2=await p.evaluate(()=>{const v=__dev.F.w.active;return{want:v.legsWant,lx:v.parts.filter(q=>q.def.tele).map(q=>q._lx),toast:(document.querySelector('.toast')||{}).textContent||document.body.innerText.match(/decole para recolher/)?.[0]||''}});
 chk(l2.want===true&&l2.lx.every(x=>x===1),'pousada, o botão recolheu as pernas: '+JSON.stringify(l2));
 chk(/decole/.test(l2.toast),'faltou o aviso de por que não recolhe: '+JSON.stringify(l2.toast))}
chk(!er.length,'erros: '+er.join(' | '));
console.log(bad?'FAIL partfit ('+bad+')':'PASS partfit: arte dentro da colisão em todas as peças (girada e invertida), junções seguem a inversão, pernas só pelo botão e não recolhem pousada');
await b.close();process.exit(bad?1:0)})();
