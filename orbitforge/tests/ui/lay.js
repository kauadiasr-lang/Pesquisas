// Guarda de layout: em vários tamanhos, botões-chave do voo/construtor ficam dentro da tela e sem rolagem horizontal.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;
for(const [W,H] of [[360,640],[412,915],[740,340],[900,420],[800,1280],[1280,800]]){
 const p=await (await b.newContext({viewport:{width:W,height:H},isMobile:true,hasTouch:true})).newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
 await p.goto('file://'+__dirname+'/../../app/src/main/assets/www/index.html');await p.waitForTimeout(300);
 await p.evaluate(()=>{__dev.save.mode='free';__dev.save.tour=99;__dev.go('build')});await p.waitForTimeout(200);
 const chk=async(tag,sels)=>{const r=await p.evaluate(sels=>{const o=[];for(const s of sels){const el=document.querySelector(s);if(!el){o.push(s+' ausente');continue}const q=el.getBoundingClientRect();if(q.width&&(q.left<-1||q.top<-1||q.right>innerWidth+1||q.bottom>innerHeight+1))o.push(s+' fora da tela');}
  if(document.documentElement.scrollWidth>innerWidth+1)o.push('rolagem horizontal');return o},sels);if(r.length){bad++;console.log('FAIL',W+'x'+H,tag,r.join('; '))}};
 await chk('build',['[data-act=launch]']);
 await p.click('[data-act=launch]');await p.waitForTimeout(700);
 await chk('flight',['#bstage','#bmore']);
 if(e.length){bad++;console.log('FAIL pageerror',W,H,e[0])}
 await p.close();}
await b.close();console.log(bad?'FALHOU':'OK lay');process.exit(bad?1:0)})();
