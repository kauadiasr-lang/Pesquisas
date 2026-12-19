/* Orbitforge — astronauta "Escafandrinho" (PROTÓTIPO visual, sem mecânica).
   Desenhado só com curvas, no estilo definido em .claude/skills/2d-art-direction.
   Só aparece se OFAstro.on for verdadeiro; não altera física, colisão nem controles. */
(function () {
'use strict';
let OL='#12151f',CREAM='#e8eaee',CREAMd='#c3c8d1',OR='#ec8a3a',ORd='#c9691f',DK='#3c3f4c',DKd='#2a2c36',GLASS='#10182a',MITR=0.095;
function dk(h,k){const n=parseInt(h.slice(1),16);const f=v=>Math.max(0,Math.round(v*(1-k)));return '#'+[f(n>>16&255),f(n>>8&255),f(n&255)].map(v=>v.toString(16).padStart(2,'0')).join('')}
function setPal(o){CREAM=o.body||'#e8eaee';CREAMd=dk(CREAM,.16);OR=o.acc||'#ec8a3a';ORd=dk(OR,.22);MITR=o.suit==='tec'?0.118:0.095}
const SPEC={pil:'#f0993f',eng:'#7fd0f0',sci:'#b78cf0'};
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=t=>t*t*(3-2*t),eo=t=>1-(1-t)*(1-t),lerp=(a,b,t)=>a+(b-a)*t;
// ---------- poses: tudo funções suaves do tempo ----------
function pose(st,t){
 const P={y:0,sx:1,sy:1,lean:0,nf:[0.13,0.045],ff:[-0.15,0.045],nh:[0.4,0.44],fh:[-0.36,0.46],ant:0,antY:0,look:0,bl:(t%3.7)<0.13,vx:0,tool:false,air:0};
 if(st==='idle'){const b=Math.sin(t*2.4);P.sy=1+0.03*b;P.sx=1-0.022*b;P.nh=[0.4,0.44+0.012*b];P.fh=[-0.36,0.46+0.012*b];P.ant=Math.sin(t*2.4-0.9)*0.05;P.antY=0.012*b;P.look=Math.sin(t*0.7)*0.4}
 if(st==='walk'){const ph=t*8.5,s=Math.sin(ph),c=Math.cos(ph);P.y=0.04*Math.abs(Math.sin(ph));P.sy=1-0.04*Math.max(0,Math.cos(ph*2));P.sx=1/P.sy;P.lean=0.1+0.02*Math.cos(ph*2);
  P.nf=[0.1+0.24*s,0.045+0.13*Math.max(0,c)];P.ff=[-0.14-0.24*s,0.045+0.13*Math.max(0,-c)];
  P.nh=[0.34-0.2*s,0.46+0.06*c];P.fh=[-0.3+0.2*s,0.46-0.06*c];P.ant=-0.1+0.06*Math.sin(ph*2-1);P.antY=0.02*Math.cos(ph*2);P.look=0.8;P.vx=1;P.hop=1}
 if(st==='jump'){const T=1.7,u=t%T;let y=0,sy=1,lg=0,arms=0;
  if(u<0.3){const k=ease(u/0.3);sy=1-0.24*k;lg=0}
  else if(u<0.42){const k=(u-0.3)/0.12;sy=lerp(0.76,1.2,eo(k));y=0.1*k;lg=0.3*k}
  else if(u<1.05){const q=(u-0.42)/0.63;y=0.1+1.0*4*q*(1-q);const vy=(1-2*q);sy=1+0.16*vy;lg=0.4+0.6*Math.sin(q*Math.PI);arms=Math.sin(q*Math.PI);P.air=1}
  else if(u<1.2){const k=(u-1.05)/0.15;sy=lerp(1.1,0.72,ease(k));y=lerp(0.06,0,k);lg=0.2*(1-k)}
  else{const k=(u-1.2)/0.5;sy=1+(0.72-1)*Math.exp(-k*5)*Math.cos(k*14)}
  P.y=y;P.sy=sy;P.sx=1/Math.sqrt(sy);
  P.nf=[0.16+0.1*lg,0.045+0.22*lg];P.ff=[-0.1-0.12*lg,0.045+0.3*lg];P.nh=[lerp(0.4,0.52,arms),lerp(0.44,1.0,arms)];P.fh=[lerp(-0.36,-0.5,arms),lerp(0.46,0.92,arms)];
  const vy=u>0.42&&u<1.05?(1-2*(u-0.42)/0.63):0;P.antY=-0.14*vy;P.ant=0.02;P.look=0;P.mood='happy'}
 if(st==='air'){P.sy=1.1;P.sx=1/Math.sqrt(1.1);P.nf=[0.14,0.26];P.ff=[-0.18,0.32];P.nh=[0.5,0.95];P.fh=[-0.48,0.9];P.antY=-0.1;P.ant=0.04;P.look=0;P.mood='happy'}
 if(st==='sample'){const s=Math.sin(t*2.6),d=Math.max(0,s);P.lean=0.28+0.12*d;P.nf=[0.26,0.045];P.ff=[-0.2,0.045];P.sy=1-0.03*d;P.sx=1/P.sy;
  P.nh=[0.52+0.1*d,0.5-0.4*d];P.fh=[-0.3,0.46];P.tool=true;P.ant=-0.08+0.03*s;P.look=1;P.mood='focus'}
 if(st==='sit'){const b=Math.sin(t*2.2);P.y=-0.02;P.sy=1+0.015*b;P.nf=[0.52,0.1];P.ff=[0.4,0.08];P.nh=[0.36,0.46];P.fh=[-0.3,0.5];P.ant=Math.sin(t*2.2-1)*0.04;P.look=0.5;P.sit=true}
 return P}
// ---------- desenho ----------
function curveLimb(c,a,b,bend,w,col){const mx=(a[0]+b[0])/2+bend[0],my=(a[1]+b[1])/2+bend[1];
 c.lineCap='round';c.lineJoin='round';c.strokeStyle=OL;c.lineWidth=w+0.09;c.beginPath();c.moveTo(a[0],a[1]);c.quadraticCurveTo(mx,my,b[0],b[1]);c.stroke();
 c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function boot(c,f,far,sit){const x=f[0]+0.045,y=f[1],k=far?0.8:1;c.save();if(sit){c.translate(x,y);c.rotate(-0.25);c.translate(-x,-y)}
 c.fillStyle=far?ORd:OR;c.strokeStyle=OL;c.lineWidth=0.045;c.beginPath();c.ellipse(x,y-0.01,0.16,0.1,0,0,TAU);c.fill();c.stroke();
 c.fillStyle=far?DKd:DK;c.beginPath();c.ellipse(x-0.005,y+0.055,0.135,0.07,0,0,TAU);c.fill();c.lineWidth=0.045;c.stroke();c.restore()}
function mitten(c,h,far){c.fillStyle=far?ORd:OR;c.strokeStyle=OL;c.lineWidth=0.045;c.beginPath();c.arc(h[0],h[1],MITR,0,TAU);c.fill();c.stroke()}
function eyes(c,cx,cy,mood,look,bl){c.save();c.fillStyle='#bfeaff';c.strokeStyle='#bfeaff';c.lineCap='round';
 const lx=look*0.022;
 for(const ex of [-0.095,0.095]){const x=cx+ex+lx,y=cy;
  if(bl||mood==='blink'){c.lineWidth=0.044;c.beginPath();c.moveTo(x-0.05,y);c.lineTo(x+0.05,y);c.stroke()}
  else if(mood==='happy'){c.lineWidth=0.04;c.beginPath();c.arc(x,y-0.012,0.058,0.3,Math.PI-0.3);c.stroke()}
  else if(mood==='scared'){c.beginPath();c.arc(x,y,0.066,0,TAU);c.fill()}
  else if(mood==='focus'){c.lineWidth=0.04;c.beginPath();c.moveTo(x-0.04*Math.sign(ex),y-0.05);c.lineTo(x+0.04*Math.sign(ex),y);c.lineTo(x-0.04*Math.sign(ex),y+0.05);c.stroke()}
  else{c.beginPath();c.ellipse(x,y,0.05,0.092,0,0,TAU);c.fill()}}
 c.restore()}
// ---- desenho "à mão" dos acessórios: contorno orgânico (spline com tremor), sombra em meia-lua, textura de material e brilho ----
let BEND=0; // curva os chapéus para abraçar a cabeça (y -= BEND·x²)
const SPL=(c,pts,closed,seed)=>{const n=pts.length,J=(i,k)=>0.007*Math.sin(i*12.9898+k*78.233+(seed||0)*3.7),q=pts.map((p,i)=>[p[0]+J(i,1),p[1]+J(i,2)-BEND*p[0]*p[0]]);
 c.beginPath();if(closed){for(let i=0;i<n;i++){const p0=q[(i-1+n)%n],p1=q[i],p2=q[(i+1)%n],p3=q[(i+2)%n];if(!i)c.moveTo(p1[0],p1[1]);c.bezierCurveTo(p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6,p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6,p2[0],p2[1])}c.closePath()}
 else{c.moveTo(q[0][0],q[0][1]);for(let i=0;i<n-1;i++){const p0=q[Math.max(0,i-1)],p1=q[i],p2=q[i+1],p3=q[Math.min(n-1,i+2)];c.bezierCurveTo(p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6,p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6,p2[0],p2[1])}}};
const TEX={};
function tex(c,kind){if(typeof document==='undefined')return null;let t=TEX[kind];if(!t){const cv=document.createElement('canvas'),S=96;cv.width=cv.height=S;const g=cv.getContext('2d');let s=7+kind.length*13;const R=()=>{s=(s*16807)%2147483647;return s/2147483647};
  if(kind==='felt'){for(let i=0;i<900;i++){g.fillStyle=R()<0.5?'rgba(0,0,0,.35)':'rgba(255,255,255,.22)';g.fillRect(R()*S,R()*S,1+R()*1.5,1)}}
  if(kind==='knit'){g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=1.6;for(let y=0;y<S;y+=8)for(let x=0;x<S;x+=8){g.beginPath();g.moveTo(x,y);g.lineTo(x+4,y+6);g.lineTo(x+8,y);g.stroke()}}
  if(kind==='cloth'){g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=1;for(let i=-S;i<S*2;i+=5){g.beginPath();g.moveTo(i,0);g.lineTo(i+S,S);g.stroke()}g.strokeStyle='rgba(255,255,255,.16)';for(let i=-S;i<S*2;i+=9){g.beginPath();g.moveTo(i,S);g.lineTo(i+S,0);g.stroke()}}
  if(kind==='leather'){for(let i=0;i<70;i++){g.strokeStyle=R()<0.6?'rgba(0,0,0,.3)':'rgba(255,255,255,.2)';g.lineWidth=1+R();g.beginPath();const x=R()*S,y=R()*S;g.moveTo(x,y);g.quadraticCurveTo(x+R()*10-5,y+R()*6,x+R()*14-7,y+R()*10-5);g.stroke()}}
  if(kind==='metal'){for(let y=0;y<S;y+=2){g.fillStyle=`rgba(${R()<0.5?'0,0,0':'255,255,255'},${0.05+R()*0.18})`;g.fillRect(0,y,S,1+R())}}
  if(kind==='clay'){for(let i=0;i<500;i++){g.fillStyle=R()<0.6?'rgba(80,30,10,.4)':'rgba(255,220,190,.3)';g.beginPath();g.arc(R()*S,R()*S,0.6+R()*1.4,0,6.3);g.fill()}}
  if(kind==='straw'){g.strokeStyle='rgba(60,35,15,.35)';g.lineWidth=1.2;for(let y=0;y<S;y+=4){g.beginPath();g.moveTo(0,y+R()*2);for(let x=0;x<=S;x+=12)g.lineTo(x,y+R()*2.5);g.stroke()}}
  if(kind==='plastic'){for(let i=0;i<260;i++){g.fillStyle='rgba(0,0,0,.18)';g.fillRect(R()*S,R()*S,1,1)}}
  t=TEX[kind]={cv,p:null}}
 const p=c.createPattern(t.cv,'repeat');if(p&&p.setTransform)p.setTransform(new DOMMatrix([1/260,0,0,1/260,0,0]));return p}
// uma parte: preenche, sombra em meia-lua (cópia deslocada), textura, brilho e contorno
function part(c,pts,o){const path=()=>SPL(c,pts,true,o.seed||pts.length);
 c.fillStyle=o.dark||o.base;path();c.fill();
 c.save();path();c.clip();c.fillStyle=o.base;c.save();c.translate(o.dx==null?-0.045:o.dx,o.dy==null?0.03:o.dy);path();c.fill();c.restore();
 if(o.in)o.in();
 if(o.tex){const p=tex(c,o.tex);if(p){c.globalAlpha=o.ta||0.6;c.fillStyle=p;c.fillRect(-3,-3,6,6);c.globalAlpha=1}}
 c.restore();c.strokeStyle=OL;c.lineWidth=o.w||0.045;c.lineJoin='round';path();c.stroke()}
function unit(c,st,t,o){o=o||{};setPal(o);const AC=o.acs||[],has=k=>AC.indexOf(k)>=0,suit=o.suit||'pad',V=o.vis||{};const P=pose(st,t);if(o.lift)P.y+=o.lift;const spec=o.spec||SPEC.pil,mood=o.mood||P.mood||'normal',face=o.face||1;
 c.save();c.lineJoin='round';
 // sombra
 c.save();const sh=Math.max(0.5,1/(1+Math.min(P.y,0.6)*1.6+Math.max(0,P.y-0.6)*0.12));c.fillStyle='rgba(0,0,0,'+(0.35*Math.max(0.7,sh)).toFixed(3)+')';c.beginPath();c.ellipse(0.02,-0.01,0.42*sh,0.06*sh,0,0,TAU);c.fill();c.restore();
 // pernas (atrás do corpo)
 c.save();c.translate(0,P.y);
 c.save();c.translate(0,0);c.scale(P.sx,P.sy);
 const sit=!!P.sit,hipN=[0.12,0.34],hipF=[-0.12,0.34];
 const legBend=(h,f,k)=>[(sit?0:k*0.08),(sit?0.12:0)];
 curveLimb(c,hipF,P.ff,legBend(hipF,P.ff,-1),0.17,DKd);boot(c,P.ff,true,sit);
 curveLimb(c,hipN,P.nf,legBend(hipN,P.nf,1),0.18,DK);boot(c,P.nf,false,sit);
 c.restore();c.restore();
 // corpo
 c.save();c.translate(0,P.y+(P.sit?0.02:0.075));c.scale(P.sx,P.sy);c.translate(0,0.3);c.rotate(-P.lean);c.translate(0,-0.3);
 // braço de trás
 mitten(c,P.fh,true);
 // tanque (muda com o traje) e acessórios das costas
 if(has('tank2')){c.fillStyle=DKd;c.strokeStyle=OL;c.lineWidth=0.045;c.beginPath();c.roundRect(-0.78,0.38,0.24,0.46,0.09);c.fill();c.stroke()}
 if(has('jet')){c.fillStyle=DKd;c.strokeStyle=OL;c.lineWidth=0.045;c.beginPath();c.moveTo(-0.8,0.56);c.lineTo(-0.5,0.56);c.lineTo(-0.56,0.34);c.lineTo(-0.74,0.34);c.closePath();c.fill();c.stroke();c.fillStyle=OR;c.beginPath();c.moveTo(-0.72,0.34);c.lineTo(-0.58,0.34);c.quadraticCurveTo(-0.65,0.12+0.03*Math.sin(t*30),-0.65,0.1);c.closePath();c.fill();c.stroke()}
 { const big=suit==='exp',tx=big?-0.72:-0.68,ty=big?0.42:0.5,tw=big?0.3:0.26,th=big?0.66:0.5;
 c.fillStyle=DK;c.strokeStyle=OL;c.lineWidth=0.045;c.beginPath();c.roundRect(tx,ty,tw,th,0.1);c.fill();c.stroke();c.fillStyle=OR;c.beginPath();c.roundRect(tx,ty+th*0.32,tw,0.06,0.02);c.fill();c.stroke();
 if(big){c.beginPath();c.roundRect(tx,ty+th*0.58,tw,0.06,0.02);c.fill();c.stroke()} }
 if(has('bag')){c.fillStyle='#d8c9a3';c.strokeStyle=OL;c.lineWidth=0.045;c.beginPath();c.roundRect(-0.66,0.18,0.26,0.24,0.07);c.fill();c.stroke();c.fillStyle=OR;c.fillRect(-0.66,0.33,0.26,0.05)}
 // gota
 const body=()=>{c.beginPath();c.moveTo(-0.45,0.27);c.bezierCurveTo(-0.52,0.5,-0.53,0.86,-0.38,1.06);c.bezierCurveTo(-0.26,1.2,-0.1,1.24,0.04,1.24);c.bezierCurveTo(0.3,1.24,0.5,1.06,0.5,0.72);c.bezierCurveTo(0.5,0.55,0.48,0.4,0.46,0.27);c.bezierCurveTo(0.25,0.235,-0.25,0.235,-0.45,0.27);c.closePath()};
 c.fillStyle=CREAM;body();c.fill();
 c.save();body();c.clip();
 c.fillStyle=OR;c.beginPath();c.moveTo(-0.6,0.43);c.quadraticCurveTo(0,0.38,0.6,0.43);c.lineTo(0.6,0.1);c.lineTo(-0.6,0.1);c.closePath();c.fill();
 c.strokeStyle=OL;c.lineWidth=0.045;c.beginPath();c.moveTo(-0.6,0.43);c.quadraticCurveTo(0,0.38,0.6,0.43);c.stroke();
 c.fillStyle=CREAMd;c.beginPath();c.moveTo(0.62,0.3);c.lineTo(0.62,1.2);c.bezierCurveTo(0.5,1.0,0.42,0.7,0.46,0.3);c.closePath();c.fill();c.restore();
 // roupa (só estética): cobre a parte de baixo do corpo, por dentro do contorno
 if(V.outfit){const O=V.outfit;c.save();body();c.clip();
  const reg=yt=>[[-0.8,yt-0.01],[-0.45,yt-0.04],[-0.1,yt-0.065],[0.25,yt-0.05],[0.8,yt],[0.8,-0.1],[-0.8,-0.1]];
  const ln=(pts,w,col)=>{c.strokeStyle=col||OL;c.lineWidth=w||0.035;c.lineCap='round';SPL(c,pts,false,5);c.stroke()};
  if(O==='coat'){part(c,reg(0.77),{base:'#f8f9fb',dark:'#c9d0db',tex:'cloth',ta:0.3,dx:-0.07,hl:[[-0.38,0.62],[-0.4,0.38]]});
   part(c,[[0.03,0.76],[0.12,0.62],[0.2,0.46],[0.29,0.62],[0.4,0.76],[0.2,0.73]],{base:'#86bde6',dark:'#5f97c4',tex:'cloth',ta:0.3,w:0.035});
   ln([[0.2,0.46],[0.21,0.33],[0.2,0.18]]);part(c,[[-0.37,0.5],[-0.36,0.35],[-0.17,0.34],[-0.16,0.5]],{base:'#eef0f4',dark:'#c9d0db',w:0.035,dx:-0.03});ln([[-0.31,0.47],[-0.3,0.58]],0.03,'#4f8fd0');ln([[-0.24,0.47],[-0.24,0.56]],0.03,'#d94b46')}
  if(O==='overall'){part(c,reg(0.45),{base:'#4373b8',dark:'#2c5187',tex:'cloth',ta:0.55,dx:-0.07,hl:[[-0.4,0.36],[-0.2,0.38]]});
   part(c,[[-0.08,0.42],[-0.07,0.55],[-0.05,0.67],[0.2,0.68],[0.42,0.66],[0.45,0.5],[0.46,0.42]],{base:'#4373b8',dark:'#2c5187',tex:'cloth',ta:0.55});
   part(c,[[0.06,0.48],[0.06,0.6],[0.28,0.6],[0.28,0.48]],{base:'#3a68a8',dark:'#2c5187',tex:'cloth',ta:0.5,w:0.03,dx:-0.02});
   for(const bx of [-0.01,0.38]){const r=[];for(let k=0;k<8;k++){const a=k/8*6.283;r.push([bx+Math.cos(a)*0.038,0.62+Math.sin(a)*0.038])}part(c,r,{base:'#f2c94c',dark:'#c99a2e',w:0.03,dx:-0.015,dy:0.01})}
   c.setLineDash([0.025,0.02]);ln([[-0.6,0.36],[0,0.33],[0.6,0.36]],0.015,'#f2c94c');c.setLineDash([])}
  if(O==='suit'){part(c,reg(0.75),{base:'#3a3f4f',dark:'#22252f',tex:'cloth',ta:0.45,dx:-0.07,hl:[[-0.38,0.6],[-0.4,0.38]]});
   part(c,[[0.06,0.74],[0.13,0.6],[0.2,0.45],[0.28,0.6],[0.36,0.74],[0.2,0.72]],{base:'#f6f7f9',dark:'#cfd5de',w:0.035});
   part(c,[[0.2,0.7],[0.15,0.62],[0.17,0.5],[0.2,0.42],[0.23,0.5],[0.25,0.62]],{base:'#d94b46',dark:'#a93430',tex:'cloth',ta:0.3,w:0.03,dx:-0.02});
   ln([[0.06,0.74],[0.15,0.52],[0.17,0.3]],0.03);ln([[0.36,0.74],[0.26,0.52],[0.24,0.3]],0.03);
   part(c,[[-0.4,0.61],[-0.3,0.63],[-0.21,0.61],[-0.23,0.54],[-0.39,0.54]],{base:'#f6f7f9',dark:'#cfd5de',w:0.03,dx:-0.02})}
  if(O==='jacket'){part(c,reg(0.72),{base:'#93603d',dark:'#663f25',tex:'leather',ta:0.55,dx:-0.07,hl:[[-0.4,0.56],[-0.38,0.34]]});
   const fur=[];for(let k=0;k<=16;k++){const x=-0.8+k*0.1;fur.push([x,0.79+(k%2?0.03:0)-0.06*(1-Math.abs(x)/0.8)])}for(let k=16;k>=0;k--){const x=-0.8+k*0.1;fur.push([x,0.63+(k%2?-0.025:0)-0.06*(1-Math.abs(x)/0.8)])}
   part(c,fur,{base:'#f1e6cc',dark:'#cdbb93',tex:'felt',ta:0.45,w:0.035});
   ln([[0.22,0.6],[0.23,0.4],[0.22,0.18]],0.035);c.setLineDash([0.02,0.022]);ln([[0.22,0.58],[0.23,0.4],[0.22,0.2]],0.016,'#d2a948');c.setLineDash([]);
   part(c,[[-0.4,0.44],[-0.39,0.3],[-0.2,0.29],[-0.19,0.44]],{base:'#7f5032',dark:'#5a3720',tex:'leather',ta:0.5,w:0.035,dx:-0.03})}
  c.restore()}
 c.strokeStyle=OL;c.lineWidth=0.045;body();c.stroke();
 if(suit==='pil'){c.save();body();c.clip();c.fillStyle=OR;c.fillRect(-0.6,0.74,0.34,0.06);c.fillRect(-0.6,0.86,0.34,0.06);c.fillRect(-0.6,0.98,0.3,0.06);c.restore()}
 if(suit==='tec'||has('tool')){c.fillStyle=DKd;c.strokeStyle=OL;c.lineWidth=0.045;c.beginPath();c.roundRect(-0.47,0.4,0.94,0.1,0.04);c.fill();c.stroke();c.beginPath();c.roundRect(0.2,0.28,0.2,0.18,0.05);c.fill();c.stroke();
  if(has('tool')){c.strokeStyle=OL;c.lineWidth=0.1;c.lineCap='round';c.beginPath();c.moveTo(-0.3,0.38);c.lineTo(-0.3,0.22);c.stroke();c.strokeStyle='#cfd3e0';c.lineWidth=0.045;c.stroke();c.lineCap='butt'}}
 if(has('cam')){c.fillStyle=DKd;c.strokeStyle=OL;c.lineWidth=0.045;c.beginPath();c.roundRect(-0.5,0.78,0.17,0.15,0.04);c.fill();c.stroke();c.fillStyle='#7fd0f0';c.beginPath();c.arc(-0.415,0.855,0.04,0,TAU);c.fill();c.stroke()}
 if(has('lamp')){c.fillStyle=DKd;c.strokeStyle=OL;c.lineWidth=0.045;c.beginPath();c.roundRect(-0.26,1.18,0.2,0.1,0.04);c.fill();c.stroke();c.fillStyle='#ffe58a';c.beginPath();c.roundRect(-0.2,1.2,0.1,0.06,0.02);c.fill()}
 // escotilha: o vidro "escorrega" para onde ele olha
 const px=0.2+P.look*0.012,py=0.92,R=0.3;c.fillStyle=OR;c.beginPath();c.arc(px,py,R,0,TAU);c.fill();c.strokeStyle=OL;c.lineWidth=0.045;c.stroke();
 c.fillStyle=GLASS;c.beginPath();c.arc(px,py,R-0.085,0,TAU);c.fill();c.lineWidth=0.045;c.stroke();
 c.save();c.beginPath();c.arc(px,py,R-0.085,0,TAU);c.clip();eyes(c,px+P.look*0.012,py+0.005,mood,P.look,P.bl);c.restore();
 if(V.face==='goggles'){const ex=px+P.look*0.012;c.save();body();c.clip();c.beginPath();c.rect(-2,-2,4,4);c.arc(px,py,R-0.01,0,TAU,true);c.clip();part(c,[[-0.8,py-0.05],[-0.3,py-0.06],[0.2,py-0.05],[0.8,py-0.03],[0.8,py+0.07],[0.2,py+0.06],[-0.3,py+0.05],[-0.8,py+0.05]],{base:'#4a4d5c',dark:'#2c2e38',tex:'leather',ta:0.5,w:0.035});c.restore();for(const k of [-1,1]){const r=[],r2=[];for(let i=0;i<10;i++){const a=i/10*6.283;r.push([ex+k*0.1+Math.cos(a)*0.108,py+0.005+Math.sin(a)*0.104]);r2.push([ex+k*0.1+Math.cos(a)*0.07,py+0.005+Math.sin(a)*0.068])}part(c,r,{base:'#d2a948',dark:'#a8862f',tex:'metal',ta:0.5,w:0.035});part(c,r2,{base:'rgba(130,205,240,.75)',dark:'rgba(70,140,190,.85)',w:0.03,dx:0.02,dy:-0.015,hl:[[ex+k*0.1-0.04,py+0.03],[ex+k*0.1-0.01,py+0.05]]})}}
 if(V.face==='stache'){const ex=px+P.look*0.012,y=py-0.125;part(c,[[ex,y+0.03],[ex-0.08,y+0.08],[ex-0.19,y+0.07],[ex-0.26,y-0.01],[ex-0.2,y+0.01],[ex-0.12,y-0.03],[ex,y-0.02],[ex+0.12,y-0.03],[ex+0.2,y+0.01],[ex+0.26,y-0.01],[ex+0.19,y+0.07],[ex+0.08,y+0.08]],{base:'#8a5634',dark:'#5e3720',tex:'felt',ta:0.6,w:0.032,dy:0.02,dx:0})}
 // emblema
 if(!V.outfit){c.fillStyle=spec;c.strokeStyle=OL;c.lineWidth=0.045;c.beginPath();c.arc(-0.18,0.55,0.065,0,TAU);c.fill();c.stroke();}
 // acessórios VISUAIS (só estética): chapéu, roupa e rosto podem ser usados juntos
 let drawTop=()=>{};
 { const ol=(w)=>{c.strokeStyle=OL;c.lineWidth=w||0.045;c.lineJoin='round';c.lineCap='round'};
  // forma com sombra de um lado (cor chapada + lado escuro), contorno grosso
  const sh=(path,base,dark,cut,w)=>{c.fillStyle=base;path();c.fill();if(dark){c.save();path();c.clip();c.fillStyle=dark;c.fillRect(cut,-2,3,4);c.restore()}ol(w);path();c.stroke()};
  const bz=(P0,P1,P2,P3,t)=>{const m=1-t,x=m*m*m*P0[0]+3*m*m*t*P1[0]+3*m*t*t*P2[0]+t*t*t*P3[0],y=m*m*m*P0[1]+3*m*m*t*P1[1]+3*m*t*t*P2[1]+t*t*t*P3[1],dx=3*m*m*(P1[0]-P0[0])+6*m*t*(P2[0]-P1[0])+3*t*t*(P3[0]-P2[0]),dy=3*m*m*(P1[1]-P0[1])+6*m*t*(P2[1]-P1[1])+3*t*t*(P3[1]-P2[1]);return [x,y,Math.atan2(dy,dx)]};
  const dome=u=>u<0.5?bz([-0.38,1.06],[-0.26,1.2],[-0.1,1.24],[0.04,1.24],u*2):bz([0.04,1.24],[0.3,1.24],[0.5,1.06],[0.5,0.72],u*2-1);
  const at=(u,f,tilt,dn,bend)=>{const [x,y,th]=dome(u);c.save();c.translate(x,y);c.rotate(th*0.6+(tilt||0));c.scale(1.22,1.22);c.translate(0,-(dn||0));BEND=bend==null?0.55:bend;f();BEND=0;c.restore()};
  const H=V.hat;
  drawTop=()=>{ if(!H)return; const band=(y0,y1,col)=>()=>{c.fillStyle=col;SPL(c,[[-0.6,y0],[0,y0-0.02],[0.6,y0],[0.6,y1],[0,y1-0.02],[-0.6,y1]],true,9);c.fill();c.strokeStyle=OL;c.lineWidth=0.03;SPL(c,[[-0.6,y0],[0,y0-0.02],[0.6,y0]],false,9);c.stroke();SPL(c,[[-0.6,y1],[0,y1-0.02],[0.6,y1]],false,9);c.stroke()};
   if(H==='top')at(0.45,()=>{ // cartola
    part(c,[[-0.44,0.0],[-0.42,-0.07],[-0.12,-0.11],[0.2,-0.1],[0.45,-0.06],[0.5,0.03],[0.3,0.02],[0.0,0.03],[-0.3,0.05]],{base:'#3d4050',dark:'#24262f',tex:'felt',hl:[[-0.32,-0.03],[-0.1,-0.06]]});
    part(c,[[-0.25,0.0],[-0.26,0.25],[-0.3,0.5],[-0.1,0.55],[0.15,0.56],[0.31,0.5],[0.28,0.25],[0.27,0.0],[0.0,-0.03]],{base:'#3d4050',dark:'#24262f',tex:'felt',in:band(0.06,0.16,'#c8443f'),hl:[[-0.2,0.24],[-0.21,0.44]]})},0.04,0.05,0.45);
   if(H==='cap')at(0.43,()=>{ // quepe de capitão
    part(c,[[-0.32,0.02],[-0.4,0.15],[-0.28,0.27],[0.0,0.31],[0.3,0.26],[0.42,0.15],[0.31,0.02],[0.0,-0.02]],{base:'#f4f6f8',dark:'#c7cdd8',tex:'cloth',ta:0.4,in:band(-0.05,0.08,'#2b2f3a'),hl:[[-0.25,0.2],[-0.05,0.26]]});
    BEND=0.2;part(c,[[0.08,0.06],[0.3,0.06],[0.5,0.02],[0.55,-0.03],[0.32,-0.04],[0.06,0.0]],{base:'#2b2f3a',dark:'#1b1d25',hl:[[0.22,-0.04],[0.42,-0.07]]});
    part(c,[[0.05,0.12],[0.1,0.21],[0.16,0.12],[0.1,0.07]],{base:'#f2c94c',dark:'#c99a2e',w:0.03,dx:-0.02,dy:0.015})},0.0,0.1,0.8);
   if(H==='hard')at(0.47,()=>{ // capacete de obra
    part(c,[[-0.32,0.02],[-0.31,0.2],[-0.15,0.35],[0.05,0.38],[0.25,0.31],[0.35,0.13],[0.33,0.02],[0.0,0.0]],{base:'#f4c63d',dark:'#cf9c22',tex:'plastic',hl:[[-0.22,0.2],[-0.08,0.31]],in:()=>{c.strokeStyle=OL;c.lineWidth=0.04;SPL(c,[[0.0,0.02],[0.03,0.2],[0.02,0.37]],false,4);c.stroke()}});
    part(c,[[-0.42,-0.01],[-0.38,0.05],[0.0,0.03],[0.44,0.05],[0.48,-0.02],[0.0,-0.07]],{base:'#f4c63d',dark:'#cf9c22',dy:0.02})},0.03,0,0);
   if(H==='beanie')at(0.45,()=>{ // gorro com pompom
    const pom=[];for(let k=0;k<12;k++){const a=k/12*6.283,r=0.105+(k%2?0.02:-0.005);pom.push([0.02+Math.cos(a)*r,0.45+Math.sin(a)*r])}part(c,pom,{base:'#f4f6f8',dark:'#c7cdd8',tex:'felt',ta:0.5});
    part(c,[[-0.31,0.04],[-0.33,0.2],[-0.2,0.37],[0.02,0.42],[0.22,0.36],[0.35,0.2],[0.34,0.04],[0.0,0.02]],{base:'#d94b46',dark:'#a93430',tex:'knit',ta:0.55,hl:[[-0.22,0.22],[-0.08,0.33]]});
    part(c,[[-0.36,-0.06],[-0.35,0.1],[0.0,0.07],[0.38,0.1],[0.38,-0.05],[0.0,-0.09]],{base:'#d94b46',dark:'#a93430',tex:'knit',ta:0.75})},-0.05,0.03,0.4);
   if(H==='party')at(0.44,()=>{ // chapéu de festa
    part(c,[[-0.23,-0.03],[-0.1,0.28],[0.03,0.6],[0.09,0.6],[0.17,0.3],[0.29,-0.03],[0.03,-0.07]],{base:'#5fb7e0',dark:'#3f8fbd',tex:'cloth',ta:0.35,in:()=>{c.fillStyle='#f2c94c';for(const y of [0.06,0.3]){SPL(c,[[-0.4,y],[0.0,y+0.05],[0.5,y+0.1],[0.5,y+0.18],[0.0,y+0.13],[-0.4,y+0.08]],true,y*10);c.fill()}},hl:[[-0.12,0.1],[0.0,0.42]]});
    const pom=[];for(let k=0;k<10;k++){const a=k/10*6.283,r=0.075+(k%2?0.015:0);pom.push([0.06+Math.cos(a)*r,0.64+Math.sin(a)*r])}part(c,pom,{base:'#e5524f',dark:'#b83e3b',w:0.04})},-0.22,0.03,0.2);
   if(H==='cowboy')at(0.45,()=>{ // chapéu de vaqueiro
    part(c,[[-0.24,0.02],[-0.28,0.2],[-0.2,0.35],[-0.06,0.37],[0.03,0.29],[0.12,0.37],[0.26,0.34],[0.3,0.18],[0.27,0.02],[0.0,0.0]],{base:'#a06e42',dark:'#76502f',tex:'leather',ta:0.5,in:band(0.04,0.12,'#4a3324'),hl:[[-0.18,0.2],[-0.13,0.31]]});
    part(c,[[-0.56,0.15],[-0.46,0.0],[-0.2,-0.06],[0.05,-0.07],[0.3,-0.06],[0.5,0.0],[0.6,0.15],[0.46,0.06],[0.2,0.03],[-0.15,0.03],[-0.43,0.06]],{base:'#a06e42',dark:'#76502f',tex:'leather',ta:0.5,dy:0.02,hl:[[-0.4,0.03],[-0.15,-0.03]]})},0.02,0.05,0.4);
   if(H==='viking')at(0.46,()=>{ // elmo com chifres
    for(const k of [-1,1])part(c,[[k*0.2,0.08],[k*0.36,0.06],[k*0.46,0.2],[k*0.5,0.45],[k*0.44,0.42],[k*0.36,0.26],[k*0.24,0.21]],{base:'#f1e6c8',dark:'#cdbb8f',tex:'clay',ta:0.25,dx:k*0.03});
    part(c,[[-0.31,0.0],[-0.31,0.2],[-0.15,0.36],[0.02,0.39],[0.2,0.35],[0.33,0.2],[0.33,0.0],[0.0,-0.03]],{base:'#a3acbb',dark:'#6f7888',tex:'metal',ta:0.7,hl:[[-0.22,0.18],[-0.08,0.32]],in:()=>{c.strokeStyle=OL;c.lineWidth=0.035;SPL(c,[[0.01,0.03],[0.02,0.2],[0.02,0.38]],false,2);c.stroke();c.fillStyle='#55606f';for(const [x,y] of [[-0.18,0.12],[0.18,0.12],[0.0,0.28]]){c.beginPath();c.arc(x,y,0.018,0,6.283);c.fill()}}});
    part(c,[[-0.33,-0.04],[-0.33,0.06],[0.0,0.02],[0.35,0.06],[0.35,-0.04],[0.0,-0.08]],{base:'#d2a948',dark:'#a8862f',tex:'metal',ta:0.5,w:0.04})},0,0.04,0.55);
   if(H==='flower')at(0.44,()=>{ // vaso com broto
    c.strokeStyle='#3f8a45';c.lineWidth=0.05;c.lineCap='round';SPL(c,[[0.02,0.24],[-0.01,0.38],[0.04,0.5]],false,1);c.stroke();
    part(c,[[0.03,0.46],[-0.08,0.5],[-0.2,0.47],[-0.1,0.42]],{base:'#69c56c',dark:'#3f8a45',w:0.035,dx:0.02,dy:-0.015});part(c,[[0.05,0.45],[0.15,0.5],[0.26,0.45],[0.15,0.41]],{base:'#69c56c',dark:'#3f8a45',w:0.035,dx:-0.02,dy:-0.015});
    part(c,[[-0.2,-0.02],[-0.23,0.12],[-0.25,0.24],[0.0,0.25],[0.28,0.24],[0.26,0.12],[0.23,-0.02],[0.0,-0.05]],{base:'#c8673f',dark:'#93472a',tex:'clay',ta:0.6,hl:[[-0.14,0.04],[-0.16,0.16]]});
    part(c,[[-0.29,0.19],[-0.29,0.31],[0.0,0.33],[0.32,0.31],[0.32,0.19],[0.0,0.17]],{base:'#d9784e',dark:'#a5502e',tex:'clay',ta:0.6})},0.03,0.02,0.15);
  };
 }
 // antena (curva por inércia)
 if(!V.hat){ const bx=-0.06,by=1.2,tx=bx-0.02+P.ant,ty=by+(has('ant')?0.5:0.27)+P.antY;c.lineCap='round';c.strokeStyle=OL;c.lineWidth=0.09;c.beginPath();c.moveTo(bx,by-0.03);c.quadraticCurveTo(bx+P.ant*0.15,by+0.12,tx,ty);c.stroke();c.strokeStyle=DK;c.lineWidth=0.036;c.stroke();
   c.fillStyle=spec;c.strokeStyle=OL;c.lineWidth=0.045;c.beginPath();c.arc(tx,ty+0.03,0.08,0,TAU);c.fill();c.stroke() }
 drawTop();
 // braço da frente: manga curva + luva laranja
 
 if(P.tool){c.save();c.translate(P.nh[0],P.nh[1]);c.rotate(-0.5);c.fillStyle='#9aa0ae';c.strokeStyle=OL;c.lineWidth=0.03;c.beginPath();c.moveTo(0.05,-0.02);c.quadraticCurveTo(0.2,-0.04,0.2,-0.12);c.quadraticCurveTo(0.12,-0.16,0.06,-0.08);c.closePath();c.fill();c.stroke();c.restore()}
 mitten(c,P.nh,false);
 c.restore();c.restore()}
const HM = 0.9; // metros por unidade do desenho (corpo ~0,9 m de largura)
// PROTÓTIPO (valores de teste): ver README/TESTE; no jogo final o oxigênio dura minutos e o alcance é de centenas de metros
const HATCH = 2.0; // altura da escotilha (m)
const ez = u => u * u * (3 - 2 * u);
const CFG = { near: 4.5, safe: 9, speed: 1.6, drain: 11, refill: 30 };
const A = window.OFAstro = { on: false, T: null, live: false, cfg: CFG, phase: 'out', sx: 3.2, face: 1, dir: 0, o2: 100, k: 1, ph0: 0, camSx: 0, camDy: 0, follow: false, lt: null, wt: 0 };
function place(c, X, toS, z, sx, fn) {
  const { w, v, Sim } = X, B = w.bodies[v.body], R = B.radius, phi = Math.atan2(v.y, v.x), a = phi - sx / R, r = Sim.groundR(w, B, a), p = toS(r * Math.cos(a), r * Math.sin(a));
  c.save(); c.translate(p[0], p[1]); c.rotate(phi - a); c.scale(1 / z, -1 / z); fn(c); c.restore();
}
// só uma nave com cápsula (ou núcleo tripulado) pode receber o astronauta
A.unit = unit; A.draw = function (cv, opts, st, t) { const c = cv.getContext('2d'), w = cv.width, h = cv.height, sc = Math.min(w / 1.9, h / 2.45) /* escala fixa: com chapéu o boneco não encolhe mais */; c.clearRect(0, 0, w, h); c.save(); c.translate(w * 0.52, h * 0.93); c.scale(sc, -sc); unit(c, st || 'idle', t || 0, opts || {}); c.restore(); };
A.hasPod = v => !!v && v.parts.some(p => p.def && p.def.crew && !p.fired && !p.dead);
// ---------- interface (HTML) ----------
let ui = null;
function css() { const st = document.createElement('style'); st.textContent = `
#astro-ui{position:fixed;inset:0;pointer-events:none;z-index:30;font-family:inherit;color:#e6ecf7}
body.astro-out #hud,body.astro-out #bstage,body.astro-out #thr,body.astro-out #dial,body.astro-out #abar,body.astro-out #fuelbar,body.astro-out #coach,body.astro-out #nf,body.astro-out #toast,body.astro-out #danger,body.astro-out .rotpan,body.astro-out #main .btn.ib:not(#ctl *){visibility:hidden!important}
.as-card{position:absolute;left:8px;top:107px;width:226px;padding:7px 10px 8px;border-radius:3px;background:rgba(10,13,18,.82);border:1px solid #232b35;display:none}
.as-card h4{margin:0 0 6px;font:600 10px/1 system-ui;letter-spacing:.06em;color:#7d8794}
.as-bar{height:6px;border-radius:1px;background:#1a2029;overflow:hidden}
.as-bar i{display:block;height:100%;width:100%;background:#8fc3d8}
.as-row{display:flex;justify-content:space-between;align-items:baseline;margin-top:6px;font:500 12px system-ui;color:#c9d1dc}
.as-row b{font:700 15px system-ui;color:#e6ebf2}
.as-msg{margin-top:3px;font:500 11px system-ui;color:#7d8794;min-height:13px}
.as-pill{position:absolute;left:8px;top:198px;padding:5px 9px;border-radius:3px;background:rgba(10,13,18,.82);border:1px solid #232b35;font:600 12px system-ui;color:#c9d1dc;display:none}
.as-btn{position:absolute;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;display:flex;align-items:center;justify-content:center;font:700 13px system-ui;letter-spacing:.04em;color:#dfe5ee;background:rgba(10,13,18,.82);border:1px solid #2c3542;border-radius:8px}
.as-btn:active{background:#1d2530}
#as-l,#as-r{bottom:20px;width:72px;height:72px;font-size:26px}
#as-l{left:14px}#as-r{left:96px}
#as-j{right:14px;bottom:20px;width:72px;height:72px;font-size:12px;display:none}
#as-j:disabled{opacity:.45}
#as-act,#as-col{right:96px;bottom:20px;width:150px;height:72px;background:#e6ebf2;color:#11151c;border-color:#e6ebf2;display:none}
#as-act:active,#as-col:active{background:#c9d1dc}
#as-col{font-size:12px}
#as-end{right:14px;bottom:180px;width:120px;height:40px;font-size:11px;display:none}
#as-act.in,#as-act.up{right:14px;bottom:104px;width:120px;height:52px}
.as-hint{position:absolute;left:0;right:0;bottom:104px;text-align:center;font:500 12px system-ui;color:#7d8794;display:none}`; document.head.appendChild(st); }
// pulo com física: mesma velocidade de impulso em todo lugar; a altura e o tempo no ar vêm da gravidade da superfície (h = v0²/2g)
const JUMP = { v0: 3, crouch: 0.12, land: 0.35, maxAir: 10, airCtl: 4 }; // m/s; s; s; s (teto do tempo no ar em luas minúsculas); rapidez (1/s) com que, no ar, a velocidade segue o botão de andar
A.jumpPlan = function (g) { const ge = Math.max(g || 9.81, 2 * JUMP.v0 / JUMP.maxAir), T = 2 * JUMP.v0 / ge; return { v0: JUMP.v0, g: ge, T, h: JUMP.v0 * JUMP.v0 / (2 * ge) }; };
A.jump = function () { if (A.phase !== 'out' || A.o2 <= 0 || A.jt != null) return; const P = A.jumpPlan(A.g); A.jt = 0; A.jT = P.T; A.jg = P.g; A.jvx = null; A.jy = 0; };
function jumpStage() { if (A.jt == null) return null; const a = A.jt - JUMP.crouch; return A.jt < JUMP.crouch ? 'crouch' : a < A.jT ? 'air' : 'land'; }
function mk() { css(); ui = document.createElement('div'); ui.id = 'astro-ui'; ui.innerHTML = `
<div class="as-card" id="as-card"><h4>TRAJE · OXIGÊNIO</h4><div class="as-bar"><i id="as-bar"></i></div><div class="as-row"><span id="as-st">Tudo certo</span><b id="as-o2">100%</b></div><div class="as-msg" id="as-msg"></div></div>
<div class="as-pill" id="as-pill"></div>
<div class="as-hint" id="as-hint"></div>
<button class="as-btn" id="as-l" aria-label="Andar para a esquerda">◀</button><button class="as-btn" id="as-r" aria-label="Andar para a direita">▶</button><button class="as-btn" id="as-j" aria-label="Pular">PULAR</button>
<button class="as-btn" id="as-act">ENTRAR</button><button class="as-btn" id="as-col">ENTRAR NA COLÔNIA</button><button class="as-btn" id="as-end">VOLTAR AO VOO</button>`; document.body.appendChild(ui);
  const hold = (id, d) => { const e = ui.querySelector(id); let pid = null; const dn = ev => { ev.preventDefault(); pid = ev.pointerId; A.hold = d; A.dir = d; }, up = ev => { if (pid == null || (ev && ev.pointerId !== pid)) return; pid = null; if (A.hold === d) { A.hold = 0; A.dir = 0; } }; e.addEventListener('pointerdown', dn); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); };
  hold('#as-l', -1); hold('#as-r', 1);
  ui.querySelector('#as-j').addEventListener('pointerdown', ev => { ev.preventDefault(); A.jump(); });
  ui.querySelector('#as-act').addEventListener('click', () => { if (A.phase === 'out' && A.canEnter) A.enter(); else if (A.phase === 'in') A.exit(); });
  ui.querySelector('#as-col').addEventListener('click', () => { if (A.phase === 'out' && A.colDoor && A.onColony) A.onColony(); });
  ui.querySelector('#as-end').addEventListener('click', () => { if (A.phase === 'in') { A.stop(); if (A.onEnd) A.onEnd(); } });
  window.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') A.dir = -1; if (e.key === 'ArrowRight') A.dir = 1; if ((e.key === ' ' || e.key === 'ArrowUp') && A.on && A.phase === 'out') { e.preventDefault(); A.jump(); } }); window.addEventListener('keyup', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') A.dir = A.hold || 0; });
}
const $ = id => ui.querySelector('#' + id);
A.start = function () { if (!ui) mk(); A.jt = null; A.deadT = null; A.deadDone = false; A.jy = 0; A.on = true; A.live = true; A.follow = true; A.phase = 'out'; A.o2 = 100; A.k = 1; A.lt = null; document.body.classList.add('astro-out'); ui.style.display = ''; };
A.stop = function () { A.on = false; A.live = false; document.body.classList.remove('astro-out'); if (ui) ui.style.display = 'none'; };
A.enter = function () { if (A.phase !== 'out') return; A.phase = 'entering'; A.ph0 = A.lt; A.sx0 = A.sx; A.dir = 0; A.door = 0; A.dy = 0; A.fl = 1; };
A.exit = function () { if (A.phase !== 'in') return; A.phase = 'exiting'; A.ph0 = A.lt; A.sx = 0; A.face = 1; A.k = 1; A.door = 0; A.dy = HATCH; A.fl = 0; };
function setTxt(el, t) { if (el.textContent !== t) el.textContent = t; }
function setShow(el, on, disp) { const d = on ? (disp || 'block') : 'none'; if (el.style.display !== d) el.style.display = d; }
A.world = function (c, X, toS, z) {
  if (!A.on) return; const modal = typeof document !== 'undefined' && !!document.querySelector('.overlay'); // janela aberta (loja da colônia, pausa): o astronauta congela e a interface dele some
  if (ui) { const vis = modal ? 'hidden' : ''; if (ui.style.visibility !== vis) ui.style.visibility = vis; }
  const t = A.T != null ? A.T : X.now / 1000, dt = modal || A.lt == null ? 0 : Math.min(0.1, Math.max(0, t - A.lt)); A.lt = t; if (A.ph0 == null) A.ph0 = t;
  const pod = A.hasPod(X.v);
  // física do protótipo (andar, oxigênio)
  if (A.phase === 'out') {
    // sem oxigênio o astronauta morre: cai, não anda nem pula, e depois de 3 s a caminhada termina (ui tira ele da tripulação)
    if (A.o2 <= 0 && A.deadT == null) { A.deadT = t; A.dir = 0; A.jt = null; A.jy = 0; A.jvx = 0; }
    const dead = A.deadT != null; if (dead && !A.deadDone && t - A.deadT > 3) { A.deadDone = true; if (A.onDeath) setTimeout(A.onDeath, 0); }
    let sp = dead ? 0 : CFG.speed; const js = jumpStage();
    if (js === 'air') { if (A.jvx == null) A.jvx = (A.dir || 0) * sp; A.jvx += ((A.dir || 0) * sp - A.jvx) * Math.min(1, dt * JUMP.airCtl); A.sx += A.jvx * dt; if (A.dir) A.face = A.dir; } // pula na direção em que andava; no ar o botão ainda guia
    else if (A.dir) { A.sx += A.dir * sp * dt; A.face = A.dir; A.wt += dt; }
    // cúpula da colônia: o vidro barra o astronauta; na borda fica a eclusa (botão ENTRAR NA COLÔNIA)
    A.colDoor = 0; { const B0 = X.w.bodies[X.v.body], D = X.Sim.domeOf && X.Sim.domeOf(B0); if (D) { let u = X.Sim.domeLocal(X.w, B0, X.v.x, X.v.y)[0] - A.sx * (X.Sim.groundR(X.w, B0, Math.atan2(X.v.y, X.v.x)) / B0.radius); const lim = D.w + 0.5;
      if (Math.abs(u) < D.w + 200) { if (Math.abs(u) < lim) { const s = A.colSide || (u >= 0 ? 1 : -1); A.sx += u - s * lim; u = s * lim; A.jvx = 0; } else A.colSide = u >= 0 ? 1 : -1; if (Math.abs(u) < D.w + D.door) A.colDoor = A.colSide; } } }
    const d = Math.abs(A.sx), near = pod && d < CFG.near && !dead; A.canEnter = near; A.air = !!(X.w.bodies[X.v.body] || {}).breathable; // ar respirável (Terra): o traje não gasta oxigênio
    if (dead) A.o2 = 0; else if (A.air) A.o2 = Math.min(100, A.o2 + CFG.refill * dt); else if (d > CFG.safe) A.o2 = Math.max(0, A.o2 - CFG.drain * dt); else if (d < CFG.near) A.o2 = Math.min(100, A.o2 + CFG.refill * dt);
  } else if (A.phase === 'entering') {
    const d = t - A.ph0; A.o2 = Math.min(100, A.o2 + CFG.refill * dt); A.fl = 1; A.pose = 'walk';
    if (d < 0.7) { const u = ez(d / 0.7); A.sx = A.sx0 * (1 - u); A.face = A.sx0 > 0 ? -1 : 1; A.wt += dt; A.dy = 0; A.k = 1; A.door = 0; A.alpha = 1; A.pose = 'walk'; }
    else if (d < 1.05) { A.sx = 0; A.dy = 0; A.door = ez((d - 0.7) / 0.35); A.pose = 'idle'; A.mood = 'happy'; }
    else if (d < 1.75) { const q = (d - 1.05) / 0.7; A.sx = 0; A.dy = HATCH * ez(q) + 0.45 * Math.sin(Math.PI * q); A.k = 1 - 0.5 * ez(q); A.alpha = 1 - Math.max(0, (q - 0.75) / 0.25); A.door = 1; A.pose = 'air'; }
    else if (d < 2.1) { A.k = 0; A.door = 1 - (d - 1.75) / 0.35; A.alpha = 0; }
    else { A.phase = 'in'; A.sx = 0; A.k = 0; A.door = 0; }
  } else if (A.phase === 'in') { A.o2 = Math.min(100, A.o2 + CFG.refill * dt); A.k = 0; A.canEnter = false; A.door = 0; }
  else if (A.phase === 'exiting') {
    const d = t - A.ph0; A.o2 = Math.min(100, A.o2 + CFG.refill * dt); A.fl = 1;
    if (d < 0.3) { A.door = ez(d / 0.3); A.k = 0; A.alpha = 0; A.pose = 'idle'; }
    else if (d < 1.0) { const q = (d - 0.3) / 0.7; A.door = 1; A.sx = 0; A.dy = HATCH * (1 - ez(q)) + 0.45 * Math.sin(Math.PI * q); A.k = 0.5 + 0.5 * ez(q); A.alpha = Math.min(1, q / 0.25); A.pose = 'air'; A.face = 1; }
    else if (d < 1.3) { A.door = 1 - (d - 1.0) / 0.3; A.dy = 0; A.k = 1; A.alpha = 1; A.sx = 0; A.pose = 'idle'; A.mood = 'happy'; }
    else if (d < 1.9) { const u = ez((d - 1.3) / 0.6); A.sx = 2.8 * u; A.wt += dt; A.pose = 'walk'; A.face = 1; A.door = 0; A.dy = 0; }
    else { A.phase = 'out'; A.sx = 2.8; A.dy = 0; A.k = 1; A.alpha = 1; A.door = 0; }
  }
  { const B = X.w.bodies[X.v.body]; A.g = B ? B.mu / (B.radius * B.radius) : 9.81; } // gravidade da superfície onde a nave está
  if (A.jt != null) { A.jt += dt; const ta = A.jt - JUMP.crouch; A.jy = ta > 0 && ta < A.jT ? JUMP.v0 * ta - A.jg * ta * ta / 2 : 0; if (A.jt >= JUMP.crouch + A.jT + JUMP.land) { A.jt = null; A.jy = 0; } }
  const inside = A.phase === 'in';
  if (A.follow) A.camSx = inside ? A.camSx + (0 - A.camSx) * Math.min(1, dt * 5) : A.sx;
  if (document.body.classList.contains('astro-out') === inside) document.body.classList.toggle('astro-out', !inside);
  // interface
  if (ui) { const o = Math.round(A.o2), d = Math.abs(A.sx), far = d > CFG.safe, low = A.o2 < 40, crit = A.o2 < 20;
    setShow($('as-card'), !inside, 'block'); setTxt($('as-o2'), o + '%'); const bar = $('as-bar'); bar.style.width = A.o2 + '%'; bar.style.background = crit ? '#e0574a' : low ? '#d98a3d' : '#8fc3d8';
    setTxt($('as-st'), A.deadT != null ? 'MORREU SEM OXIGÊNIO' : A.air ? 'Ar respirável' : A.o2 <= 0 ? 'SEM OXIGÊNIO' : crit ? 'CRÍTICO' : far ? 'Oxigênio caindo' : (low && d >= CFG.near) ? 'Oxigênio baixo' : d < CFG.near ? 'Recarregando' : 'Tudo certo');
    setTxt($('as-msg'), A.deadT != null ? 'O traje ficou sem ar.' : A.air ? '' : far ? 'Longe da nave: volte para recarregar' : (d < CFG.near && A.phase === 'out' ? 'Perto da nave' : ''));
    $('as-card').style.borderColor = crit ? '#e0574a' : low ? '#d98a3d' : '#232b35';
    setShow($('as-pill'), !inside && d > 6 && A.deadT == null, 'block'); setTxt($('as-pill'), (A.sx > 0 ? '◀ ' : '▶ ') + 'Nave ' + Math.round(d) + ' m');
    const jb = $('as-j'); setShow(jb, !inside && A.deadT == null, 'flex'); jb.disabled = A.o2 <= 0 || A.jt != null;
    const act = $('as-act'); const showAct = (A.phase === 'out' && A.canEnter) || A.phase === 'in'; setShow(act, showAct, 'flex'); setTxt(act, A.phase === 'in' ? 'SAIR' : 'ENTRAR'); setShow($('as-end'), A.phase === 'in', 'flex'); act.classList.toggle('in', A.phase === 'in'); act.classList.toggle('up', showAct && A.phase === 'out');
    setShow($('as-col'), A.phase === 'out' && !!A.colDoor && A.deadT == null, 'flex');
    setShow($('as-l'), !inside && A.deadT == null, 'flex'); setShow($('as-r'), !inside && A.deadT == null, 'flex');
    setShow($('as-hint'), A.phase === 'out' && A.deadT == null && !A.canEnter && !A.colDoor && !far && d >= CFG.near, 'block'); setTxt($('as-hint'), pod ? 'Aproxime-se da cápsula para entrar' : 'Esta nave não tem cápsula');
  }
  if (A.door > 0.001) place(c, X, toS, z, 0, c2 => { c2.translate(0, HATCH); const w = 0.72, h = 0.95; c2.lineJoin = 'round'; c2.strokeStyle = OL; c2.lineWidth = 0.06;
    c2.fillStyle = '#f7d9a0'; c2.beginPath(); c2.roundRect(-w / 2, -h / 2, w, h, 0.2); c2.fill(); c2.stroke(); // interior aceso
    const pw = w * (1 - A.door); if (pw > 0.02) { c2.fillStyle = '#b9ad8f'; c2.beginPath(); c2.roundRect(-w / 2, -h / 2, pw, h, 0.2); c2.fill(); c2.stroke(); } });
  if (A.k <= 0.001) return;
  const js = jumpStage(), jtp = js === 'crouch' ? 0.3 * A.jt / JUMP.crouch : js === 'land' ? 1.05 + 0.65 * Math.min(1, (A.jt - JUMP.crouch - A.jT) / JUMP.land) : 0; // agacha e amortece com a pose 'jump'; no ar, braços para cima
  const pose = A.phase === 'out' ? (js === 'air' ? 'air' : js ? 'jump' : (A.dir && A.o2 > 0) ? 'walk' : 'idle') : (A.pose || 'idle'), st = A.phase === 'out' && A.o2 <= 0 ? 'sit' : pose, mood = A.phase === 'out' ? (A.o2 <= 0 ? 'blink' : A.o2 < 25 ? 'scared' : undefined) : (A.mood || 'happy');
  const fall = A.phase === 'out' && A.deadT != null ? ez(Math.min(1, (t - A.deadT) / 0.6)) : 0; // morto: tomba de lado
  place(c, X, toS, z, A.sx, c2 => { c2.translate(0, A.dy || 0); if (fall) { c2.translate(0, 0.28 * fall); c2.rotate(-A.face * fall * Math.PI / 2); } /* deitado sobre o chão, não enterrado */ c2.globalAlpha = A.phase === 'out' ? 1 : (A.alpha == null ? 1 : A.alpha); c2.scale(HM * A.face * A.k, HM * A.k); unit(c2, st, st === 'walk' ? A.wt * 1.8 : st === 'jump' ? jtp : t + 1.1, { spec: SPEC.pil, mood, lift: A.phase === 'out' && A.jy ? A.jy / (HM * A.k) : 0 }); });
};
})();
