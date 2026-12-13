// Regressão: tocar/digitar no campo de texto da pintura não pode fechar a janela.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:880}});
await p.goto('file://'+__dirname+'/../../app/src/main/assets/www/index.html');await p.waitForTimeout(500);
await p.evaluate(()=>__dev.act('dpaint',document.body));await p.waitForTimeout(200);
await p.click('#ptext');await p.keyboard.type('ABC DEF XYZ1234567890',{delay:20});
const v=await p.inputValue('#ptext');
const ok=v==='ABC DEF XYZ123'&&!!(await p.$('.overlay'));
await p.mouse.click(5,400);const closed=!(await p.$('.overlay'));
console.log(ok&&closed?'OK ptext':'FAIL ptext '+v+' '+closed);await b.close();process.exit(ok&&closed?0:1);})();
