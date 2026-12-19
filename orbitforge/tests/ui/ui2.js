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
const hb=await p.evaluate(()=>[...document.querySelectorAll('#main .hub-con .hkey')].map(e=>e.getBoundingClientRect().height));
chk(hb.length>=4&&hb.every(h=>h>=48),'teclas do console pequenas ou faltando: '+JSON.stringify(hb));
chk(await p.evaluate(()=>{const c=document.querySelector('#hubc');if(!c)return false;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4000)if(d[i])n++;return n>50}),'cena do centro espacial vazia');
// tripulação com entrada própria
await p.tap('#main [data-act=hubcrew]');await p.waitForTimeout(400);chk(await vis('#crew-ui'),'tripulação não abriu pelo centro espacial');
await p.tap('#crew-ui .cw-x');await p.waitForTimeout(200);chk(!(await vis('#crew-ui')),'tripulação não fechou');
// missões com barra de volta
await p.tap('#main .hkey[data-go=missions]');await p.waitForTimeout(400);chk(await vis('.u2hd'),'missões sem barra de volta');
await p.tap('.u2hd [data-go=hub]');await p.waitForTimeout(300);chk(await p.evaluate(()=>__dev.ui.screen==='hub'),'‹ não voltou ao centro espacial');
// montador: um foguete aberto + Salvos
await p.tap('#main .hkey[data-go=build]');await p.waitForTimeout(500);
chk(await vis('[data-act=dlist]')&&await vis('[data-act=launch]'),'montador sem Salvos ou sem Lançar');
const n0=await p.evaluate(()=>__dev.save.designs.length);
await p.tap('[data-act=dlist]');await p.waitForTimeout(300);
chk(await p.evaluate(n=>document.querySelectorAll('.u2list .item').length===n,n0),'lista Salvos não mostra todos os foguetes');
await p.tap('.u2list .item:nth-child(2) [data-act=dopen]');await p.waitForTimeout(300);
chk(await p.evaluate(()=>__dev.save.cur===1&&!document.querySelector('.overlay')),'Abrir não trocou de foguete');
await p.tap('[data-act=dnew]');await p.waitForTimeout(300);
chk(await p.evaluate(n=>__dev.save.designs.length===n+1&&__dev.save.cur===n,n0),'Novo não criou um foguete');
chk(await p.evaluate(()=>/Salvos/.test((document.querySelector('#toast')||document.body).textContent)),'Novo sem aviso de que o anterior ficou salvo');
// ferramentas de peça só com seleção; arrastar da paleta com o dedo
await p.tap('[data-act=dlist]');await p.waitForTimeout(300);await p.tap('.u2list .item:nth-child(1) [data-act=dopen]');await p.waitForTimeout(500);
await p.evaluate(()=>{__dev.ui.sel=-1;__dev.ui.tool=null;__dev.go('build')});await p.waitForTimeout(500);
chk(!(await vis('[data-act=dup]'))&&!(await vis('[data-act=nu]'))&&!(await vis('[data-act=pdel]')),'Duplicar/setas/Remover visíveis sem seleção');
chk(await vis('[data-act=undo]')&&await vis('[data-act=mirror]'),'Desfazer/Espelho sumiram sem seleção');
{ const ok=await p.evaluate(()=>{const B=__dev.B,d=__dev.save.designs[__dev.save.cur];const q=d.parts[0];return !!q}); chk(ok,'foguete aberto vazio');
  const cb=await p.locator('#bc').boundingBox(); const bx=await p.evaluate(()=>{const B=__dev.B,d=__dev.save.designs[__dev.save.cur],q=d.parts[d.parts.length-1],r=Math.min(devicePixelRatio,1.5);return [(B.ox/r)+(q.x+0.5)*B.cell,(B.oy/r)-(q.y+0.5)*B.cell]});
  await p.tap('#bc',{position:{x:bx[0],y:bx[1]}});await p.waitForTimeout(200);
  chk(await vis('[data-act=dup]')&&await vis('[data-act=nu]')&&await vis('[data-act=pdel]'),'ferramentas de peça não aparecem com seleção (sel='+await p.evaluate(()=>__dev.ui.sel)+')');
  // o foguete começa dentro da área livre (entre a leitura e a paleta)
  const fr=await p.evaluate(()=>{const B=__dev.B,r=Math.min(devicePixelRatio,1.5),d=__dev.save.designs[__dev.save.cur];let top=0;for(const q of d.parts){const P=__dev.cfg.parts.find(x=>x.id===q.pid);if(P)top=Math.max(top,q.y+((q.rot||0)&1?P.w:P.h));}const c=document.getElementById('bc').getBoundingClientRect();return{g:B.oy/r+c.top,t:B.oy/r-top*B.cell+c.top,pal:document.getElementById('pal').getBoundingClientRect().top,rd:document.getElementById('u2read').getBoundingClientRect().bottom}});
  chk(fr.g<=fr.pal&&fr.t>=fr.rd-2,'foguete fora da área livre: '+JSON.stringify(fr));
  const n1=await p.evaluate(()=>__dev.save.designs[__dev.save.cur].parts.length), it=await p.locator('.pitem').nth(1).boundingBox();
  const cdp=await ctx.newCDPSession(p),T=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  await p.evaluate(()=>{window._fh=null;const f=()=>{const e=document.querySelector('.pdrag');if(e){const r=e.getBoundingClientRect();window._fh=[Math.max(r.width,(_fh||[0])[0]),Math.max(r.height,(_fh||[0,0])[1])];}if(!window._fstop)requestAnimationFrame(f);};window._fstop=false;requestAnimationFrame(f);});
  const x=it.x+it.width/2,y=it.y+it.height/2;await T('touchStart',x,y);for(let i=1;i<=20;i++){await T('touchMove',x-i*3,y-i*22);await p.waitForTimeout(16);}await T('touchEnd');await p.waitForTimeout(300);
  { const fh=await p.evaluate(()=>{window._fstop=true;return window._fh}); chk(fh&&fh[0]<=110&&fh[1]<=160,'peça arrastada da paleta esticada ou sumida: '+JSON.stringify(fh)); } // o canvas pegava height:100% da regra global
  chk(await p.evaluate(n=>__dev.save.designs[__dev.save.cur].parts.length>n,n1),'arrastar da paleta com o dedo não colocou a peça'); }
