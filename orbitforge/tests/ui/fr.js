// Relatório de falha: ao perder a nave, a tela de fim de voo mostra a causa e "Como evitar" com dicas; cabe na tela (retrato e paisagem), sem erro de JS.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;const chk=(c,m)=>{if(!c){console.log('FAIL fr:',m);bad++}};
for(const vp of [{width:412,height:915},{width:844,height:390}]){
const p=await (await b.newContext({viewport:vp,isMobile:true,hasTouch:true})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={};s.guide=99;s.designs.push({name:'Q',parts:[{pid:'pod',x:-1,y:0,stage:99}]});s.cur=s.designs.length-1;__dev.go('build')});await p.waitForTimeout(300);
await p.click('[data-act=launch]');await p.waitForTimeout(500);
try{await p.waitForFunction(()=>__dev.F&&__dev.F.w&&__dev.F.w.active&&__dev.F.stp&&__dev.F.stp.frames>2,null,{timeout:30000})}catch(e){chk(false,'voo não iniciou');continue}
await p.evaluate(()=>{document.querySelectorAll('.overlay').forEach(m=>m.remove());const F=__dev.F;F.paused=false;const w=F.w,v=w.active,B=w.bodies[v.body],r=B.radius+60;v.landed=false;v.age=10;v.x=0;v.y=r;v.vx=0;v.vy=-60;v.angVel=0;v.ang=0});
try{await p.waitForSelector('.failtips',{timeout:20000})}catch(e){chk(false,'relatório não apareceu ('+vp.width+'×'+vp.height+')');continue}
await p.waitForTimeout(400);
const r=await p.evaluate(()=>{const c=document.querySelector('.failcause'),t=document.querySelector('.failtips'),o=document.querySelector('.overlay .card, .overlay > div')||t.parentElement,q=t.getBoundingClientRect(),btn=[...document.querySelectorAll('.overlay [data-act=retry]')].map(x=>x.getBoundingClientRect());
  return{cause:c&&c.textContent,tips:t.querySelectorAll('li').length,txt:t.textContent,inside:q.left>=0&&q.right<=innerWidth+0.5,btnVis:btn.length&&btn[0].bottom<=innerHeight+0.5&&btn[0].top>=0}});
chk(/Bateu no chão|Hit the ground/.test(r.cause||''),'causa deveria citar o impacto: '+r.cause);
chk(r.tips>=1&&/paraquedas|parachute/.test(r.txt),'deveria sugerir paraquedas: '+r.txt);
chk(r.inside,'quadro de dicas sai da tela');chk(r.btnVis,'botão Repetir voo fora da tela');
await p.screenshot({path:'/tmp/orbitforge-qa/fr_'+vp.width+'.png'});
chk(!er.length,'erros JS: '+er.join(' | '));await p.close();}
console.log(bad?'FAIL fr':'OK fr');await b.close();process.exit(bad?1:0)})()
