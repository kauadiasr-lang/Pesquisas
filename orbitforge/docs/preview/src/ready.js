function paintBG(el,kind){const w=360,h=700,d=2;el.width=w*d;el.height=h*d;const c=el.getContext('2d');c.scale(d,d);
 const rng=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})();
 const stars=n=>{for(let i=0;i<n;i++){c.fillStyle='rgba(255,255,255,'+(.2+rng()*.6)+')';c.fillRect(rng()*w,rng()*h*.8,rng()<.1?2:1,1.2)}};
 const sky=(a,b)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,w,h)};
 const D=window.OFData,G=window.OFGfx;
 const stack=(ids,S,cx,cy,rot)=>{const defs=ids.map(id=>D.parts.find(p=>p.id===id));let tot=0;defs.forEach(d=>tot+=d.h);c.save();c.translate(cx,cy);if(rot)c.rotate(rot);let y=-tot*S/2;defs.forEach(d=>{c.save();c.translate(-d.w*S/2,y+d.h*S);c.scale(S,-S);G.drawPart(c,d,d.w,d.h,{});c.restore();y+=d.h*S});c.restore()};
 if(kind==='stars'){sky('#080b11','#111922');stars(70)}
 if(kind==='menu'){sky('#04060a','#0b1220');stars(110);const cx=190,cy=470,R=250;
  const rg=c.createRadialGradient(cx,cy,R*.9,cx,cy,R*1.1);rg.addColorStop(0,'rgba(126,200,255,.32)');rg.addColorStop(1,'rgba(126,200,255,0)');c.fillStyle=rg;c.beginPath();c.arc(cx,cy,R*1.1,0,7);c.fill();
  const pg=c.createRadialGradient(cx-70,cy-90,10,cx,cy,R);pg.addColorStop(0,'#3b6e8f');pg.addColorStop(.55,'#1d4258');pg.addColorStop(1,'#071624');c.fillStyle=pg;c.beginPath();c.arc(cx,cy,R,0,7);c.fill();
  c.save();c.beginPath();c.arc(cx,cy,R,0,7);c.clip();for(let i=0;i<14;i++){c.fillStyle='rgba(95,140,90,'+(.18+rng()*.2)+')';c.beginPath();c.ellipse(cx-150+rng()*300,cy-200+rng()*120,20+rng()*50,8+rng()*18,rng(),0,7);c.fill()}c.restore();
  stack(['pod','tank_l','tank_l','eng_hawk'],14,290,330,.3)}
 if(kind==='fly1'||kind==='fly2'){sky('#010208','#0a0d14');stars(80);c.fillStyle='#51514f';c.beginPath();c.moveTo(0,560);for(let x=0;x<=w;x+=12)c.lineTo(x,540+Math.sin(x*.03)*10+Math.sin(x*.09)*4);c.lineTo(w,h);c.lineTo(0,h);c.fill();
  stack(['probe','tank_slim','eng_spark'],16,180,kind==='fly1'?330:380);if(kind==='fly2'){c.fillStyle='rgba(0,0,0,.25)';c.fillRect(0,0,w,h)}}}
const LINKS=[['eng_rock','drill','Mastiga-Pedra ↔ Perfurador de regolito','O motor do Joaquim queima pedra. O perfurador enche o funil: fora da Terra, você abastece o motor alienígena com o que a Luna dá.'],
 ['tank_pump','isru','Tanque-Bomba ↔ Refinaria ISRU','A refinaria converte gelo em combustível; o Tanque-Bomba o recebe 3× mais rápido com a nave pousada. Base reabastecedora de verdade.'],
 ['solar_beam','rail','Raio-de-Cristal ↔ Lançador eletromagnético','O painel de cristal alimenta o lançador por feixe: refinaria e lançador funcionam na noite lunar sem bateria pesada.'],
 ['claw','winch','Garra de Pedra ↔ Guincho com cabo','O guincho puxa, a garra agarra. Juntos capturam cápsulas de retorno e movem módulos para montar bases.'],
 ['ant_w','ant_l','Antena Sussurro ↔ Antena-espelho de cratera','Sussurro é passiva (4.000 km). A antena-espelho numa cratera amplia o sinal para o lado oculto da Luna: acaba o “sem enlace”.'],
 ['probe_cyc','leg_anchor','Ciclope + Pata-Âncora ↔ Pouso em cratera','O Ciclope enxerga o terreno; a Pata-Âncora trava em encosta íngreme. Habilita contratos raros em bordas de cratera.']];
function real(el,id){const D=window.OFData,G=window.OFGfx,d=D.parts.find(p=>p.id===id);const S=Math.min(64/d.w,78/d.h,24);el.width=152;el.height=184;const c=el.getContext('2d');c.scale(2,2);c.translate(38-d.w*S/2,46+d.h*S/2);c.scale(S,-S);G.drawPart(c,d,d.w,d.h,{})}
function ready(){
 paintBG(document.getElementById('cMenu'),'menu');paintBG(document.getElementById('cNot1'),'stars');paintBG(document.getElementById('cNot2'),'stars');paintBG(document.getElementById('cFly1'),'fly1');paintBG(document.getElementById('cFly2'),'fly2');
 for(const[id,bid]of[['cBody1','terra'],['cBody2','luna']]){const el=document.getElementById(id);const c=cv(el,70,70);const cx=35,cy=35,R=31;const bd=window.OFData.bodies.find(q=>q.id===bid);const tex=window.OFGfx.planetTex(bd);
  if(bid==='terra'){const ag=c.createRadialGradient(cx,cy,R*.9,cx,cy,R+4);ag.addColorStop(0,'rgba(126,200,255,.45)');ag.addColorStop(1,'rgba(126,200,255,0)');c.fillStyle=ag;c.beginPath();c.arc(cx,cy,R+4,0,7);c.fill()}
  c.save();c.beginPath();c.arc(cx,cy,R,0,7);c.clip();if(tex)c.drawImage(tex,cx-R,cy-R,2*R,2*R);else{c.fillStyle='#667';c.fillRect(0,0,70,70)}
  const sh=c.createRadialGradient(cx-R*.45,cy-R*.5,R*.1,cx,cy,R*1.05);sh.addColorStop(0,'rgba(255,255,255,.14)');sh.addColorStop(.5,'rgba(0,0,0,0)');sh.addColorStop(1,'rgba(0,0,0,.62)');c.fillStyle=sh;c.fillRect(0,0,70,70);c.restore();
  c.strokeStyle='rgba(10,14,22,.9)';c.lineWidth=1;c.beginPath();c.arc(cx,cy,R,0,7);c.stroke()}
 const box=document.getElementById('lk');
 LINKS.forEach(l=>{const d=document.createElement('div');d.className='lnk';d.innerHTML='<div class="pr"><canvas class="a"></canvas><span class="pl">+</span><canvas class="n"></canvas></div><h3>'+l[2]+'</h3><p>'+l[3]+'</p>';box.appendChild(d);
  const ca=d.querySelector('.a'),cn=d.querySelector('.n');real(ca,l[0]);ca.style.cssText='width:76px;height:92px';cn.style.cssText='width:76px;height:92px';
  if(CONCEPT[l[1]]){cn.width=152;cn.height=184;const c=cn.getContext('2d');c.scale(152/96*1,152/96*1);c.lineJoin='round';c.lineCap='round';c.translate(0,-3);CONCEPT[l[1]](c,.7)}else real(cn,l[1])})}
