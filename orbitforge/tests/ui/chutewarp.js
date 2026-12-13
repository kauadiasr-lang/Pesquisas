// Com o paraquedas aberto (e sem empuxo) o tempo pode ser acelerado até ×100; chega ao solo inteira; sem paraquedas o limite antigo (×5) continua.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;const chk=(c,m)=>{if(!c){console.log('FAIL chutewarp:',m);bad++}};
const p=await (await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={};s.guide=99;s.cur=1;__dev.go('build')});await p.waitForTimeout(300);
await p.click('[data-act=launch]');await p.waitForTimeout(500);
const until=async(fn,arg,what,t)=>{try{await p.waitForFunction(fn,arg,{timeout:t||30000,polling:50});return true}catch(e){chk(false,'condição não atingida: '+what);return false}};
await until(()=>__dev.F&&__dev.F.w&&__dev.F.w.active&&__dev.F.stp&&__dev.F.stp.frames>2,null,'voo iniciado');
await p.evaluate(()=>{document.querySelectorAll('.overlay').forEach(m=>m.remove());const F=__dev.F;F.paused=false;const w=F.w,v=w.active,B=w.bodies[v.body],r=B.radius+3500;
  v.landed=false;v.age=10;v.x=0;v.y=r;v.vx=0;v.vy=-40;v.angVel=0;v.ang=0;v.throttle=0;v.sas='hold';
  const ch=v.parts.filter(q=>q.def.type==='chute');window.__nch=ch.length;for(const q of ch){q.deployed=true;q.depT=w.t-20;q.infl=1}
  window.__lv=__dev.cfg.settings.warp;F.warpI=window.__lv.indexOf(100);window.__t0=w.t;window.__r0=performance.now()});
chk(await p.evaluate(()=>window.__nch)>0,'o projeto de teste precisa ter paraquedas');
const LV=await p.evaluate(()=>__dev.cfg.settings.warp),I100=LV.indexOf(100),I5=LV.indexOf(5);
// 1) acelera de verdade enquanto desce de paraquedas
await p.waitForTimeout(1500);
const m1=await p.evaluate(()=>({wi:__dev.F.warpI,alive:!__dev.F.w.active.dead,landed:!!__dev.F.w.active.landed,dt:__dev.F.w.t-window.__t0,real:(performance.now()-window.__r0)/1000}));
chk(m1.landed||m1.wi===I100,'o warp ×100 deve ser mantido com o paraquedas aberto (índice '+m1.wi+')');
chk(m1.dt/m1.real>8,'o tempo simulado deveria correr bem mais rápido que o real com o paraquedas aberto: '+(m1.dt/m1.real).toFixed(1)+'×');
// 2) pousa inteira e o warp volta
await until(()=>__dev.F.w.active.landed||__dev.F.w.active.dead,null,'tocou o solo',40000);
const m2=await p.evaluate(()=>({dead:!!__dev.F.w.active.dead,reason:__dev.F.w.active.reason||'',landed:!!__dev.F.w.active.landed,wi:__dev.F.warpI,sp:(()=>{const w=__dev.F.w,v=w.active,om=w.bodies[v.body].omega||0;return Math.hypot(v.vx+om*v.y,v.vy-om*v.x)})()}));
chk(!m2.dead,'a nave não pode se destruir ao pousar acelerada: '+m2.reason);chk(m2.landed,'deveria ter pousado');
chk(await p.evaluate(()=>__dev.F.w.active.parts.filter(q=>q.def.type==='chute').every(q=>!q.deployed)),'ao pousar, o paraquedas deve fechar (deployed=false)');
await p.waitForTimeout(400);const wi=await p.evaluate(()=>__dev.F.warpI);chk(wi<=I5,'após pousar o warp deve voltar a ≤×5 (índice '+wi+')');
// 3) sem paraquedas aberto, warp alto continua proibido perto do solo
await p.evaluate(()=>{const F=__dev.F,w=F.w,v=w.active,B=w.bodies[v.body];v.landed=false;v.age=10;v.dead=false;v.x=0;v.y=B.radius+3500;v.vx=0;v.vy=-40;v.throttle=0;for(const q of v.parts)if(q.def.type==='chute'){q.deployed=false;q.infl=0}F.warpI=__dev.cfg.settings.warp.indexOf(100)});
await p.waitForTimeout(500);const wj=await p.evaluate(()=>__dev.F.warpI);chk(wj<=I5,'sem paraquedas aberto o warp alto deve ser recusado (índice '+wj+')');
chk(!er.length,'pageerror '+er.join('|'));
console.log('medido: tempo simulado '+(m1.dt/m1.real).toFixed(0)+'x o real; velocidade relativa ao solo ao pousar '+m2.sp.toFixed(2)+' m/s');console.log(bad?'FAIL chutewarp':'OK   chutewarp');await b.close();process.exit(bad?1:0)})();
