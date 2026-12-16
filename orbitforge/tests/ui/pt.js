// Varredura de português no modo inglês: construtor, missões, oficina (abas), ajuda, voo, mapa, nó, pausa (800×1280).
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:800,height:1280},isMobile:true,hasTouch:true})).newPage();const seen=new Set();let bad=0;
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html')+'');await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={};__dev.go('build')});
const scan=async(tag)=>{const t=await p.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>e.children.length===0&&e.offsetWidth).map(e=>e.textContent.trim()).concat([...document.querySelectorAll('[title],[placeholder]')].map(e=>e.title||e.placeholder)));for(const l of t){if(/[ãçõáéíóúâêà]|\b(nave|peça|estágio|combust|você|não|para|com|sem)\b/i.test(l)&&!seen.has(l)){seen.add(l);if(!/^Português \/ English$|olá/.test(l)){bad++;console.log('PT no modo inglês',tag,'|',l.slice(0,100))}}}};
await scan('build');
for(const g of ['missions','shop','help'])await p.evaluate(g=>__dev.go(g),g),await p.waitForTimeout(250),await scan(g);
for(const tab of ['bodies','physics','mods','script']){await p.evaluate(g=>__dev.go('shop'),0);await p.evaluate(t=>{__dev.ui.shop=t;__dev.go('shop')},tab);await p.waitForTimeout(200);await scan('shop-'+tab);}
await p.evaluate(()=>__dev.go('build'));await p.tap('[data-act=launch]');await p.waitForTimeout(700);await scan('flight');
await p.evaluate(()=>{__dev.F.map=true});await p.waitForTimeout(400);await scan('map');
await p.tap('[data-act=pop_man]');await p.waitForTimeout(150);await p.tap('.popm [data-act=node]'); /* 0.33: nó fica no menu Manobra */await p.waitForTimeout(400);await scan('node');
await p.evaluate(()=>{__dev.F.map=false});await p.tap('[data-act=pause]');await p.waitForTimeout(400);await scan('pause');
await b.close();console.log(bad?'FAIL pt':'OK   pt');process.exit(bad?1:0)})();
