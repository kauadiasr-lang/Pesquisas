// 0.34.0 (teste): interface de voo enxuta, opcional (Pausa → Interface). Sem abas no voo, só altitude e velocidade grandes,
// manobra no ⋯, avisos como frase no meio da tela; tocar nos números abre o painel completo. Mede botões, letras e área coberta.
const {chromium}=require('playwright');
const URL='file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0&guide=0';
(async()=>{const b=await chromium.launch();let bad=0;const er=[];const chk=(c,m)=>{if(!c){console.log('FAIL leanhud:',m);bad++}};
const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'pt-BR'})).newPage();p.on('pageerror',e=>er.push(e.message));
await p.goto(URL);await p.waitForTimeout(300);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.guide=99;s.hudMode='limpa';__dev.go('flight')});await p.waitForTimeout(900);
const m=await p.evaluate(()=>{const vis=e=>{const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.display!=='none'&&r.bottom>0&&r.top<innerHeight&&+cs.opacity>0.05};
  const btn=[...document.querySelectorAll('button,[data-act],[data-hold]')].filter(vis).filter(e=>!e.closest('button')||e.tagName==='BUTTON');
  const W=39,H=84,g=new Uint8Array(W*H);for(const e of document.querySelectorAll('body *')){if(!vis(e)||e.tagName==='CANVAS')continue;const cs=getComputedStyle(e);if(/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor)&&cs.backgroundImage==='none')continue;const r=e.getBoundingClientRect();if(r.width*r.height>0.9*innerWidth*innerHeight)continue;for(let y=Math.max(0,Math.floor(r.top/10));y<Math.min(H,Math.ceil(r.bottom/10));y++)for(let x=Math.max(0,Math.floor(r.left/10));x<Math.min(W,Math.ceil(r.right/10));x++)g[y*W+x]=1}
  const lb=[...document.querySelectorAll('.lean b')].map(e=>parseFloat(getComputedStyle(e).fontSize));
  return{nav:getComputedStyle(document.querySelector('#nav')).display,botoes:btn.length,cob:g.reduce((a,c)=>a+c,0)/(W*H),num:lb,alt:(document.querySelector('.lean .la')||{}).textContent,node:vis(document.querySelector('#bnode'))}});
chk(m.nav==='none','abas visíveis no voo');chk(!m.node,'botão de manobra ainda no topo');
chk(m.botoes<=16,'botões na tela: '+m.botoes+' (completa: 22)');chk(m.cob<0.25,'interface cobre '+(m.cob*100).toFixed(0)+'% da tela (completa: ~45%)');
chk(m.num.length===2&&m.num.every(f=>f>=18),'altitude e velocidade com letra ≥ 18: '+JSON.stringify(m.num));chk(/m$/.test(m.alt||''),'altitude sem valor: '+m.alt);
// tocar nos números abre o painel completo; o botão "Menos dados" volta
await p.tap('.lean');await p.waitForTimeout(300);chk(await p.evaluate(()=>!!document.querySelector('#hud .tl')),'tocar nos números não abriu o painel completo');
await p.tap('#leanless');await p.waitForTimeout(300);chk(await p.evaluate(()=>!document.querySelector('#hud .tl')&&!!document.querySelector('.lean')),'"Menos dados" não voltou');
// manobra no ⋯
await p.tap('[data-act=pop_fmore]');await p.waitForTimeout(300);chk(await p.evaluate(()=>!!document.querySelector('.popm [data-act=node]')),'manobra não está no ⋯');
await p.evaluate(()=>document.body.click());await p.waitForTimeout(200);
// aviso no meio da tela
await p.evaluate(()=>__dev.F.msgs.push({t:performance.now(),text:'Teste de aviso'}));await p.waitForTimeout(300);
chk(await p.evaluate(()=>{const e=document.querySelector('#leanmsg');return e.classList.contains('show')&&e.textContent==='Teste de aviso'}),'aviso não apareceu no meio da tela');
// pausa: navegação + volta para a interface completa
await p.evaluate(()=>__dev.act('pause',{dataset:{}}));await p.waitForTimeout(600);
chk(await p.evaluate(()=>!!document.querySelector('.overlay [data-go=build]')&&!!document.querySelector('.overlay [data-go=missions]')),'pausa sem Montar/Missões');
await p.tap('[data-act=hudmode]');await p.waitForTimeout(300);chk(await p.evaluate(()=>__dev.save.hudMode==='completa'&&!document.body.classList.contains('hudlimpa')),'não voltou para a completa');
// padrão é a completa, também com a interface nova; a enxuta é escolha em Ajuda (Painel de voo)
{ const c2=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'pt-BR'});await c2.addInitScript(()=>{try{localStorage.setItem('of.ui2','1')}catch(e){}});
  const q=await c2.newPage();q.on('pageerror',e=>er.push(e.message));await q.goto(URL);await q.waitForTimeout(300);
  await q.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.guide=99;delete s.hudMode;__dev.go('flight')});await q.waitForTimeout(900);
  chk(await q.evaluate(()=>document.body.classList.contains('ui2')&&!document.body.classList.contains('hudlimpa')),'interface nova não começa com o painel de voo completo');
  await q.evaluate(()=>__dev.act('pause',{dataset:{}}));await q.waitForTimeout(300);
  chk(await q.evaluate(()=>!!document.querySelector('.overlay [data-go=hub]')&&!!document.querySelector('.overlay [data-go=build]')),'pausa (completa + interface nova) sem Centro espacial/Montar');
  await q.evaluate(()=>{document.querySelector('.overlay [data-act=mclose]').click();__dev.go('help')});await q.waitForTimeout(300);
  const ob=q.locator('[data-act=hudmode][data-o]');chk(await ob.count()===1&&/Completo/.test(await ob.textContent()),'Ajuda sem a opção Painel de voo');
  await ob.tap();await q.waitForTimeout(200);chk(await q.evaluate(()=>__dev.save.hudMode==='limpa')&&/Enxuto/.test(await ob.textContent()),'opção não trocou para a enxuta');
  await c2.close(); }
chk(!er.length,'erros: '+er.join(' | '));
await b.close();if(bad){console.log('leanhud: '+bad+' falha(s)');process.exit(1)}console.log('leanhud: OK')})();
