// Passe de interface 0.32.29: nada corta e nada se sobrepõe em 6 tamanhos de tela.
// barra do voo numa linha e dentro da tela; painel de ferramentas da montagem inteiro acima da paleta (paisagem);
// sem "-0" no painel de dados; periastro "—" pousado; tabela de análise sem corte; dica e aviso de contrato fora do painel de dados;
// rótulo "Você" do mapa fora da barra de GÁS; barra de combustível com rótulo.
const {chromium}=require('playwright');
const URL='file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0&guide=0';
const VPS=[[320,568],[360,780],[390,844],[412,915],[844,390],[780,360]];
const hit=(a,b)=>a&&b&&a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;
(async()=>{const b=await chromium.launch();let bad=0;const chk=(c,m)=>{if(!c){console.log('FAIL uifit:',m);bad++}};
for(const [W,H] of VPS){const tag=W+'x'+H,port=H>W;
  const p=await (await b.newContext({viewport:{width:W,height:H},isMobile:true,hasTouch:true,locale:'pt-BR'})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
  await p.goto(URL);await p.waitForTimeout(300);
  // voo pousado
  await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.guide=99;__dev.go('flight')});await p.waitForTimeout(500);
  let r=await p.evaluate(()=>{const R=e=>{const b=e.getBoundingClientRect();return{left:b.left,top:b.top,right:b.right,bottom:b.bottom,width:b.width,height:b.height}};const c=document.querySelector('#ctl');
    return{ctl:R(c),btns:[...c.querySelectorAll('.btn')].filter(x=>x.offsetParent).map(R),hud:document.querySelector('#hud').textContent,fuel:(document.querySelector('#fuelbar span')||{}).textContent||''}});
  chk(r.btns.every(q=>q.left>=-0.5&&q.right<=W+0.5&&q.right<=r.ctl.right+1&&q.left>=r.ctl.left-1),tag+' botão da barra do voo fora da tela/da barra');
  chk(r.btns.every(q=>q.width>=26),tag+' botão da barra do voo estreito demais');
  if(port)chk(r.ctl.height<60,tag+' barra do voo quebrou em 2 linhas ('+Math.round(r.ctl.height)+' px)');
  chk(!/(^|[^\d.])-0(\.0+)?( |m|$)/.test(r.hud),tag+' "-0" no painel de dados: '+r.hud.slice(0,120));
  chk(/PERIASTRO—|PERIASTRO\s*—/.test(r.hud.replace(/\s+/g,'')),tag+' periastro pousado deveria ser "—"');
  chk(!port||/COMB/.test(r.fuel),tag+' barra de combustível sem rótulo');
  // dica (coach) e aviso de contrato não cobrem o painel de dados
  await p.evaluate(()=>{const c=document.querySelector('#coach');if(c){c.textContent='Toque em ESTÁGIO (botão redondo) para acender o motor e decolar.';c.classList.add('show')}OFNotify.show({title:'Contrato cumprido',head:'OS Nº 0001',stamp:'PAGO'})});await p.waitForTimeout(700);
  r=await p.evaluate(()=>{const R=s=>{const e=document.querySelector(s);if(!e||getComputedStyle(e).opacity==='0')return null;const b=e.getBoundingClientRect();return b.width?{left:b.left,top:b.top,right:b.right,bottom:b.bottom}:null};return{hud:R('#hud .tl'),coach:R('#coach'),nf:R('#nf .nf-card')}});
  chk(!hit(r.hud,r.coach),tag+' dica cobre o painel de dados');chk(!hit(r.hud,r.nf),tag+' aviso de contrato cobre o painel de dados');
  // mapa em órbita: rótulo "Você" não invade a barra de GÁS
  await p.evaluate(()=>{OFNotify.clear();const F=__dev.F,v=F.w.active,B=F.w.bodies[v.body],rr=B.radius+300000;v.landed=false;v.x=rr;v.y=0;v.vx=0;v.vy=Math.sqrt(B.mu/rr);const m=document.querySelector('[data-act=map]');m&&m.click()});await p.waitForTimeout(700);
  r=await p.evaluate(()=>{const t=document.querySelector('#thr').getBoundingClientRect(),cv=document.querySelector('#fc'),k=cv.width/cv.getBoundingClientRect().width,x=cv.getContext('2d');
    // procura o texto branco do rótulo "Você" na faixa da barra de GÁS: compara a faixa com o mapa sem rótulos não é possível, então mede pixels brancos opacos (o rótulo) sobre a coluna da barra
    const d=x.getImageData(Math.floor((t.left-cv.getBoundingClientRect().left)*k),0,Math.max(1,Math.floor(t.width*k)),cv.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]>235&&d[i+1]>235&&d[i+2]>235)n++;return n});
  chk(r<40,tag+' rótulo branco do mapa sobre a barra de GÁS ('+r+' px)');
  // montagem: ferramentas visíveis (paisagem) e análise sem corte
  await p.evaluate(()=>{__dev.go('build')});await p.waitForTimeout(500);
  if(!port){r=await p.evaluate(()=>{const pal=document.querySelector('#pal').getBoundingClientRect(),tp=document.querySelector('.tpanel').getBoundingClientRect();return[...document.querySelectorAll('.tpanel .btn')].filter(x=>x.offsetParent).map(x=>{const q=x.getBoundingClientRect();return q.bottom<=Math.min(pal.top,tp.bottom)+0.5&&q.right<=Math.min(innerWidth,tp.right)+0.5})});chk(r.length>10&&r.every(Boolean),tag+' botão do painel de ferramentas escondido atrás da paleta')}
  await p.evaluate(()=>document.querySelector('[data-act=dana]').click());await p.waitForTimeout(300);
  r=await p.evaluate(()=>{const t=document.querySelector('.tbl'),bx=t.closest('.box').getBoundingClientRect(),last=[...t.querySelectorAll('th,td')].reduce((m,c)=>Math.max(m,c.getBoundingClientRect().right),0);return Math.max(t.scrollWidth-t.clientWidth,last-bx.right)});chk(r<=1,tag+' tabela de análise cortada ('+r+' px)');
  chk(!er.length,tag+' erros JS: '+er.join(' | '));await p.close();}
console.log(bad?'FAIL uifit':'OK uifit');await b.close();process.exit(bad?1:0)})()
