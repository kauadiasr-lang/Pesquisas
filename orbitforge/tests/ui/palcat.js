// menu dinâmico de categorias da paleta de peças
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(); let ok=true; const check=(c,m)=>{ if(!c) ok=false; console.log((c?'PASS ':'FAIL ')+m); };
for(const [W,H] of [[900,420],[390,780],[1280,720]]){
  const ctx=await b.newContext({locale:'pt-BR',viewport:{width:W,height:H}});const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
  await p.evaluate(()=>{__dev.save.mode='free';__dev.go('build')});await p.waitForTimeout(300);
  const n=await p.evaluate(()=>({tabs:[...document.querySelectorAll('.ptab')].map(e=>e.dataset.cat),items:document.querySelectorAll('.pitem').length,total:__dev.cfg?__dev.cfg.parts.length:0,ph:document.querySelector('#pal').getBoundingClientRect().height}));
  check(n.tabs.length>=8&&n.tabs[0]==='all',W+'x'+H+': abas ('+n.tabs.join(',')+')'); check(n.ph<=108,'altura da paleta '+Math.round(n.ph)+' px');
  await p.screenshot({path:'/tmp/orbitforge-qa/palcat_'+W+'.png'});
  await p.evaluate(()=>document.querySelector('.ptab[data-cat=beam]').click());await p.waitForTimeout(200);
  const m=await p.evaluate(()=>({items:[...document.querySelectorAll('.pitem')].map(e=>e.dataset.part),on:document.querySelector('.ptab.on').dataset.cat}));
  check(m.on==='beam'&&m.items.length>=12&&m.items.every(i=>i.startsWith('truss')),'aba Vigas mostra só vigas ('+m.items.length+')');
  await p.screenshot({path:'/tmp/orbitforge-qa/palcat_beam_'+W+'.png'});
  await p.evaluate(()=>document.querySelector('[data-part=truss_n]').click());await p.waitForTimeout(100);
  check(await p.evaluate(()=>__dev.ui.tool==='truss_n'),'selecionar peça funciona na aba');
  await p.evaluate(()=>document.querySelector('.ptab[data-cat=all]').click());await p.waitForTimeout(200);
  check(await p.evaluate(()=>document.querySelectorAll('.pitem').length)>=90,'aba Todas mostra tudo');
  check(!errs.length,'sem erros JS '+errs.join('|')); await ctx.close(); }
await b.close(); process.exit(ok?0:1);})();
