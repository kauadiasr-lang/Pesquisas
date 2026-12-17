// 0.33.7: Excluir projeto (e as outras confirmações) usam a caixa do jogo. Antes usavam confirm(), que o WebView do Android
// (sem WebChromeClient) não mostra e responde "não" na hora: o botão não fazia nada no celular.
const {chromium}=require('playwright');
const URL='file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0&guide=0';
(async()=>{const b=await chromium.launch();let bad=0;const er=[];const chk=(c,m)=>{if(!c){console.log('FAIL projdel:',m);bad++}};
const p=await (await b.newContext({viewport:{width:390,height:780},isMobile:true,hasTouch:true,locale:'pt-BR'})).newPage();p.on('pageerror',e=>er.push(e.message));
let dialogs=0;p.on('dialog',d=>{dialogs++;d.dismiss()}); // como no Android: confirm() nativo = "não"
await p.goto(URL);await p.waitForTimeout(300);
await p.evaluate(()=>{const s=__dev.save;s.tour=99;s.guide=99;s.designs.push(JSON.parse(JSON.stringify(s.designs[0])));s.designs[s.designs.length-1].name='Apagar Este';s.cur=s.designs.length-1;__dev.go('build')});await p.waitForTimeout(400);
const n0=await p.evaluate(()=>__dev.save.designs.length);
await p.evaluate(()=>__dev.act('ddel'));await p.waitForTimeout(250);
chk(await p.isVisible('[data-act=askyes]'),'Excluir projeto não abriu a confirmação do jogo');
await p.click('.overlay [data-act=mclose].btn');await p.waitForTimeout(200);
chk(await p.evaluate(()=>__dev.save.designs.length)===n0,'Cancelar excluiu o projeto');
await p.evaluate(()=>{__dev.save.cur=__dev.save.designs.length-1;__dev.act('ddel')});await p.waitForTimeout(250);
await p.click('[data-act=askyes]');await p.waitForTimeout(250);
const r=await p.evaluate(()=>({n:__dev.save.designs.length,names:__dev.save.designs.map(d=>d.name)}));
chk(r.n===n0-1&&!r.names.includes('Apagar Este'),'Excluir não apagou o projeto: '+JSON.stringify(r));
chk(dialogs===0,'ainda usa diálogo nativo do navegador ('+dialogs+')');
chk(er.length===0,'erros de página: '+er.join('|'));
await b.close();if(bad){console.log('projdel: '+bad+' falha(s)');process.exit(1)}console.log('projdel: OK')})();
