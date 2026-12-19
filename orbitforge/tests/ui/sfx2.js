// Sons dos efeitos novos (0.32.40): paraquedas abrindo, pernas (atuador), painéis (servo), carenagem (estouro),
// rugido do plasma na reentrada (loop que cresce com o brilho) e encaixe de peça no construtor.
// Antes: paraquedas, pernas automáticas e reentrada mudos; pernas e painéis com o clique de botão; carenagem com o som de estágio.
const {chromium}=require('playwright');const path=require('path');
const URL='file://'+path.resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0&guide=0';
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});let bad=0;const ck=(o,m)=>{if(!o){bad++;console.log('FAIL sfx2: '+m)}};
const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto(URL);await p.waitForTimeout(300);await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.hints={};s.guide=99});
await p.mouse.click(5,400);await p.waitForTimeout(1800);
// 1) gravações novas decodificadas e cada efeito toca a sua (não o clique nem o som de estágio)
const NEW={chute:['chute','chute2'],legs:['legs','legs2'],solar:['solar','solar2'],fairing:['fairing'],snap:['snap','snap2']};
const d=await p.evaluate(()=>OFAudio.debug());
for(const k of ['chute','chute2','legs','legs2','solar','solar2','fairing','plasma','snap','snap2'])ck(d.bufs&&d.bufs.includes(k),'gravação "'+k+'" decodificada: '+JSON.stringify(d.bufs));
ck(d.plasmaLoop,'loop do plasma ligado');
for(const [n,ok] of Object.entries(NEW)){const r=await p.evaluate(n=>{OFAudio.sfx(n);return OFAudio.debug().played},n);ck(ok.includes(r),'sfx("'+n+'") tocou "'+r+'" (esperado '+ok.join('/')+')')}
// 2) construtor: arrastar uma peça até o foguete encaixa com som próprio
await p.evaluate(()=>{__dev.go('build');window.__s=[];const o=OFAudio.sfx;OFAudio.sfx=n=>{window.__s.push(n);return o(n)}});await p.waitForTimeout(500);
const it=await p.evaluate(()=>{const e=document.querySelector('.pitem[data-part="tank_s"]');e.scrollIntoView({inline:'center'});const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,n:__dev.save.designs[__dev.save.cur].parts.length}});
await p.mouse.click(it.x,it.y);await p.waitForTimeout(200);await p.mouse.move(200,230);await p.mouse.down();for(let k=1;k<=10;k++){await p.mouse.move(200,230-k*3);await p.waitForTimeout(20)}await p.mouse.up();await p.waitForTimeout(300);
const bd=await p.evaluate(()=>({n:__dev.save.designs[__dev.save.cur].parts.length,s:window.__s}));
ck(bd.n===it.n+1&&bd.s.includes('snap'),'peça encaixada no construtor toca "snap": '+JSON.stringify(bd)+' antes '+it.n);
// 3) voo: painéis (servo), pernas pelo botão no ar (atuador; desde 0.33.9 não abrem sozinhas), paraquedas automático ao cair
await p.evaluate(()=>{const s=__dev.save;s.designs.push({name:'S',parts:[{pid:'chute_s',x:-0.5,y:6,stage:3},{pid:'pod',x:-1,y:4},{pid:'solar',x:1,y:4},{pid:'tank_l',x:-1,y:0},{pid:'leg',x:1,y:0},{pid:'leg',x:-2,y:0}]});s.cur=s.designs.length-1;__dev.go('flight')});
await p.waitForTimeout(900);
await p.evaluate(()=>{window.__s=[];__dev.act('a_solar',{dataset:{}})});await p.waitForTimeout(200);
ck(await p.evaluate(()=>window.__s.includes('solar')&&!window.__s.includes('click')),'botão dos painéis toca "solar": '+await p.evaluate(()=>JSON.stringify(window.__s)));
await p.evaluate(()=>{window.__s=[];const F=__dev.F,a=F.w.active,B=F.w.bodies[a.body],r=Math.hypot(a.x,a.y),k=(B.radius+__dev.Sim.groundAlt(F.w,a)+2500)/r,ux=a.x/r,uy=a.y/r;
 a.landed=false;a.x=a.x*k;a.y=a.y*k;a.vx=-ux*60-B.omega*a.y;a.vy=-uy*60+B.omega*a.x});
await p.waitForTimeout(300);await p.evaluate(()=>__dev.act('a_legs',{dataset:{}}));await p.waitForTimeout(1200);
const fl=await p.evaluate(()=>({s:window.__s,dep:__dev.F.w.active.parts.some(q=>q.deployed)}));
ck(fl.s.includes('legs'),'botão das pernas no ar toca "legs": '+JSON.stringify(fl.s));
ck(fl.dep&&fl.s.includes('chute'),'paraquedas abrindo sozinho toca "chute": '+JSON.stringify(fl));
// 4) reentrada: o rugido do plasma segue o brilho desenhado (0 parado, alto rápido no ar denso)
const h0=await p.evaluate(()=>OFAudio.debug().heat||0);
await p.evaluate(()=>{const a=__dev.F.w.active;a.T=1500});await p.waitForTimeout(120);const h1=await p.evaluate(()=>OFAudio.debug().heat||0); // casco quente caindo no ar: o mesmo brilho que acende a capa de plasma
ck(h0<0.05&&h1>0.4,'calor do plasma: devagar '+h0.toFixed(2)+', reentrada '+h1.toFixed(2));
ck(!er.length,'erros: '+er.join(' | '));
await b.close();console.log(bad?'sfx2: '+bad+' falha(s)':'sfx2: OK');process.exit(bad?1:0)})();