// inverter: aleta sozinha troca o lado (fa); grupo vira como espelho (posições trocam)
{ const r=await p.evaluate(()=>{const d=__dev.save.designs[__dev.save.cur];d.parts.push({pid:'fin',x:3,y:2,stage:99},{pid:'tank_s',x:20,y:0,stage:99},{pid:'tank_s',x:22,y:0,stage:99},{pid:'fin',x:24,y:0,stage:99});const n=d.parts.length;
    __dev.ui.multi=false;__dev.ui.sel=n-4;__dev.act('flipx',{dataset:{}});const fa=d.parts[n-4].fa===1;
    __dev.ui.multi=true;__dev.ui.ms=[n-3,n-2,n-1];__dev.act('flipx',{dataset:{}});const xs=[n-3,n-2,n-1].map(i=>d.parts[i].x);__dev.ui.multi=false;__dev.ui.ms=[];
    d.parts.splice(n-4,4);return {fa,xs}});
  chk(r.fa,'inverter a aleta não trocou o lado'); chk(JSON.stringify(r.xs)==='[23,21,20]','grupo não virou como espelho: '+JSON.stringify(r.xs)); }
const why=await p.evaluate(()=>{const b=document.querySelector('.toolbar [data-go=hub]');if(!b)return 'sem botão';const r=b.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return 'tela='+__dev.ui.screen+' no ponto='+(e?e.tagName+'.'+e.className+'#'+e.id:'nada')+' overlay='+!!document.querySelector('.overlay')+' popm='+!!document.querySelector('.popm')+' pdrag='+!!document.querySelector('.pdrag')});
await p.tap('.toolbar [data-go=hub]');await p.waitForTimeout(300);chk(await p.evaluate(()=>__dev.ui.screen==='hub'),'☰ do montador não voltou ao centro espacial ('+why+')');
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
