// Exportar/importar progresso: o texto exportado restaura fundos e pintura num armazenamento zerado; lixo é recusado.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;const ck=(ok,m)=>{if(!ok){bad++;console.log('FAIL',m)}};
const ctx=await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
const url='file://'+__dirname+'/../../app/src/main/assets/www/index.html';
await p.addInitScript(()=>{window.__copied=null;Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.__copied=t;return Promise.resolve()}},configurable:true})});
await p.goto(url);await p.waitForTimeout(300);
await p.evaluate(()=>{const sv=__dev.save;sv.funds=12345;sv.designs[0].paint={hull:'#9fb4c8',acc:'#8a5cc2',pat:'dots',text:'ABC',emb:'ring'};__dev.go('help')});await p.waitForTimeout(300);
await p.evaluate(()=>document.querySelector('[data-act=sexp]').click());await p.waitForTimeout(200);
const txt=await p.evaluate(()=>window.__copied);ck(txt&&txt.includes('12345')&&txt.includes('ABC'),'exportou o progresso');
// zera o armazenamento e importa
await p.evaluate(()=>{localStorage.clear()});await p.reload();await p.waitForTimeout(300);
ck(await p.evaluate(()=>__dev.save.funds)!==12345,'armazenamento zerado');
await p.evaluate(()=>__dev.go('help'));await p.waitForTimeout(200);
await p.evaluate(()=>document.querySelector('[data-act=simp]').click());await p.waitForTimeout(200);
await p.evaluate(t=>{document.querySelector('#pasteBox').value='lixo'},txt);await p.evaluate(()=>document.querySelector('[data-act=pok]').click());await p.waitForTimeout(200);
ck(await p.evaluate(()=>__dev.save.funds)!==12345,'lixo recusado');
await p.evaluate(t=>{document.querySelector('#pasteBox').value=t},txt);
await Promise.all([p.waitForNavigation().catch(()=>{}),p.evaluate(()=>document.querySelector('[data-act=pok]').click())]);await p.waitForTimeout(400);
ck(await p.evaluate(()=>__dev.save.funds)===12345,'fundos restaurados');
ck(await p.evaluate(()=>(__dev.save.designs[0].paint||{}).text)==='ABC','pintura restaurada');
ck(await p.evaluate(()=>!!localStorage.getItem('orbitforge.v1.bak')!==undefined),'cópia de segurança gravada');
ck(!er.length,'sem pageerror: '+er[0]);
await b.close();console.log(bad?'FALHOU':'OK ex');process.exit(bad?1:0)})();
