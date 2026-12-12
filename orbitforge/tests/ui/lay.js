// Guarda de layout: em vários tamanhos, botões-chave do voo/construtor ficam dentro da tela e sem rolagem horizontal.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;
for(const [W,H] of [[320,568],[360,640],[412,915],[740,340],[900,420],[800,1280],[1280,800]]){
 const p=await (await b.newContext({viewport:{width:W,height:H},isMobile:true,hasTouch:true})).newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
 await p.goto('file://'+__dirname+'/../../app/src/main/assets/www/index.html');await p.waitForTimeout(300);
 await p.evaluate(()=>{const sv=__dev.save;sv.mode='free';sv.tour=99;sv.designs.push({name:'R',parts:[{pid:'pod',x:0,y:0,stage:99},{pid:'tank_l',x:0,y:2,stage:99},{pid:'port',x:0,y:6,stage:99},{pid:'port',x:0,y:7,stage:99},{pid:'tank_l',x:0,y:8,stage:99},{pid:'rcs',x:2,y:0,stage:99}]});sv.cur=sv.designs.length-1;__dev.go('build')});await p.waitForTimeout(200);
 const chk=async(tag,sels)=>{const r=await p.evaluate(sels=>{const o=[];for(const s of sels){const el=document.querySelector(s);if(!el){o.push(s+' ausente');continue}const q=el.getBoundingClientRect();if(q.width&&(q.left<-1||q.top<-1||q.right>innerWidth+1||q.bottom>innerHeight+1))o.push(s+' fora da tela');}
  if(document.documentElement.scrollWidth>innerWidth+1)o.push('rolagem horizontal');return o},sels);if(r.length){bad++;console.log('FAIL',W+'x'+H,tag,r.join('; '))}};
 await chk('build',['[data-act=launch]']);
 const nv=await p.evaluate(()=>[...document.querySelectorAll('#nav button')].filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.textContent+' '+b.scrollWidth+'>'+b.clientWidth).join('; '));
 if(nv){bad++;console.log('FAIL abas transbordam',W+'x'+H,nv)}
 const ovb=await p.evaluate(()=>{const els=[...document.querySelectorAll('[data-act=launch],.tpanel,#binfo,.toolbar,#pal')].filter(e=>e.offsetWidth);const rs=els.map(e=>[e.id||(e.dataset.act)||e.className.split(' ').pop(),e.getBoundingClientRect()]);const out=[];for(let i=0;i<rs.length;i++)for(let j=i+1;j<rs.length;j++){const a=rs[i][1],b=rs[j][1];if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)out.push(rs[i][0]+' x '+rs[j][0]);}return out});
 if(ovb.length){bad++;console.log('FAIL sobreposição (construtor)',W+'x'+H,ovb.join('; '))}
 await p.click('[data-act=launch]');await p.waitForTimeout(700);
 await chk('flight',['#bstage','#bmore']);
 const hov=await p.evaluate(()=>{const h=document.querySelector('.hud');return h&&h.scrollWidth>h.clientWidth+1?h.scrollWidth+'>'+h.clientWidth:''});
 if(hov){bad++;console.log('FAIL HUD transborda',W+'x'+H,hov)}
 const ov=await p.evaluate(()=>{const sels=['#bdock','#rcsp','#dial','[data-act=tcut]','[data-act=tmax]','#bstage','.rotpan','#thr'];const rs=sels.map(s=>{const el=document.querySelector(s);if(!el||!el.offsetWidth)return null;const r=el.getBoundingClientRect();return [s,r]}).filter(Boolean);const out=[];for(let i=0;i<rs.length;i++)for(let j=i+1;j<rs.length;j++){const a=rs[i][1],b=rs[j][1];if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)out.push(rs[i][0]+' x '+rs[j][0]);}return out});
 if(ov.length){bad++;console.log('FAIL sobreposição',W+'x'+H,ov.join('; '))}
 await p.evaluate(()=>{__dev.F.map=true});await p.waitForTimeout(500);
 const ov2=await p.evaluate(()=>{const sels=['.mapbar','#bstage','[data-act=tcut]','[data-act=tmax]','#thr','#ctl','.rotpan'];const rs=sels.map(s=>{const el=document.querySelector(s);if(!el||!el.offsetWidth)return null;return [s,el.getBoundingClientRect()]}).filter(Boolean);const out=[];for(let i=0;i<rs.length;i++)for(let j=i+1;j<rs.length;j++){const a=rs[i][1],b=rs[j][1];if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)out.push(rs[i][0]+' x '+rs[j][0]);}return out});
 if(ov2.length){bad++;console.log('FAIL sobreposição (mapa)',W+'x'+H,ov2.join('; '))}
 await p.evaluate(()=>__dev.act('node',document.body));await p.waitForTimeout(400);
 const ov3=await p.evaluate(()=>{const sels=['.nodepan','.mapbar','#bstage','[data-act=tcut]','[data-act=tmax]','#thr','#ctl'];const rs=sels.map(s=>{const el=document.querySelector(s);if(!el||!el.offsetWidth)return null;return [s,el.getBoundingClientRect()]}).filter(Boolean);const out=[];for(let i=0;i<rs.length;i++)for(let j=i+1;j<rs.length;j++){const a=rs[i][1],b=rs[j][1];if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)out.push(rs[i][0]+' x '+rs[j][0]);}return out});
 if(ov3.length){bad++;console.log('FAIL sobreposição (nó de manobra)',W+'x'+H,ov3.join('; '))}
 if(e.length){bad++;console.log('FAIL pageerror',W,H,e[0])}
 await p.close();}
await b.close();console.log(bad?'FALHOU':'OK lay');process.exit(bad?1:0)})();
