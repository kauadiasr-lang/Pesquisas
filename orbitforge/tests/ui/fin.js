// Aletas (0.32.40): aleta enflechada com a raiz no casco. O lado vem da posição (anch, como as pernas): à direita do eixo a raiz
// fica à esquerda da peça e vice-versa; uma inversão antiga (fx) salva em projetos não vira a aleta de novo.
// Antes: "ponta de lápis" simétrica, sem lado e sem fixação. A aleta de grade segue com a inversão manual (contorno de colisão assimétrico).
const {chromium}=require('playwright');
const URL='file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0&guide=0';
(async()=>{const b=await chromium.launch();let bad=0;const er=[];const chk=(c,m)=>{if(!c){console.log('FAIL fin:',m);bad++}};
const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();p.on('pageerror',e=>er.push(e.message));
await p.goto(URL);await p.waitForTimeout(300);
const r=await p.evaluate(()=>{const S=48,out={};for(const id of ['fin']){const def=__dev.cfg.parts.find(q=>q.id===id),W=def.w,H=def.h;
 const img=o=>{const cv=document.createElement('canvas');cv.width=W*S;cv.height=H*S;const c=cv.getContext('2d');c.setTransform(S,0,0,-S,0,H*S);OFGfx.drawPart(c,def,W,H,o);return c.getImageData(0,0,cv.width,cv.height).data};
 // opacidade da faixa de cima (10% da altura) em cada metade: a raiz (lado do casco) é mais cheia que a ponta
 const half=(a,right)=>{let n=0,m=0;for(let y=Math.round(H*S*0.04);y<H*S*0.14;y++)for(let x=right?W*S/2:0;x<(right?W*S:W*S/2);x++){m++;if(a[(y*W*S+x)*4+3]>40)n++}return n/m};
 const L=img({anch:'L'}),R=img({anch:'R'}),RF=img({anch:'R',fx:1});let same=true;for(let i=3;i<R.length;i+=4)if(Math.abs(R[i]-RF[i])>8){same=false;break}
 out[id]={Ll:half(L,false),Lr:half(L,true),Rl:half(R,false),Rr:half(R,true),same}}
 // no construtor e no voo o lado sai da posição
 const ui=__dev.ui;return out});
for(const id of ['fin']){const q=r[id];
 chk(q.Ll>q.Lr+0.15,id+' à direita do foguete: raiz (esquerda) mais cheia que a ponta: '+JSON.stringify(q));
 chk(q.Rr>q.Rl+0.15,id+' à esquerda do foguete: raiz (direita) mais cheia que a ponta: '+JSON.stringify(q));
 chk(q.same,id+': inversão antiga (fx) não pode virar a aleta de novo')}
// a nave em voo passa o lado certo para as aletas
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.guide=99;s.hints={};s.designs=[{name:'F',parts:[{pid:'pod',x:-1,y:5},{pid:'tank_l',x:-1,y:1},{pid:'eng_hawk',x:-1,y:0,stage:1},{pid:'fin',x:-2,y:0},{pid:'fin',x:1,y:0}]}];s.cur=0;
 const o=OFGfx.drawPartR;window.__fa=[];OFGfx.drawPartR=function(c,d,k,op){if(d.type==='fin')window.__fa.push(op&&op.anch);return o.apply(this,arguments)};__dev.go('build')});
await p.waitForTimeout(500);const ba=await p.evaluate(()=>[...new Set(window.__fa)].sort().join(','));chk(ba==='L,R','construtor: aletas dos dois lados com anch L e R: '+ba);
chk(!er.length,'erros: '+er.join(' | '));
await b.close();console.log(bad?'fin: '+bad+' falha(s)':'fin: OK');process.exit(bad?1:0)})();
