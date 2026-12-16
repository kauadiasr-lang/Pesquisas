// Tanques e vigas alinhados viram um desenho só (0.32.38): a arte estica no comprimento da fileira em vez de repetir cada peça.
// Regras: mesma família (tanque comum/espuma/aço/mono; vigas), mesma largura, encostadas no eixo do comprimento, mesmo giro/inversão (tanques) e mesma pintura.
// Só o desenho muda: física, colisão, seleção e etiquetas continuam por peça. Treliça não leva carenagem de transição de largura.
const {chromium}=require('playwright');
const URL='file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0&guide=0';
(async()=>{const b=await chromium.launch();let bad=0;const er=[];const chk=(c,m)=>{if(!c){console.log('FAIL merge:',m);bad++}};
const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'pt-BR'})).newPage();p.on('pageerror',e=>er.push(e.message));
await p.goto(URL);await p.waitForTimeout(300);
// 1) regras
const u=await p.evaluate(()=>{const P=id=>__dev.cfg.parts.find(q=>q.id===id),it=(id,x,y,o)=>{const d=P(id),r=(o&&o.rotK)||0;return Object.assign({x,y,w:r%2?d.h:d.w,h:r%2?d.w:d.h,rotK:r,def:d,pk:'a'},o||{})};
 if(!OFGfx.mergeRuns)return{err:'sem mergeRuns'};const M=L=>{const r=OFGfx.mergeRuns(L);return{lead:[...r.lead].map(([i,m])=>[i,m.w,m.h,m.def.w,m.def.h]),hide:[...r.hide].sort()}};
 return{
  pilha:M([it('tank_m',0,0),it('tank_l',0,3),it('tank_s',0,7)]),
  espuma:M([it('tank_l',0,0),it('tank_foam',0,4)]),
  largura:M([it('tank_s',0,0),it('tank_w',0,2)]),
  desalinhado:M([it('tank_s',0,0),it('tank_s',1,2)]),
  pintura:M([it('tank_s',0,0),it('tank_s',0,2,{pk:'b'})]),
  inv:M([it('tank_s',0,0),it('tank_s',0,2,{fy:1})]),
  deitado:M([it('tank_l',0,0,{rotK:1}),it('tank_l',4,0,{rotK:1})]),
  deitadoEmPe:M([it('tank_l',0,0,{rotK:1}),it('tank_l',0,2,{rotK:1})]),
  viga:M([it('truss_h2',0,0),it('truss_h3',2,0),it('truss_n',5,0)]),
  coluna:M([it('truss_v3',0,0),it('truss_h3',0,3,{rotK:1})]),
  lado:M([it('tank_s',0,0),it('tank_s',2,0)]),
  sprite:M([it('tank_s',0,0),it('tank_s',0,2,{no:true})])}});
chk(!u.err,u.err);
if(!u.err){
 chk(u.pilha.lead.length===1&&u.pilha.lead[0][2]===9&&u.pilha.lead[0][4]===9&&u.pilha.hide.length===2,'pilha de 3 tanques deveria virar 1 de 9 m: '+JSON.stringify(u.pilha));
 for(const k of ['espuma','largura','desalinhado','pintura','inv','deitadoEmPe','lado','sprite'])chk(!u[k].lead.length,'não deveria juntar ('+k+'): '+JSON.stringify(u[k]));
 chk(u.deitado.lead.length===1&&u.deitado.lead[0][1]===8&&u.deitado.lead[0][4]===8,'tanques deitados lado a lado: comprimento local 8 m: '+JSON.stringify(u.deitado));
 chk(u.viga.lead.length===1&&u.viga.lead[0][1]===6&&u.viga.hide.length===2,'vigas 2+3+nó em linha = 6 m: '+JSON.stringify(u.viga));
 chk(u.coluna.lead.length===1&&u.coluna.lead[0][2]===6,'coluna + viga girada em pé = 6 m: '+JSON.stringify(u.coluna))}
// 2) montagem: uma chamada de desenho para a pilha, etiquetas de estágio mantidas
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.guide=99;s.hints={};s.designs=[{name:'M',parts:[{pid:'pod',x:-1,y:10,stage:99},{pid:'tank_s',x:-1,y:8,stage:99},{pid:'tank_l',x:-1,y:4,stage:99},{pid:'tank_m',x:-1,y:1,stage:99},{pid:'eng_hawk',x:-1,y:0,stage:1},{pid:'truss_h2',x:-5,y:5,stage:99},{pid:'truss_h2',x:-3,y:5,stage:99},{pid:'truss_h2',x:1,y:5,stage:99},{pid:'truss_h2',x:3,y:5,stage:99}]}];s.cur=0;
 const o=OFGfx.drawPartR;window.__calls=[];OFGfx.drawPartR=function(c,d,k,op){window.__calls.push([d.id,d.w,d.h]);return o.apply(this,arguments)};__dev.go('build')});
await p.waitForTimeout(500);
const bc=await p.evaluate(()=>{const C=window.__calls,n=C.length;return{tanks:C.filter(c=>/^tank/.test(c[0])).slice(-6),truss:C.filter(c=>/^truss/.test(c[0])).slice(-6)}});
chk(bc.tanks.length&&bc.tanks.every(c=>c[2]===9),'montagem: pilha de tanques deveria ser um desenho de 9 m: '+JSON.stringify(bc.tanks));
chk(bc.truss.length&&bc.truss.every(c=>c[1]===4),'montagem: vigas 2+2 deveriam ser desenhos de 4 m: '+JSON.stringify(bc.truss));
// 3) voo: mesma junção, e a carenagem de transição não aparece entre viga e tanque
await p.evaluate(()=>{OFGfx.drawPartR=OFGfx.drawPartR;__dev.go('flight')});await p.waitForTimeout(900);
const fl=await p.evaluate(()=>{const v=__dev.F.w.active,r=v._mr&&v._mr.r;return r?{lead:[...r.lead.values()].map(m=>[m.def.id,m.w,m.h]),hide:r.hide.size}:null});
chk(fl&&fl.lead.some(m=>/^tank/.test(m[0])&&Math.abs(m[2]-9)<1e-6)&&fl.lead.filter(m=>/^truss/.test(m[0])).length===2&&fl.hide===4,'voo: fileiras de tanque (9 m) e duas vigas de 4 m: '+JSON.stringify(fl));
chk(!er.length,'erros: '+er.join(' | '));
console.log(bad?'FAIL merge ('+bad+')':'PASS merge: tanques e vigas alinhados viram um desenho contínuo na montagem e no voo, com as regras de família, largura, giro e pintura');
await b.close();process.exit(bad?1:0)})();
