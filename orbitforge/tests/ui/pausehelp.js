// 0.32.19: scroll da paleta preservado ao alternar Espelho; altura da paleta estável; Ajuda dentro do Pause; aviso não cobre a modal
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(); let ok=true; const check=(c,m)=>{ if(!c) ok=false; console.log((c?'PASS ':'FAIL ')+m); };
for(const [W,H] of [[390,780],[844,390],[1280,720]]){
  const ctx=await b.newContext({locale:'pt-BR',viewport:{width:W,height:H}});const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(500);
  await p.evaluate(()=>{__dev.save.mode='free';__dev.go('build')});await p.waitForTimeout(300);
  const hs=await p.evaluate(()=>['all','beam','eng','tank'].map(c=>{document.querySelector('.ptab[data-cat='+c+']').click();return Math.round(document.querySelector('.pitems').getBoundingClientRect().top)}));
  check(new Set(hs).size===1,W+': paleta não muda de altura entre abas '+hs.join(','));
  await p.evaluate(()=>{document.querySelector('.ptab[data-cat=all]').click();const i=document.querySelector('.pitems');i.scrollLeft=i.scrollWidth});
  const a=await p.evaluate(()=>document.querySelector('.pitems').scrollLeft);
  await p.evaluate(()=>document.querySelector('[data-act=mirror]').click());await p.waitForTimeout(150);
  const c=await p.evaluate(()=>document.querySelector('.pitems').scrollLeft);
  check(a>100&&Math.abs(a-c)<3,'espelho mantém a rolagem da paleta '+a+'→'+c);
  check(!(await p.evaluate(()=>[...document.querySelectorAll('#nav button')].some(x=>x.dataset.go==='help'))),'sem aba AJUDA no topo');
  await p.evaluate(()=>document.querySelector('[data-act=launch]').click());await p.waitForTimeout(400);
  await p.evaluate(()=>{__dev.F.paused=true});await p.waitForTimeout(700);
  check(await p.evaluate(()=>!!document.querySelector('[data-act=ptab][data-t=help]')),'Pause tem aba Ajuda');
  await p.evaluate(()=>document.querySelector('[data-act=ptab][data-t=help]').click());await p.waitForTimeout(200);
  check(await p.evaluate(()=>!!document.querySelector('.helpbox [data-act=vib]')&&__dev.F.pauseModal),'Ajuda abre no Pause');
  const v0=await p.evaluate(()=>document.querySelector('.helpbox [data-act=vib]').textContent);
  await p.evaluate(()=>document.querySelector('.helpbox [data-act=vib]').click());await p.waitForTimeout(200);
  check(await p.evaluate(v=>document.querySelector('.helpbox [data-act=vib]').textContent!==v,v0),'botão da Ajuda atualiza dentro do Pause');
  await p.evaluate(()=>document.querySelector('.helpbox [data-act=mclose]').click());await p.waitForTimeout(200);
  check(await p.evaluate(()=>!document.querySelector('.overlay')&&!__dev.F.paused),'Continuar retoma o voo');
  // dica não fica por cima da modal de destruição
  await p.evaluate(()=>{const c=document.getElementById('coach');c.textContent='teste';c.classList.add('show');__dev.F.over={title:'Nave destruída',text:'x'}});await p.waitForTimeout(500);
  check(await p.evaluate(()=>!document.getElementById('coach').classList.contains('show')),'dica some quando a nave é destruída');
  check(!errs.length,'sem erros JS '+errs.join('|')); await ctx.close(); }
await b.close(); process.exit(ok?0:1);})();
