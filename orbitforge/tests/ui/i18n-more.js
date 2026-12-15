// Tradução, telas que o i18n-full não cobre (0.32.32): menu inicial e mundos (exportar/importar), janelas da montagem (apagar naves, pintura, análise),
// Oficina (corpos, mods, scripts), voo (menus, pausa, telemetria, frota), mapa (foco, alvo), queda; DOM visível, atributos, canvas e avisos.
// Falha se sobrar texto em português (acentos ou palavras comuns) fora dos nomes próprios e exemplos de código.
const {chromium}=require('playwright');const WWW=require('path').resolve(__dirname,'../../app/src/main/assets/www');
const PT=s=>/[ãõçáéíóúâêôà]/i.test(s)||/\b(de|da|dos|das|com|para|isso|todas|apagar|alvo|corpos|raio|girar|horário|nave|naves|foguete|missão|missões|peça|peças|voo|tanque|motor|você|não|até|mundo|mundos|projeto|projetos|Carreira|órbita|pouso|combustível|estágio|sem|toque|aqui|agora)\b/i.test(s);
const OK=new Set(['Titã',"api.log('olá')",'Português / English','Orbitforge','Terra','Luna','Mira','Nix','Eos','Rusta','Foba','Dimo','Jovo','Cinza','Gelo','Titã','Titan','Glacia','Nevo','Vulc','Sol','Joaquim']);
(async()=>{const b=await chromium.launch();const found={};const er=[];
const ctx=await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true,locale:'en-US'});
await ctx.addInitScript(()=>{window.__cv=new Set();const P=CanvasRenderingContext2D.prototype;for(const f of ['fillText','strokeText']){const o=P[f];P[f]=function(t,...r){try{window.__cv.add(String(t))}catch(e){}return o.call(this,t,...r)}}
 window.__toasts=new Set();document.addEventListener('DOMContentLoaded',()=>{new MutationObserver(()=>{for(const id of ['toast','nf','coach']){const e=document.getElementById(id);if(e&&e.innerText)window.__toasts.add(e.innerText)}}).observe(document.body,{subtree:true,childList:true,characterData:true})});});
const p=await ctx.newPage();p.on('pageerror',e=>er.push(e.message));
const scan=async tag=>{await p.waitForTimeout(250);const r=await p.evaluate(()=>{const out=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const s=n.nodeValue.trim();if(!s)continue;const e=n.parentElement;if(!e||e.closest('script,style,textarea,#hud .nm'))continue;const R=e.getBoundingClientRect();if(!R.width||getComputedStyle(e).visibility==='hidden')continue;let hid=false;for(let q=e;q;q=q.parentElement){if(q.hidden||getComputedStyle(q).display==='none'){hid=true;break}}if(!hid)out.push(s)}
  document.querySelectorAll('[placeholder],[title],[aria-label]').forEach(e=>{for(const a of ['placeholder','title','aria-label'])if(e.getAttribute(a))out.push(e.getAttribute(a))});
  const cv=[...window.__cv];window.__cv.clear();const ts=[...window.__toasts];window.__toasts.clear();return{dom:out,cv,ts}});
 for(const [k,arr] of Object.entries(r))for(const s of arr){if(OK.has(s)||!PT(s))continue;const key=k+': '+s.slice(0,140);(found[key]=found[key]||new Set()).add(tag)}};
const act=async(a,sel)=>{try{const e=await p.$(sel||`[data-act="${a}"]`);if(e&&await e.isVisible()){await e.click({timeout:1500});return true}}catch(e){}return false};
await p.goto('file://'+WWW+'/index.html?warn=0&menu=1');await p.waitForTimeout(600);await scan('menu');
for(const m of ['worlds']){await p.click(`[data-m=${m}]`);await scan('menu-'+m)}
await p.click('[data-m=sheet]');await scan('menu-sheet');await p.click('[data-m=sheetx]');await p.click('[data-m=imp]');await scan('menu-imp');await p.click('[data-m=worlds]');await p.click('[data-m=new]').catch(()=>{});await scan('menu-new');
await p.click('[data-m=main]');await p.click('[data-m=continue]');await p.waitForTimeout(500);await scan('build-inicio');
await p.evaluate(()=>{const s=__dev.save;s.tour=99;s.guide=99;s.funds=900000});
for(const a of ['pop_proj','pop_bmore','dana','dpaint','psep','tour','wipeask']){await p.evaluate(()=>{document.querySelectorAll('.overlay,.popm').forEach(o=>o.remove())});await p.evaluate(()=>__dev.go('build'));await p.waitForTimeout(250);if(await act(a))await scan('build-'+a);else{try{await p.evaluate(a=>__dev.act(a),a);await scan('build-'+a)}catch(e){}}}
await p.evaluate(()=>{document.querySelectorAll('.overlay,.popm').forEach(o=>o.remove());__dev.go('missions')});await scan('missoes');
await p.evaluate(()=>{const s=__dev.save;s.mode='free';__dev.rebuild&&__dev.rebuild()});
for(const t of ['parts','bodies','physics','mods','script']){await p.evaluate(t=>{__dev.ui.shop=t;__dev.go('shop')},t);await scan('oficina-'+t)}
await p.evaluate(()=>{const s=__dev.save;s.mode='career';__dev.go('help')});await scan('ajuda');
await p.evaluate(()=>__dev.go('flight'));await p.waitForTimeout(600);await scan('voo-pousado');
for(const a of ['pop_fmore','pop_sas','pop_stg','pop_man','tel','fleet','infob','pause']){await p.evaluate(()=>{document.querySelectorAll('.overlay,.popm').forEach(o=>o.remove());if(__dev.F)__dev.F.paused=false});if(await act(a))await scan('voo-'+a)}
await p.evaluate(()=>{document.querySelectorAll('.overlay,.popm').forEach(o=>o.remove());__dev.F.paused=false;document.querySelector('[data-act=stage]').click();__dev.F.w.active.throttle=1});await p.waitForTimeout(2500);await scan('voo-subida');
await p.evaluate(()=>{const F=__dev.F,v=F.w.active,B=F.w.bodies[v.body],r=B.radius+150000;v.landed=false;v.x=0;v.y=r;v.vx=-Math.sqrt(B.mu/r);v.vy=0;v.throttle=0});await p.waitForTimeout(800);await scan('voo-orbita');
await act('map');await p.waitForTimeout(600);await scan('mapa');for(const a of ['mfocus','mtgt','nopen']){if(await act(a))await scan('mapa-'+a)}await act('map');
await p.evaluate(()=>{const F=__dev.F,v=F.w.active,B=F.w.bodies[v.body];v.x=0;v.y=B.radius+40;v.vx=-B.omega*v.y;v.vy=-60});await p.waitForTimeout(3000);await scan('queda');
for(const a of ['endflight','retry']){}
const L=Object.entries(found);for(const [k,v] of L)console.log('FAIL i18n-more:',k,'('+[...v].slice(0,4).join(',')+')');if(er.length)console.log('FAIL i18n-more: erros de página',er.slice(0,3));await b.close();const bad=L.length+er.length;console.log(bad?'i18n-more: '+bad+' falha(s)':'OK   i18n-more');process.exit(bad?1:0)})();
