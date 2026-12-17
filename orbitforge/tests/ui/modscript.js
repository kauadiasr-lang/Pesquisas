// Aviso de scripts ao importar progresso ou mod (0.32.31):
// progresso/mod com script mostra aviso antes de rodar código de terceiros; o padrão desliga só o script (peças e regras do mod continuam);
// script desligado não roda em voo; "Importar e ativar" liga; botão "Ligar script" em Oficina › Mods; progresso sem script importa direto.
const {chromium}=require('playwright');
const URL='file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0&guide=0';
const MOD={id:'mod_t',name:'Mod de teste',enabled:true,settings:{},bodies:[],parts:[{id:'tst_part',name:'Peça de teste',type:'tank',w:1,h:1,dryMass:10,fuel:10,cost:1,color:'#888',shape:'rect'}],script:'window.__ran=(window.__ran||0)+1;'};
(async()=>{const b=await chromium.launch();let bad=0;const er=[];const chk=(c,m)=>{if(!c){console.log('FAIL modscript:',m);bad++}};
const page=async()=>{const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'pt-BR'});const p=await ctx.newPage();p.on('pageerror',e=>er.push(e.message));p.on('dialog',d=>d.accept());
  await p.goto(URL);await p.waitForTimeout(400);await p.evaluate(()=>{const s=__dev.save;s.tour=99;s.guide=99});return p};
const st=p=>p.evaluate(()=>{const m=__dev.save.mods.find(x=>x.id==='mod_t'||x.name==='Mod de teste');return{has:!!m,off:!!(m&&m.scriptOff),en:m?m.enabled!==false:null,scripts:(__dev.cfg.scripts||[]).length,part:!!__dev.cfg.parts.find(x=>x.id==='tst_part')}});
const flyRan=async p=>{await p.evaluate(()=>{window.__ran=0;const s=__dev.save;s.mode='free';__dev.go('flight')});await p.waitForTimeout(700);await p.evaluate(()=>{const v=__dev.F.w.active;document.querySelector('[data-act=stage]').click();v.throttle=1});await p.waitForTimeout(700);return p.evaluate(()=>window.__ran||0)};
const importProgress=async(p,withScript,choice)=>{
  const txt=await p.evaluate(([m,ws])=>{const sv=JSON.parse(JSON.stringify(__dev.save));sv.mods=(sv.mods||[]).filter(x=>x.id!=='mod_t');const mm=JSON.parse(m);if(!ws)delete mm.script;sv.mods.push(mm);return JSON.stringify({orbitforge:1,save:sv})},[JSON.stringify(MOD),withScript]);
  await p.evaluate(()=>__dev.go('help'));await p.waitForTimeout(200);await p.click('[data-act=simp]');await p.fill('#pasteBox',txt);
  const nav=p.waitForNavigation({timeout:4000}).then(()=>true,()=>false);await p.click('[data-act=pok]');await p.waitForTimeout(300);
  const warn=await p.evaluate(()=>{const h=document.querySelector('#main .overlay h2');return h?h.textContent:''});
  if(choice){if(await p.$('[data-act='+choice+']'))await p.click('[data-act='+choice+']');else{chk(false,'sem botão '+choice+' no aviso');await p.keyboard.press('Escape')}}
  const reloaded=await nav;await p.waitForTimeout(500);return{warn,reloaded}};

// 1) progresso com script → aviso → importar com script desligado
{const p=await page();const r=await importProgress(p,true,'scroff');
 chk(/scripts/.test(r.warn),'progresso com script importou sem aviso (título: "'+r.warn+'")');chk(r.reloaded,'importar com script desligado não recarregou');
 const s=await st(p);chk(s.has&&s.off&&s.en,'mod deveria ficar ligado com o script desligado: '+JSON.stringify(s));chk(s.scripts===0,'script desligado ainda entra na configuração');chk(s.part,'peça do mod sumiu ao desligar o script');
 chk(await flyRan(p)===0,'script desligado rodou em voo');
 // 2) Oficina › Mods → Ligar script
 await p.evaluate(()=>{__dev.ui.shop='mods';__dev.go('shop')});await p.waitForTimeout(300);
 const btn=await p.$('[data-act=mscr]');chk(!!btn,'sem botão "Ligar script" em Oficina › Mods');
 if(btn){await btn.click();await p.waitForTimeout(250);const ok=await p.$('[data-act=askyes]');chk(!!ok,'"Ligar script" sem a confirmação do jogo (o confirm() do navegador não aparece no Android)');if(ok){await ok.click();await p.waitForTimeout(300)}const s2=await st(p);chk(!s2.off&&s2.scripts===1,'"Ligar script" não ligou: '+JSON.stringify(s2))}
 await p.context().close()}
// 3) progresso com script → importar e ativar
{const p=await page();const r=await importProgress(p,true,'scron');chk(r.reloaded,'importar e ativar não recarregou');
 const s=await st(p);chk(s.has&&!s.off&&s.scripts===1,'importar e ativar deveria ligar o script: '+JSON.stringify(s));chk(await flyRan(p)>0,'script ativado não rodou em voo');
 await p.context().close()}
// 4) cancelar não importa nada
{const p=await page();const r=await importProgress(p,true,'mclose');chk(!r.reloaded,'cancelar recarregou/importou');const s=await st(p);chk(!s.has,'cancelar importou o mod');
 await p.context().close()}
// 5) progresso sem script importa direto
{const p=await page();const r=await importProgress(p,false,null);chk(!/scripts/.test(r.warn)&&r.reloaded,'progresso sem script mostrou aviso ou não importou');
 await p.context().close()}
// 6) importar mod com script → aviso → desligado por padrão
{const p=await page();await p.evaluate(()=>{__dev.save.mode='free';__dev.ui.shop='mods';__dev.go('shop')});await p.waitForTimeout(300);
 await p.click('[data-act=mimport]');await p.fill('#pasteBox',JSON.stringify(MOD));await p.click('[data-act=pok]');await p.waitForTimeout(300);
 const warn=await p.evaluate(()=>{const h=document.querySelector('#main .overlay h2');return h?h.textContent:''});chk(/scripts/.test(warn),'mod com script importou sem aviso');
 if(await p.$('[data-act=scroff]'))await p.click('[data-act=scroff]');await p.waitForTimeout(300);const s=await st(p);chk(s.has&&s.off&&s.scripts===0&&s.part,'mod importado deveria vir com script desligado e peças valendo: '+JSON.stringify(s));
 await p.context().close()}
chk(!er.length,'erros de página: '+er.slice(0,3).join(' | '));
await b.close();if(bad){console.log('modscript: '+bad+' falha(s)');process.exit(1)}console.log('modscript: OK');})();
