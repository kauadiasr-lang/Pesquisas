const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
// Regressão: "Lançar mesmo assim" (aviso de paraquedas etc.) NÃO pode apagar as naves salvas
const URL='file://'+path.resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=1&add=1';
(async()=>{const b=await chromium.launch();let bad=0;const ck=(o,m)=>{if(!o){bad++;console.log('FAIL '+m)}else console.log('ok   '+m)};
const p=await (await b.newContext({viewport:{width:844,height:390}})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
const w=fs.readFileSync(path.resolve(__dirname,'../pilot/leo.json'),'utf8');
await p.goto(URL);await p.waitForTimeout(300);
await p.evaluate(w=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={};s.guide=99;s.designs=[{name:'S',parts:[{pid:'eng_hawk',x:-1,y:0,stage:1},{pid:'tank_s',x:-1,y:1,stage:99},{pid:'pod',x:-1,y:3,stage:99}]}];s.cur=0;localStorage['orbitforge.flight']=JSON.stringify({v:1,ver:1,w,zoom:0.5,saved:Date.now()});__dev.go('build')},w);
await p.waitForTimeout(400);
await p.evaluate(()=>__dev.act('launch',document.body));await p.waitForTimeout(300);
ck(await p.evaluate(()=>/Aviso|Warning/i.test(document.querySelector('.overlay')?.textContent||'')),'aparece o aviso de lançamento');
await p.evaluate(()=>document.querySelector('[data-act=launchwarn]').click());await p.waitForTimeout(400);
ck(await p.evaluate(()=>/mantendo|keeping/i.test(document.querySelector('.overlay')?.textContent||'')),'depois do aviso, pergunta se mantém as naves salvas (não apagou)');
ck(await p.evaluate(()=>!!localStorage['orbitforge.flight']),'voo salvo continua no disco');
await p.evaluate(()=>document.querySelector('[data-act=launchadd]').click());await p.waitForTimeout(800);
ck(await p.evaluate(()=>__dev.F.w.vessels.filter(v=>!v.dead).length)>=2,'satélite salvo + foguete novo no mesmo mundo');
ck(er.length===0,'sem erros '+er.join('|'));
console.log(bad?'FAIL keepwarn':'OK   keepwarn');await b.close();process.exit(bad?1:0)})();
