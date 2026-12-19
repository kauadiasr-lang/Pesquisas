// 0.35.0 (teste): interface nova, opcional (Pausa → Interface nova). Centro espacial sem abas, tripulação com entrada
// própria, montador com um foguete aberto e lista "Salvos", luz lateral nas peças. Desligada, nada muda.
const {chromium}=require('playwright');
const URL='file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0&guide=0';
(async()=>{const b=await chromium.launch();let bad=0;const er=[];const chk=(c,m)=>{if(!c){console.log('FAIL ui2:',m);bad++}};
const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'pt-BR'});
await ctx.addInitScript(()=>{try{localStorage.setItem('of.ui2','1')}catch(e){}});
const p=await ctx.newPage();p.on('pageerror',e=>er.push(e.message));
await p.goto(URL);await p.waitForTimeout(300);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.guide=99;__dev.go('hub')});await p.waitForTimeout(500);
const vis=s=>p.evaluate(s=>{const e=document.querySelector(s);if(!e)return false;const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return r.width>0&&r.height>0&&cs.display!=='none'&&cs.visibility!=='hidden'},s);
// centro espacial: sem abas, botões grandes, cena desenhada
chk(await p.evaluate(()=>document.body.classList.contains('ui2')),'body sem a classe ui2');
chk(!(await vis('#nav')),'abas ainda visíveis no centro espacial');
const hb=await p.evaluate(()=>[...document.querySelectorAll('#main .hub-b')].map(e=>e.getBoundingClientRect().height));
chk(hb.length>=4&&hb.every(h=>h>=48),'botões do centro espacial pequenos ou faltando: '+JSON.stringify(hb));
chk(await p.evaluate(()=>{const c=document.querySelector('#hubc');if(!c)return false;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4000)if(d[i])n++;return n>50}),'cena do centro espacial vazia');
// tripulação com entrada própria
await p.tap('#main [data-act=hubcrew]');await p.waitForTimeout(400);chk(await vis('#crew-ui'),'tripulação não abriu pelo centro espacial');
await p.tap('#crew-ui .cw-x');await p.waitForTimeout(200);chk(!(await vis('#crew-ui')),'tripulação não fechou');
// missões com barra de volta
await p.tap('#main .hub-b[data-go=missions]');await p.waitForTimeout(400);chk(await vis('.u2hd'),'missões sem barra de volta');
await p.tap('.u2hd [data-go=hub]');await p.waitForTimeout(300);chk(await p.evaluate(()=>__dev.ui.screen==='hub'),'‹ não voltou ao centro espacial');
// montador: um foguete aberto + Salvos
await p.tap('#main .hub-b[data-go=build]');await p.waitForTimeout(500);
chk(await vis('[data-act=dlist]')&&await vis('[data-act=launch]'),'montador sem Salvos ou sem Lançar');
const n0=await p.evaluate(()=>__dev.save.designs.length);
await p.tap('[data-act=dlist]');await p.waitForTimeout(300);
chk(await p.evaluate(n=>document.querySelectorAll('.u2list .item').length===n,n0),'lista Salvos não mostra todos os foguetes');
await p.tap('.u2list .item:nth-child(2) [data-act=dopen]');await p.waitForTimeout(300);
chk(await p.evaluate(()=>__dev.save.cur===1&&!document.querySelector('.overlay')),'Abrir não trocou de foguete');
await p.tap('[data-act=dnew]');await p.waitForTimeout(300);
chk(await p.evaluate(n=>__dev.save.designs.length===n+1&&__dev.save.cur===n,n0),'Novo não criou um foguete');
chk(await p.evaluate(()=>/Salvos/.test((document.querySelector('#toast')||document.body).textContent)),'Novo sem aviso de que o anterior ficou salvo');
await p.tap('.toolbar [data-go=hub]');await p.waitForTimeout(300);chk(await p.evaluate(()=>__dev.ui.screen==='hub'),'☰ do montador não voltou ao centro espacial');
// luz lateral: a borda esquerda de um tanque fica mais escura que o meio
const lt=await p.evaluate(()=>{const P=__dev.cfg.parts;const d=P.find(x=>x.id==='tank_s')||P.find(x=>x.type==='tank');if(!d)return null;
  const meas=on=>{OFGfx.setLight(on);OFGfx.clearArt();const c=document.createElement('canvas');c.width=200;c.height=200;const g=c.getContext('2d');g.translate(100,100);g.scale(60,-60);OFGfx.drawPartR(g,d,0,{});const im=g.getImageData(0,0,200,200).data;
    const col=x=>{let s=0,n=0;for(let y=0;y<200;y++){const i=(y*200+x)*4;if(im[i+3]>200){s+=im[i]+im[i+1]+im[i+2];n++}}return n?s/n:-1};let l=0;while(l<199&&col(l)<0)l++;let r=199;while(r>0&&col(r)<0)r--;return{edge:col(l+2),mid:col(Math.round(l+(r-l)*0.33))}};
  const off=meas(false),on=meas(true);OFGfx.setLight(document.body.classList.contains('ui2'));OFGfx.clearArt();return{off,on}});
chk(lt&&lt.on.edge<lt.off.edge-15&&lt.on.mid>=lt.off.mid-5,'luz lateral sem efeito: '+JSON.stringify(lt));
// desligar volta tudo
await p.evaluate(()=>__dev.act('ui2',{dataset:{}}));await p.waitForTimeout(400);
chk(await p.evaluate(()=>!document.body.classList.contains('ui2')&&__dev.ui.screen==='build'),'desligar não voltou à interface antiga');
chk(await vis('#nav'),'abas não voltaram ao desligar');
chk(!er.length,'erros: '+er.join(' | '));
await b.close();if(bad){console.log('ui2: '+bad+' falha(s)');process.exit(1)}console.log('ui2: OK')})();
