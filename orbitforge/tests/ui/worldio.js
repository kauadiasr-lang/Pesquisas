// Exportar/importar mundos (0.32.31): o mundo exportado volta como mundo NOVO com progresso e naves nas mesmas posições; texto inválido não cria nada;
// mundo com script pergunta antes (padrão: script desligado); limite de 12 mundos; mundo de teste superlotado abre com 40 naves vivas;
// acima do limite de naves só destroço some (antes apagava a nave mais antiga do jogador, mesmo uma estação).
const {chromium}=require('playwright');
const URL='file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0&guide=0&menu=1';
(async()=>{const b=await chromium.launch();let bad=0;const er=[];const chk=(c,m)=>{if(!c){console.log('FAIL worldio:',m);bad++}};
const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'pt-BR'});const p=await ctx.newPage();p.on('pageerror',e=>er.push(e.message));
await p.goto(URL);await p.waitForTimeout(500);
const W=()=>p.evaluate(()=>OFWorlds.list().map(w=>({id:w.id,name:w.name})));
// 1) voo em órbita no Mundo 1, salvo
await p.click('[data-m=continue]');await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.guide=99;__dev.go('flight')});await p.waitForTimeout(500);
const pos=await p.evaluate(()=>{const F=__dev.F,v=F.w.active,B=F.w.bodies[v.body],rr=B.radius+250000;v.landed=false;v.x=rr;v.y=0;v.vx=0;v.vy=Math.sqrt(B.mu/rr);document.querySelector('#nav [data-go=menu],[data-go=menu]').click();const o=JSON.parse(localStorage.getItem(OFWorlds.flightKeyFor(OFWorlds.active().id)));const ww=JSON.parse(o.w);const a=ww.vessels.find(q=>q.id===ww.activeId);return{x:a.x,y:a.y,vy:a.vy,n:ww.vessels.length}});
await p.waitForTimeout(300);
const txt=await p.evaluate(()=>OFWorlds.exportWorld(OFWorlds.active().id));const dn=await p.evaluate(()=>JSON.parse(localStorage.getItem(OFWorlds.keyFor(OFWorlds.active().id))).designs.map(d=>d.name).join('|'));
chk(txt&&/orbitforgeWorld/.test(txt),'exportar não gerou texto');
// 2) importar pela tela
const before=(await W()).length;
await p.evaluate(()=>{if(window.OFMenu)OFMenu.show('main')});await p.click('[data-m=worlds]');await p.click('[data-m=imp]');await p.fill('#mn-imp',txt);await p.click('[data-m=impok]');await p.waitForTimeout(300);
const ws=await W();chk(ws.length===before+1,'importar não criou mundo novo ('+before+' → '+ws.length+')');
const nw=ws[ws.length-1];
const back=await p.evaluate(id=>{const s=JSON.parse(localStorage.getItem(OFWorlds.keyFor(id))||'null'),o=JSON.parse(localStorage.getItem(OFWorlds.flightKeyFor(id))||'null');if(!s||!o)return null;const ww=JSON.parse(o.w),a=ww.vessels.find(q=>q.id===ww.activeId);return{name:s.designs.map(d=>d.name).join('|'),x:a.x,y:a.y,vy:a.vy,n:ww.vessels.length}},nw.id);
chk(back&&back.name===dn&&dn.length>0,'projetos não vieram juntos: '+JSON.stringify([dn,back&&back.name]));
chk(back&&Math.abs(back.x-pos.x)<1e-6&&Math.abs(back.y-pos.y)<1e-6&&Math.abs(back.vy-pos.vy)<1e-9&&back.n===pos.n,'naves não vieram nas mesmas posições: '+JSON.stringify([pos,back]));
// 3) texto inválido não cria nada
const n3=(await W()).length;await p.click('[data-m=imp]');await p.fill('#mn-imp','{"isso":"não é um mundo"}');await p.click('[data-m=impok]');await p.waitForTimeout(200);
chk((await W()).length===n3,'texto inválido criou mundo');
await p.fill('#mn-imp',txt.slice(0,txt.length/2));await p.click('[data-m=impok]');await p.waitForTimeout(200);chk((await W()).length===n3,'texto cortado criou mundo');
// 4) mundo com script: pergunta e desliga por padrão
const t4=await p.evaluate(t=>{const o=JSON.parse(t);o.save.mods=[{id:'mx',name:'Mod com script',enabled:true,script:'window.__x=1'}];o.name='Com script';return JSON.stringify(o)},txt);
await p.fill('#mn-imp',t4);await p.click('[data-m=impok]');await p.waitForTimeout(200);
const askd=await p.$('[data-m=pendoff]');chk(!!askd,'mundo com script importou sem perguntar');
if(askd){await askd.click();await p.waitForTimeout(200);const r=await p.evaluate(()=>{const w=OFWorlds.list().find(q=>q.name==='Com script');if(!w)return null;const s=JSON.parse(localStorage.getItem(OFWorlds.keyFor(w.id)));return s.mods[0]},);chk(r&&r.scriptOff===true&&r.enabled!==false,'script do mundo importado deveria vir desligado: '+JSON.stringify(r))}
// 5) mundo de teste superlotado
await p.click('[data-m=imp]');await p.click('[data-m=crowd]');await p.waitForTimeout(300);
const cw=(await W()).find(w=>/superlotado/.test(w.name));chk(!!cw,'mundo de teste não foi criado');
// 6) limite de 12 mundos
await p.evaluate(()=>{for(let i=0;i<12;i++)OFWorlds.create({name:'X'+i,mode:'career'})});const n6=(await W()).length;chk(n6===12,'limite de 12 mundos não segurou: '+n6);
await p.click('[data-m=main]').catch(()=>{});await p.evaluate(()=>OFMenu.show('worlds'));await p.click('[data-m=imp]');await p.fill('#mn-imp',txt);await p.click('[data-m=impok]');await p.waitForTimeout(200);chk((await W()).length===12,'importou acima do limite');
// 7) abrir o superlotado: 40 naves vivas e rodando
if(cw){await p.evaluate(()=>OFMenu.show('worlds'));await Promise.all([p.waitForNavigation(),p.click(`[data-m=open][data-id="${cw.id}"]`)]);await p.waitForTimeout(500);
 await p.evaluate(()=>__dev.go('flight'));await p.waitForTimeout(500);await p.evaluate(()=>{document.querySelectorAll('.overlay').forEach(o=>o.remove());__dev.F.paused=false});await p.waitForTimeout(2000);
 const r=await p.evaluate(()=>{const F=__dev.F;return{n:F.w.vessels.length,alive:F.w.vessels.filter(v=>!v.dead).length,landed:F.w.vessels.filter(v=>v.landed).length}});
 chk(r.alive===40&&r.n===40,'superlotado deveria manter 40 naves vivas: '+JSON.stringify(r));chk(r.landed>=6,'naves da plataforma saíram do chão: '+JSON.stringify(r));
 // 8) limite de naves: soltar destroço acima do limite apaga destroço, nunca nave do jogador
 const r8=await p.evaluate(()=>{const F=__dev.F,w=F.w,Sim=__dev.Sim;const ids=new Set(w.vessels.map(v=>v.id));   const deb=w.vessels.find(v=>v!==w.active&&!v.landed);const clone=Object.assign(Object.create(Object.getPrototypeOf(deb)),deb,{id:9999,debris:true,parts:deb.parts.slice()});w.vessels.push(clone);
   F.paused=false;return new Promise(res=>setTimeout(()=>{const now=new Set(w.vessels.map(v=>v.id));let lost=0;for(const id of ids)if(!now.has(id))lost++;res({lost,deb:now.has(9999),n:w.vessels.length})},600))});
 chk(r8.lost===0,'acima do limite apagou '+r8.lost+' nave(s) do jogador');chk(!r8.deb,'destroço acima do limite não foi removido: '+JSON.stringify(r8));
}
chk(!er.length,'erros de página: '+er.slice(0,3).join(' | '));
await b.close();if(bad){console.log('worldio: '+bad+' falha(s)');process.exit(1)}console.log('worldio: OK');})();
