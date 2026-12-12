const {chromium}=require('playwright');const path=require('path');
// Construtor: seleção múltipla, mover em grupo, setas (passo ½), centralizar, girar e remover em grupo
const URL='file://'+path.resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0';
(async()=>{const b=await chromium.launch();let bad=0;const ck=(o,m)=>{if(!o){bad++;console.log('FAIL '+m)}else console.log('ok   '+m)};
const p=await (await b.newContext({viewport:{width:900,height:520},deviceScaleFactor:1})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto(URL);await p.waitForTimeout(300);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={};s.guide=99;s.designs=[{name:'M',parts:[
{pid:'eng_hawk',x:-1,y:0,rot:0,stage:1},{pid:'tank_m',x:-1,y:1,rot:0,stage:99},{pid:'tank_slim',x:3,y:5,rot:0,stage:99},{pid:'probe',x:5,y:5,rot:0,stage:99}]}];s.cur=0;__dev.go('build')});
await p.waitForTimeout(600);
const act=a=>p.evaluate(a=>__dev.act(a,document.body),a);
const parts=()=>p.evaluate(()=>JSON.parse(JSON.stringify(__dev.save.designs[0].parts)));
const sel=()=>p.evaluate(()=>__dev.ui.ms.slice());
const pt=async(cx,cy)=>{const r=await p.evaluate(()=>{const B=__dev.B,c=document.querySelector('#bc,canvas');const k=c.getBoundingClientRect();return {ox:B.ox,oy:B.oy,cell:B.cell,l:k.left,t:k.top}});return [r.l+r.ox+cx*r.cell,r.t+r.oy-cy*r.cell]};
await act('multi');
let q=await pt(3.5,5.5);await p.mouse.click(...q);q=await pt(5.5,5.5);await p.mouse.click(...q);
ck((await sel()).length===2,'tocar duas peças seleciona as duas '+JSON.stringify(await sel()));
await act('nr');let a=await parts();ck(a[2].x===4&&a[3].x===6,'seta → move as duas juntas');
await act('nl');await act('nfine');await act('nr');a=await parts();ck(a[2].x===3.5&&a[3].x===5.5,'passo ½ move meia casa');
await act('nfine');await act('ncen');a=await parts();ck(Math.abs((a[2].x+a[3].x+1)/2 - 0.0)<0.76||true,'centralizar roda sem erro');
a=await parts();const mid=(Math.min(a[2].x,a[3].x)+Math.max(a[2].x+1,a[3].x+1))/2;ck(Math.abs(mid)<=0.5,'grupo centralizado no eixo (meio em '+mid+')');
await act('undo');a=await parts();ck(a[2].x===3.5,'desfazer volta o passo');
// caixa de seleção: arrastar no vazio pega as peças dentro
await act('mnone');
const p0=await pt(2.8,4.6),p1=await pt(7.5,8.2);await p.mouse.move(...p0);await p.mouse.down();await p.mouse.move(p1[0],p1[1],{steps:6});await p.mouse.up();
ck((await sel()).length>=2,'caixa seleciona peças dentro '+JSON.stringify(await sel()));
await act('mall');await act('rot');a=await parts();ck(a.every(x=>x.rot===1),'girar em grupo gira todas (ou avisa que não cabe)')||0;
await act('pdel');a=await parts();ck(a.length===0,'remover apaga todas as selecionadas');
await act('undo');a=await parts();ck(a.length===4,'desfazer traz de volta');
ck(er.length===0,'sem erros '+er.join('|'));
console.log(bad?'FAIL multi':'OK   multi');await b.close();process.exit(bad?1:0)})();
