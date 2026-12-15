// Montagem (0.32.20): foguete alto cabe na tela ao abrir, Excluir/Lançar alcançáveis, painel de dados sem corte, aba Todas com liberadas primeiro.
const {chromium}=require('playwright');
const des={name:'Alta',parts:[{pid:'eng_giant',x:-3,y:0,stage:1},{pid:'tank_xxl',x:-3,y:3,stage:99},{pid:'tank_xxl',x:-3,y:9,stage:99},{pid:'tank_xxl',x:-3,y:15,stage:99},{pid:'tank_xxl',x:-3,y:21,stage:99},{pid:'tank_xxl',x:-3,y:27,stage:99},{pid:'tank_xxl',x:-3,y:33,stage:99},{pid:'tank_xxl',x:-3,y:39,stage:99},{pid:'tank_xxl',x:-3,y:45,stage:99},{pid:'pod',x:-1,y:51,stage:99}]};
(async()=>{const b=await chromium.launch();let bad=0;const F=(m)=>{bad++;console.log('FAIL',m)};
for(const [W,H] of [[390,780],[844,390],[1280,720],[820,1180]]){
 const mob=W<1000;const p=await (await b.newContext({viewport:{width:W,height:H},isMobile:mob,hasTouch:mob})).newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
 await p.goto('file://'+__dirname+'/../../app/src/main/assets/www/index.html?warn=0');await p.waitForTimeout(500);
 await p.evaluate(d=>{const s=__dev.save;s.funds=1e9;s.designs.push(d);s.cur=s.designs.length-1;__dev.go('build')},des);await p.waitForTimeout(900);
 const r=await p.evaluate(()=>{const B=__dev.B,cv=document.getElementById('bc'),dp=cv.width/cv.clientWidth,d=__dev.save.designs[__dev.save.cur];let top=0;for(const q of d.parts){const df=__dev.cfg.parts.find(x=>x.id===q.pid);top=Math.max(top,q.y+((q.rot||0)&1?df.w:df.h))}
  const topPx=B.oy/dp-top*B.cell;const vis=s=>{const el=document.querySelector(s);if(!el)return null;const q=el.getBoundingClientRect();return q.top>=0&&q.bottom<=innerHeight+1&&q.left>=0&&q.right<=innerWidth+1};
  const bi=document.getElementById('binfo'),la=document.querySelector('[data-act=launch]');
  const tp=document.querySelector('.tpanel');const del=document.querySelector('.tpanel [data-act=del]');
  const names=[...document.querySelectorAll('.pitem')].map(e=>e.classList.contains('locked'));let seenLocked=false,mixed=false;for(const l of names){if(l)seenLocked=true;else if(seenLocked)mixed=true}
  let delOk=null;if(del&&tp){tp.scrollTop=1e5;const q=del.getBoundingClientRect(),t=tp.getBoundingClientRect();delOk=q.left>=-1&&q.right<=innerWidth+1&&q.top>=t.top-1&&q.bottom<=t.bottom+1}
  return {topPx,vis:vis('[data-act=launch]'),delOk,mixed,infoClip:bi.scrollHeight>bi.clientHeight+2,infoOverLaunch:(()=>{const a=bi.getBoundingClientRect(),c=la.getBoundingClientRect();return a.bottom>c.top+1&&a.right>c.left&&a.left<c.right})()}});
 const t=W+'x'+H;
 if(r.topPx<40)F(t+' topo do foguete fora da tela ('+r.topPx.toFixed(0)+' px)');
 if(!r.vis)F(t+' botão Lançar fora da tela');
 if(r.delOk===false)F(t+' botão Excluir inalcançável no painel');
 if(r.mixed)F(t+' aba Todas mistura bloqueadas e liberadas');
 if(r.infoClip)F(t+' painel de dados cortado');
 if(r.infoOverLaunch)F(t+' painel de dados sobrepõe Lançar');
 if(e.length)F(t+' erro JS '+e[0]);
}
await b.close();console.log(bad?'bl: '+bad+' falha(s)':'bl: OK');process.exit(bad?1:0)})()
