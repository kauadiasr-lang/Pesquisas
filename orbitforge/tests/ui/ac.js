// Controles e acessibilidade: mão esquerda espelha os controles de voo sem sobreposição; escala/opacidade/texto/daltonismo aplicam e persistem.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;const ck=(ok,m)=>{if(!ok){bad++;console.log('FAIL',m)}};
for(const [W,H] of [[412,915],[360,640],[800,420]]){
const p=await (await b.newContext({viewport:{width:W,height:H},isMobile:true,hasTouch:true})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+__dirname+'/../../app/src/main/assets/www/index.html');await p.waitForTimeout(300);
await p.evaluate(()=>{const sv=__dev.save;sv.mode='free';sv.tour=99;sv.cur=0;__dev.go('help')});await p.waitForTimeout(200);
for(const a of ['lefty','csz','cop','btxt','cblind']) await p.evaluate(a=>document.querySelector('[data-act='+a+']').click(),a);
const st=await p.evaluate(()=>({l:document.body.classList.contains('lefty'),bt:document.body.classList.contains('bigtext'),cb:document.body.classList.contains('cb'),cs:getComputedStyle(document.documentElement).getPropertyValue('--cs').trim(),co:getComputedStyle(document.documentElement).getPropertyValue('--co').trim(),sv:JSON.stringify([__dev.save.lefty,__dev.save.cs,__dev.save.co,__dev.save.bigtext,__dev.save.cb])}));
ck(st.l&&st.bt&&st.cb&&st.cs==='1.2'&&st.co==='0.7'&&st.sv==='[true,1,1,true,true]','prefs aplicadas '+JSON.stringify(st));
await p.evaluate(()=>{__dev.go('build')});await p.waitForTimeout(200);await p.evaluate(()=>document.querySelector('[data-act=launch]').click());await p.waitForTimeout(600);
const r=await p.evaluate(()=>{const g=s=>{const e=document.querySelector(s);if(!e||!e.offsetWidth)return null;const q=e.getBoundingClientRect();return {l:q.left,r:q.right,t:q.top,b:q.bottom}};const o={};for(const s of ['#bstage','[data-act=tcut]','[data-act=tmax]','.rotpan','#thr']) o[s]=g(s);const bad=[];const ks=Object.keys(o).filter(k=>o[k]);for(const k of ks){const q=o[k];if(q.l<-1||q.r>innerWidth+1||q.t<-1||q.b>innerHeight+1)bad.push(k+' fora');}for(let i=0;i<ks.length;i++)for(let j=i+1;j<ks.length;j++){const a=o[ks[i]],c=o[ks[j]];if(a.l<c.r-1&&c.l<a.r-1&&a.t<c.b-1&&c.t<a.b-1)bad.push(ks[i]+' x '+ks[j]);}return {bad,stageLeft:o['#bstage']&&o['#bstage'].l<innerWidth/2}});
ck(r.stageLeft,W+'x'+H+' botão de estágio foi para a esquerda');ck(!r.bad.length,W+'x'+H+' layout canhoto: '+r.bad.join('; '));
ck(!er.length,'sem pageerror '+er[0]);await p.close();}
await b.close();console.log(bad?'FALHOU':'OK ac');process.exit(bad?1:0)})();
