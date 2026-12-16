/* Orbitforge — astronauta "Escafandrinho" (PROTÓTIPO visual, sem mecânica).
   Desenhado só com curvas, no estilo definido em .claude/skills/2d-art-direction.
   Só aparece se OFAstro.on for verdadeiro; não altera física, colisão nem controles. */
(function () {
'use strict';
const OL='#12151f',CREAM='#f7eedd',CREAMd='#dccfb5',OR='#ec8a3a',ORd='#c9691f',DK='#3c3f4c',DKd='#2a2c36',GLASS='#10182a';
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
function mitten(c,h,far){c.fillStyle=far?ORd:OR;c.strokeStyle=OL;c.lineWidth=0.045;c.beginPath();c.arc(h[0],h[1],0.095,0,TAU);c.fill();c.stroke()}
function eyes(c,cx,cy,mood,look,bl){c.save();c.fillStyle='#bfeaff';c.strokeStyle='#bfeaff';c.lineCap='round';
 const lx=look*0.022;
 for(const ex of [-0.095,0.095]){const x=cx+ex+lx,y=cy;
  if(bl||mood==='blink'){c.lineWidth=0.044;c.beginPath();c.moveTo(x-0.05,y);c.lineTo(x+0.05,y);c.stroke()}
  else if(mood==='happy'){c.lineWidth=0.04;c.beginPath();c.arc(x,y-0.012,0.058,0.3,Math.PI-0.3);c.stroke()}
  else if(mood==='scared'){c.beginPath();c.arc(x,y,0.066,0,TAU);c.fill()}
  else if(mood==='focus'){c.lineWidth=0.04;c.beginPath();c.moveTo(x-0.04*Math.sign(ex),y-0.05);c.lineTo(x+0.04*Math.sign(ex),y);c.lineTo(x-0.04*Math.sign(ex),y+0.05);c.stroke()}
  else{c.beginPath();c.ellipse(x,y,0.05,0.092,0,0,TAU);c.fill()}}
 c.restore()}
function unit(c,st,t,o){o=o||{};const P=pose(st,t),spec=o.spec||SPEC.pil,mood=o.mood||P.mood||'normal',face=o.face||1;
 c.save();c.lineJoin='round';
 // sombra
 c.save();c.fillStyle='rgba(0,0,0,.35)';const sh=1/(1+P.y*1.6);c.beginPath();c.ellipse(0.02,-0.01,0.42*sh,0.06*sh,0,0,TAU);c.fill();c.restore();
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
 // tanque
 c.fillStyle=DK;c.strokeStyle=OL;c.lineWidth=0.045;c.beginPath();c.roundRect(-0.68,0.5,0.26,0.5,0.1);c.fill();c.stroke();c.fillStyle=OR;c.beginPath();c.roundRect(-0.68,0.66,0.26,0.06,0.02);c.fill();c.stroke();
 // gota
 const body=()=>{c.beginPath();c.moveTo(-0.45,0.27);c.bezierCurveTo(-0.52,0.5,-0.53,0.86,-0.38,1.06);c.bezierCurveTo(-0.26,1.2,-0.1,1.24,0.04,1.24);c.bezierCurveTo(0.3,1.24,0.5,1.06,0.5,0.72);c.bezierCurveTo(0.5,0.55,0.48,0.4,0.46,0.27);c.bezierCurveTo(0.25,0.235,-0.25,0.235,-0.45,0.27);c.closePath()};
 c.fillStyle=CREAM;body();c.fill();
 c.save();body();c.clip();
 c.fillStyle=OR;c.beginPath();c.moveTo(-0.6,0.43);c.quadraticCurveTo(0,0.38,0.6,0.43);c.lineTo(0.6,0.1);c.lineTo(-0.6,0.1);c.closePath();c.fill();
 c.strokeStyle=OL;c.lineWidth=0.045;c.beginPath();c.moveTo(-0.6,0.43);c.quadraticCurveTo(0,0.38,0.6,0.43);c.stroke();
 c.fillStyle=CREAMd;c.beginPath();c.moveTo(0.62,0.3);c.lineTo(0.62,1.2);c.bezierCurveTo(0.5,1.0,0.42,0.7,0.46,0.3);c.closePath();c.fill();c.restore();
 c.strokeStyle=OL;c.lineWidth=0.045;body();c.stroke();
 // escotilha: o vidro "escorrega" para onde ele olha
 const px=0.2+P.look*0.012,py=0.92,R=0.3;c.fillStyle=OR;c.beginPath();c.arc(px,py,R,0,TAU);c.fill();c.strokeStyle=OL;c.lineWidth=0.045;c.stroke();
 c.fillStyle=GLASS;c.beginPath();c.arc(px,py,R-0.085,0,TAU);c.fill();c.lineWidth=0.045;c.stroke();
 c.save();c.beginPath();c.arc(px,py,R-0.085,0,TAU);c.clip();eyes(c,px+P.look*0.012,py+0.005,mood,P.look,P.bl);c.restore();
 // emblema
 c.fillStyle=spec;c.strokeStyle=OL;c.lineWidth=0.045;c.beginPath();c.arc(-0.18,0.55,0.065,0,TAU);c.fill();c.stroke();
 // antena (curva por inércia)
 { const bx=-0.06,by=1.2,tx=bx-0.02+P.ant,ty=by+0.27+P.antY;c.lineCap='round';c.strokeStyle=OL;c.lineWidth=0.09;c.beginPath();c.moveTo(bx,by-0.03);c.quadraticCurveTo(bx+P.ant*0.15,by+0.12,tx,ty);c.stroke();c.strokeStyle=DK;c.lineWidth=0.036;c.stroke();
   c.fillStyle=spec;c.strokeStyle=OL;c.lineWidth=0.045;c.beginPath();c.arc(tx,ty+0.03,0.08,0,TAU);c.fill();c.stroke() }
 // braço da frente: manga curva + luva laranja
 
 if(P.tool){c.save();c.translate(P.nh[0],P.nh[1]);c.rotate(-0.5);c.fillStyle='#9aa0ae';c.strokeStyle=OL;c.lineWidth=0.03;c.beginPath();c.moveTo(0.05,-0.02);c.quadraticCurveTo(0.2,-0.04,0.2,-0.12);c.quadraticCurveTo(0.12,-0.16,0.06,-0.08);c.closePath();c.fill();c.stroke();c.restore()}
 mitten(c,P.nh,false);
 c.restore();c.restore()}
const HM = 0.9; // metros por unidade do desenho (corpo ~0,9 m de largura)
const A = window.OFAstro = { on: false, T: null, demoT0: null, sx: 3.5, face: 1, st: 'idle', mood: null, took: false, planted: 0, hud: 0 };
// roteiro de demonstração: [inicio, fim, estado, sx0, sx1, humor, face]
const SEG = [[0, 1, 'idle', 3.5, 3.5, null, 1], [1, 3.65, 'walk', 3.5, 7.6, null, 1], [3.65, 4.35, 'idle', 7.6, 7.6, 'scared', 1], [4.35, 7.35, 'sample', 7.6, 7.6, null, 1], [7.35, 9.05, 'jump', 7.6, 7.6, 'happy', 1], [9.05, 11.5, 'walk', 7.6, 11.4, null, 1], [11.5, 14.5, 'sample', 11.4, 11.4, null, 1], [14.5, 15.6, 'idle', 11.4, 11.4, 'happy', 1], [15.6, 20.2, 'walk', 11.4, 4.2, null, -1], [20.2, 22.5, 'idle', 4.2, 4.2, null, 1]];
A.demo = function (on) { A.on = !!on; A.demoT0 = on ? (A.T != null ? A.T : performance.now() / 1000) : null; };
function place(c, X, toS, z, sx, fn) {
  const { w, v, Sim } = X, B = w.bodies[v.body], R = B.radius, phi = Math.atan2(v.y, v.x), a = phi - sx / R, gr = a2 => Sim.groundR(w, B, a2);
  const r = gr(a), p = toS(r * Math.cos(a), r * Math.sin(a)), e = 0.6 / R, tilt = Math.atan2(-(gr(a + e) - gr(a - e)), 1.2) * 0; // chão liso na escala do personagem
  c.save(); c.translate(p[0], p[1]); c.rotate((phi - a) - 0); c.scale(1 / z, -1 / z); fn(c); c.restore();
}
function propRock(c) { c.save(); c.lineJoin = 'round'; c.strokeStyle = OL; c.lineWidth = 0.05; c.fillStyle = '#6b6f80'; c.beginPath(); c.moveTo(-0.5, 0); c.bezierCurveTo(-0.58, 0.38, -0.2, 0.62, 0.1, 0.58); c.bezierCurveTo(0.46, 0.54, 0.62, 0.22, 0.54, 0); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#565a6b'; c.beginPath(); c.moveTo(0.54, 0); c.bezierCurveTo(0.62, 0.22, 0.46, 0.54, 0.1, 0.58); c.bezierCurveTo(0.34, 0.34, 0.3, 0.14, 0.26, 0); c.closePath(); c.fill(); c.restore(); }
function propCrystal(c, t, sc, ox, oy) { c.save(); c.translate(ox, oy); c.scale(sc, sc); c.lineJoin = 'round'; c.strokeStyle = OL; c.lineWidth = 0.045 / sc; c.fillStyle = '#7fd0f0'; c.beginPath(); c.moveTo(-0.13, 0); c.lineTo(-0.09, 0.3); c.lineTo(0, 0.44); c.lineTo(0.11, 0.28); c.lineTo(0.15, 0); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#5aa9cc'; c.beginPath(); c.moveTo(0, 0.44); c.lineTo(0.11, 0.28); c.lineTo(0.15, 0); c.lineTo(0.02, 0); c.closePath(); c.fill(); const pl = 0.5 + 0.5 * Math.sin(t * 5); c.fillStyle = 'rgba(255,255,255,' + (0.6 * pl) + ')'; c.fillRect(-0.02, 0.58, 0.04, 0.14); c.fillRect(-0.09, 0.64, 0.18, 0.04); c.restore(); }
function propFlag(c, u, t) { c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; const h = 1.7 * Math.min(1, u); c.strokeStyle = OL; c.lineWidth = 0.1; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, h); c.stroke(); c.strokeStyle = '#cfd3e0'; c.lineWidth = 0.04; c.stroke();
  if (u > 0.55) { const f = Math.min(1, (u - 0.55) / 0.45), fw = 0.8 * f, fh = 0.5 * f, top = h - 0.06, s = Math.sin(t * 4) * 0.06; c.strokeStyle = OL; c.lineWidth = 0.05; c.fillStyle = '#ec8a3a'; c.beginPath(); c.moveTo(0, top); c.bezierCurveTo(fw * 0.3, top + s, fw * 0.7, top - s, fw, top - 0.02); c.lineTo(fw * 0.92, top - fh * 0.55); c.bezierCurveTo(fw * 0.7, top - fh * 0.55 - s, fw * 0.3, top - fh * 0.55 + s, 0, top - fh); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#f7eedd'; c.beginPath(); c.arc(fw * 0.36, top - fh * 0.5, 0.08 * f, 0, TAU); c.fill(); }
  c.restore(); }
A.world = function (c, X, toS, z) {
  if (!A.on) return; const t = A.T != null ? A.T : X.now / 1000; let st = A.st, sx = A.sx, face = A.face, mood = A.mood, lt = t, u = 0, seg = null;
  if (A.demoT0 != null) { const d = t - A.demoT0; seg = SEG.find(s => d >= s[0] && d < s[1]) || SEG[SEG.length - 1]; st = seg[2]; u = Math.min(1, (d - seg[0]) / (seg[1] - seg[0])); sx = seg[3] + (seg[4] - seg[3]) * (st === 'walk' ? u : 0); face = seg[6]; mood = seg[5]; lt = d - seg[0]; if (st === 'sample' && u > 0.75) mood = 'happy'; A.took = d > 6.55; A.planted = d < 11.7 ? 0 : Math.min(1, (d - 11.7) / 2.3); }
  A.curSx = sx;
  if (A.follow) A.camSx = sx; // câmera acompanha o personagem (só no protótipo)
  place(c, X, toS, z, 8.6, c2 => { propRock(c2); if (!(seg && (t - A.demoT0) > 6.55)) propCrystal(c2, t, 1, 0.02, 0.5); });
  if (A.planted > 0 || (seg && seg[0] >= 11.5)) place(c, X, toS, z, 12.6, c2 => propFlag(c2, A.planted, t));
  place(c, X, toS, z, sx, c2 => { c2.scale(HM * face, HM); unit(c2, st, st === 'walk' ? lt * 1.8 : (st === 'idle' ? lt + 1.1 : lt), { spec: SPEC.pil, mood: mood || undefined }); });
};
})();
