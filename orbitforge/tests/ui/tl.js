// Telemetria: o voo grava amostras e o modal mostra 3 gráficos com traço; sem dados avisa em vez de quebrar.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;const ck=(ok,m)=>{if(!ok){bad++;console.log('FAIL',m)}};
const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+__dirname+'/../../app/src/main/assets/www/index.html');await p.waitForTimeout(300);
await p.evaluate(()=>{const sv=__dev.save;sv.mode='free';sv.tour=99;sv.hints={};sv.cur=0;__dev.go('build')});await p.waitForTimeout(200);
await p.evaluate(()=>document.querySelector('[data-act=launch]').click());await p.waitForTimeout(500);
await p.evaluate(()=>document.querySelector('#bstage').click());await p.waitForTimeout(6000);
await p.evaluate(()=>{document.querySelector('[data-act=pause]').click()});await p.waitForTimeout(500);
await p.evaluate(()=>{document.querySelector('[data-act=tel]').click()});await p.waitForTimeout(300);
const r=await p.evaluate(()=>{const o=[];for(let i=0;i<3;i++){const cv=document.querySelector('#tc'+i);if(!cv){o.push(null);continue}const d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let n=0;for(let k=3;k<d.length;k+=4)if(d[k]>0)n++;o.push(n)}return {o,n:__dev.F.tel.t.length,max:Math.max(...__dev.F.tel.alt)}});
ck(r.n>=4,'amostras gravadas: '+r.n);ck(r.o.every(x=>x>500),'3 gráficos desenhados '+JSON.stringify(r.o));ck(r.max>1,'altitude subiu: '+r.max);
await p.screenshot({path:'tl_modal.png'});
ck(!er.length,'sem pageerror '+er[0]);
await b.close();console.log(bad?'FALHOU':'OK tl');process.exit(bad?1:0)})();
