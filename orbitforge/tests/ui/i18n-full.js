const {chromium}=require('playwright');
// Auditoria de tradução: percorre as telas em inglês (carreira, missões concluídas, pintura) e falha se sobrar texto em português
let leak=0;(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true,locale:'en-US'})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html')+'');await p.waitForTimeout(500);
await p.evaluate(()=>{const s=__dev.save;s.mode='career';s.tour=99;s.hints={};s.guide=99;s.funds=900000;s.done=s.done||{};
for(let i=0;i<40;i++){}; });
const scan=async tag=>{const t=await p.evaluate(()=>{const out=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const s=n.nodeValue.trim();if(!s)continue;const e=n.parentElement;if(!e||e.closest('script,style'))continue;const r=e.getBoundingClientRect();if(!r.width&&!r.height)continue;out.push(s)}return out});
 const bad=t.filter(s=>/[ãõçáéíóúâêôà]/i.test(s)||/\b(de|do|da|com|para|nave|foguete|missão|peça|voo|tanque|motor|você|não|até)\b/i.test(s));const leaks=[...new Set(bad)].filter(x=>x!=='Português / English');if(leaks.length){leak++;console.log('FAIL i18n-full',tag,JSON.stringify(leaks.slice(0,12)))}};
for(const s of ['build','fly','missions','shop','help']){await p.evaluate(s=>__dev.go(s),s).catch(()=>{});await p.waitForTimeout(300);await scan(s)}
// marca todas as missões como concluídas e reabre
await p.evaluate(()=>{const s=__dev.save;s.done={};for(const k of ['m_alt1','m_alt50','m_orbit','m_dock','m_stage3','m_alt100','m_alt200','m_luna','m_land','m_mira','m_nix','m_eos'])s.done[k]=1;__dev.go('missions')});await p.waitForTimeout(400);await scan('missions-done');
await p.evaluate(()=>{__dev.go('build')});await p.waitForTimeout(300);
for(const a of ['dpaint','xray'])await p.evaluate(a=>__dev.act(a),a).catch(()=>{});await p.waitForTimeout(300);await scan('paint');
console.log(leak||er.length?'FAIL i18n-full':'OK   i18n-full');await b.close();process.exit(leak||er.length?1:0)})();
