// 0.33.4: no vácuo a fumaça do motor acompanha a nave. Antes ela freava até zero no referencial inercial (arrasto do "ar" mesmo sem ar)
// e a nave, a ~7,8 km/s, deixava a fumaça km para trás: ela aparecia desalinhada do foguete.
const {chromium}=require('playwright');
const URL='file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0&guide=0';
(async()=>{const b=await chromium.launch();let bad=0;const er=[];const chk=(c,m)=>{if(!c){console.log('FAIL smokeorbit:',m);bad++}};
const p=await (await b.newContext({viewport:{width:390,height:780},isMobile:true,hasTouch:true,locale:'pt-BR'})).newPage();p.on('pageerror',e=>er.push(e.message));
await p.addInitScript(()=>{let s=11;Math.random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}});
await p.goto(URL);await p.waitForTimeout(300);await p.evaluate(()=>{const s=__dev.save;s.mode='free';s.tour=99;s.guide=99;__dev.go('flight')});await p.waitForTimeout(500);
const r=await p.evaluate(()=>{const F=__dev.F,w=F.w,v=w.active,B=w.bodies[v.body],S=__dev.Sim,X={F,w,v,Sim:S};
  const rr=B.radius+300000,sp=Math.sqrt(B.mu/rr);v.landed=false;v.x=rr;v.y=0;v.vx=0;v.vy=sp;v.ang=0;v.thrustN=1;v.throttle=1;
  for(const q of v.parts)if(q.def.type==='engine'){q.active=true;q.fuel=q.fuel||1}
  F.fx=[];let worst=0,n=0;const OG=window.OFGfx,dt=1/60;
  for(let i=0;i<180;i++){v.x+=v.vx*dt;v.y+=v.vy*dt;const a=Math.atan2(v.y,v.x);const sp2=Math.hypot(v.vx,v.vy);v.vx=-Math.sin(a)*sp2;v.vy=Math.cos(a)*sp2;v.ang=a-Math.PI/2*0;OG.emit(X,dt,1);OG.fxUpdate(X,dt,false);
    if(i>60)for(const q of F.fx)if(q.k==='smoke'&&q.life>0){worst=Math.max(worst,Math.hypot(q.x-v.x,q.y-v.y));n++}}
  return{worst,n}});
chk(r.n>0,'sem fumaça medida');
chk(r.worst<400,'fumaça a '+Math.round(r.worst)+' m da nave em órbita (esperado < 400 m)');
chk(er.length===0,'erros de página: '+er.join('|'));
await b.close();if(bad){console.log('smokeorbit: '+bad+' falha(s)');process.exit(1)}console.log('smokeorbit: OK ('+Math.round(r.worst)+' m)')})();
