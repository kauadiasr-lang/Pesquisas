// Ferramentas de construção (0.32.34): duplicar grupo, estágio em vários, e invariantes depois de uma sequência aleatória
// de ferramentas (girar, mover, duplicar, inverter, girar grupo, centralizar, apagar, desfazer/refazer): nenhuma peça sobreposta, nenhuma abaixo do chão.
// Antes: duplicar um grupo cujas peças não encostavam todas no original dava "Sem espaço para duplicar" com espaço livre;
// mudar o estágio com Vários selecionados dizia "Selecione uma peça".
const {chromium}=require('playwright');
const URL='file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0&guide=0';
(async()=>{const b=await chromium.launch();let bad=0;const er=[];const chk=(c,m)=>{if(!c){console.log('FAIL buildtools:',m);bad++}};
const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'pt-BR'})).newPage();p.on('pageerror',e=>er.push(e.message));
await p.addInitScript(()=>{let s=7;Math.random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}});
await p.goto(URL);await p.waitForTimeout(300);
const setD=parts=>p.evaluate(ps=>{const s=__dev.save;s.mode='free';s.tour=99;s.guide=99;s.hints={};s.designs=[{name:'T',parts:ps}];s.cur=0;__dev.go('build');__dev.ui.multi=false;__dev.ui.ms=[];__dev.ui.sel=-1},parts);
const toast=()=>p.evaluate(()=>{const t=[...document.querySelectorAll('.toast')].map(e=>e.textContent).join('|');return t});
// 1) duplicar grupo: cápsula 2 m sobre adaptador 4 m (a cópia da cápsula não encosta em nenhuma peça original)
await setD([{pid:'adapter',x:-2,y:0,stage:99},{pid:'pod',x:-1,y:2,stage:99}]);await p.waitForTimeout(200);
await p.evaluate(()=>{const u=__dev.ui;u.multi=true;u.ms=[0,1];__dev.act('dup')});await p.waitForTimeout(150);
const d1=await p.evaluate(()=>__dev.save.designs[0].parts.length);chk(d1===4,'duplicar grupo cápsula+adaptador: esperava 4 peças, ficou '+d1+' ('+await toast()+')');
// 2) estágio com Vários: dois boosters vão juntos para o mesmo estágio
await setD([{pid:'tank_l',x:-1,y:0,stage:99},{pid:'srb',x:-2,y:0,stage:1},{pid:'srb',x:1,y:0,stage:1}]);await p.waitForTimeout(200);
await p.evaluate(()=>{const u=__dev.ui;u.multi=true;u.ms=[1,2];__dev.act('sinc')});await p.waitForTimeout(100);
const st=await p.evaluate(()=>__dev.save.designs[0].parts.map(q=>q.stage));chk(st[1]===2&&st[2]===2&&st[0]===99,'estágio + com Vários: esperava [99,2,2], deu '+JSON.stringify(st));
await p.evaluate(()=>__dev.act('undo'));const su=await p.evaluate(()=>__dev.save.designs[0].parts.map(q=>q.stage));chk(su[1]===1&&su[2]===1,'desfazer estágio em grupo: '+JSON.stringify(su));
// 3) sequência aleatória de ferramentas: invariantes
await setD([{pid:'eng_hawk',x:-1,y:0,stage:1},{pid:'tank_l',x:-1,y:1,stage:99},{pid:'dec',x:-1,y:5,stage:2},{pid:'tank_s',x:-1,y:6,stage:99},{pid:'pod',x:-1,y:8,stage:99},{pid:'fin',x:-2,y:0,stage:99},{pid:'fin',x:1,y:0,stage:99},{pid:'solar',x:1,y:6,stage:99}]);await p.waitForTimeout(200);
const fz=await p.evaluate(()=>{const ops=['rot','nu','nd','nl','nr','dup','flipx','flipy','ncen','pdel','undo','redo','sinc','sdec','nfine'],log=[],U=__dev.ui;let seed=3;const rnd=n=>{seed=(Math.imul(seed,1103515245)+12345)>>>0;return (seed>>>8)%n};
 const box=q=>{const def=__dev.cfg.parts.find(x=>x.id===q.pid),r=(q.rot||0)&1;return{x:q.x,y:q.y,w:r?def.h:def.w,h:r?def.w:def.h}};
 for(let k=0;k<400;k++){const P=__dev.save.designs[0].parts;
  if(rnd(4)===0){U.multi=true;U.ms=[...new Set(Array.from({length:1+rnd(3)},()=>rnd(Math.max(1,P.length))))].filter(i=>i<P.length);U.sel=-1}else{U.multi=false;U.ms=[];U.sel=P.length?rnd(P.length):-1}
  const a=ops[rnd(ops.length)];try{a==='rot'&&U.multi?__dev.act('rot'):__dev.act(a)}catch(e){return{err:a+': '+e.message,k}}
  const Q=__dev.save.designs[0].parts.map(box);
  for(let i=0;i<Q.length;i++){if(Q[i].y<-1e-6)return{err:'peça abaixo do chão após '+a,k};for(let j=i+1;j<Q.length;j++){const A=Q[i],B=Q[j];if(Math.min(A.x+A.w,B.x+B.w)-Math.max(A.x,B.x)>1e-6&&Math.min(A.y+A.h,B.y+B.h)-Math.max(A.y,B.y)>1e-6)return{err:'peças sobrepostas após '+a+' ('+i+','+j+')',k}}}
  if(!Q.length){__dev.act('undo')}}
 return{n:__dev.save.designs[0].parts.length}});
chk(!fz.err,'sequência de ferramentas: '+JSON.stringify(fz));
chk(!er.length,'erros: '+er.join(' | '));
console.log(bad?'FAIL buildtools ('+bad+')':'PASS buildtools: duplicar grupo, estágio em vários e 400 ações aleatórias sem sobreposição');
await b.close();process.exit(bad?1:0)})();
