/* ===== arte conceito no traço do jogo: contorno fino, cilindros sombreados, costuras e rebites miúdos ===== */
const INK='#0e1322',CREAM='#d6d9df',GOLD='#a98b4a',STEEL='#8a93a6',DARK='#3b4354',COPPER='#9a6a3f';
function shade(h,a){const n=parseInt(h.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const f=a<0?0:255,p=Math.abs(a);r=Math.round((f-r)*p+r);g=Math.round((f-g)*p+g);b=Math.round((f-b)*p+b);return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1)}
function cylg(c,x0,x1,base){const g=c.createLinearGradient(x0,0,x1,0);g.addColorStop(0,shade(base,.3));g.addColorStop(.28,shade(base,.1));g.addColorStop(.6,base);g.addColorStop(1,shade(base,-.5));return g}
function tube(c,x,y,w,h,base,lw){c.fillStyle=cylg(c,x,x+w,base);c.fillRect(x,y,w,h);c.strokeStyle=INK;c.lineWidth=lw||.7;c.strokeRect(x,y,w,h)}
function ln(c,x0,y0,x1,y1,col,lw){c.strokeStyle=col;c.lineWidth=lw;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke()}
function riv(c,x,y,r){c.fillStyle='#e4e8f1';c.beginPath();c.arc(x,y,r||.6,0,7);c.fill();c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.arc(x+.2,y+.2,(r||.6)*.7,0,7);c.fill()}
function rivrow(c,x0,x1,y,n){for(let i=0;i<n;i++)riv(c,x0+(x1-x0)*i/(n-1),y)}
function rod(c,x0,y0,x1,y1,w,base){c.lineCap='butt';c.strokeStyle=INK;c.lineWidth=w+1.2;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();c.strokeStyle=base;c.lineWidth=w;c.stroke();c.strokeStyle=shade(base,.5);c.lineWidth=Math.max(.5,w*.28);c.beginPath();c.moveTo(x0-w*.2,y0-w*.2);c.lineTo(x1-w*.2,y1-w*.2);c.stroke()}
function hull(c,x,y,w,h,band){tube(c,x,y,w,h,CREAM);ln(c,x+w*.9,y,x+w*.9,y+h,'rgba(0,0,0,.18)',.6);
  const by=y+h*(band==null?.5:band);tube(c,x,by,w,Math.max(3,h*.07),GOLD,.6);tube(c,x,by+Math.max(3,h*.07)+1.4,w,.9,GOLD,.4);
  ln(c,x,y+h*.2,x+w,y+h*.2,'rgba(0,0,0,.22)',.5);ln(c,x,y+h*.82,x+w,y+h*.82,'rgba(0,0,0,.22)',.5);riv(c,x+2,y+3,.55);riv(c,x+w-2,y+3,.55)}
function plate(c,x,y,w,h,base){tube(c,x,y,w,h,base||DARK,.7);riv(c,x+2,y+2);riv(c,x+w-2,y+2);riv(c,x+2,y+h-2);riv(c,x+w-2,y+h-2)}
function haz(c,x,y,w,h){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle='#c9a24f';c.fillRect(x,y,w,h);c.fillStyle='#171a22';for(let k=-h;k<w+h;k+=5){c.beginPath();c.moveTo(x+k,y+h);c.lineTo(x+k+2.5,y+h);c.lineTo(x+k+2.5+h,y);c.lineTo(x+k+h,y);c.fill()}c.restore();c.strokeStyle=INK;c.lineWidth=.6;c.strokeRect(x,y,w,h)}
function ring(c,cx,cy,rx,ry,base,lw){c.fillStyle=base;c.beginPath();c.ellipse(cx,cy,rx,ry,0,0,7);c.fill();c.strokeStyle=INK;c.lineWidth=lw||.7;c.stroke()}
function led(c,x,y,col){c.fillStyle=col;c.beginPath();c.arc(x,y,1,0,7);c.fill();c.fillStyle='rgba(255,255,255,.6)';c.fillRect(x-.4,y-.5,.6,.5)}
const CONCEPT={
 leg(c,ext){ext=ext==null?.6:ext;hull(c,2,0,36,62,.62);plate(c,32,12,10,26,'#4a5266');
  const a=.3;ln(c,0,0,0,0,'#000',0);
  c.save();c.translate(42,25);c.rotate(-a);
  /* braço diagonal de reforço */
  c.restore();
  const bx=36,by=52,ex=42+Math.sin(a)*14,ey=25+Math.cos(a)*14;rod(c,bx,by,ex,ey,2.2,'#a7afc0');riv(c,bx,by,1);
  c.save();c.translate(42,25);c.rotate(-a);
  const Lm=24+ext*20,Li=22+ext*24;
  tube(c,-2.2,8,4.4,Lm+2,'#b9c0cc',.6);c.fillStyle='rgba(0,0,0,.18)';
  tube(c,-1.5,8+Lm-8,3,Li+8,'#cfd5e0',.6);
  tube(c,-3.4,-1,6.8,20,'#9aa3b6');ln(c,-3.4,5,3.4,5,'rgba(0,0,0,.25)',.5);ln(c,-3.4,12,3.4,12,'rgba(0,0,0,.25)',.5);
  tube(c,-4,17.6,8,2.6,GOLD,.5);tube(c,-3,8+Lm-1,6,2.2,GOLD,.5);
  ring(c,0,0,3.6,3.6,'#2b3347',.7);riv(c,0,0,1.1);
  const ye=8+Lm-8+Li+8;
  ring(c,0,ye+1.2,2.1,2.1,'#59627a',.6);
  c.fillStyle=cylg(c,-9,9,'#6b7488');c.beginPath();c.ellipse(0,ye+4,9,2.2,0,0,7);c.fill();c.strokeStyle=INK;c.lineWidth=.7;c.stroke();
  c.fillStyle='#2b3140';c.beginPath();c.ellipse(0,ye+5.6,9,1.4,0,0,Math.PI);c.fill();
  c.restore()},
 grid(c){hull(c,2,6,34,100,.48);plate(c,32,32,16,16,'#4a5266');tube(c,34,36,12,3,GOLD,.4);led(c,44,44,'#6fbf73');
  rod(c,46,40,54,36,3.2,'#a7afc0');
  c.save();c.translate(54,14);c.transform(1,.14,0,1,0,0);
  c.fillStyle='#10151f';c.fillRect(0,0,34,42);
  c.strokeStyle='#7e879b';c.lineWidth=.7;for(let i=1;i<7;i++){ln(c,i*34/7,0,i*34/7,42,'#8a93a6',.7)}for(let j=1;j<8;j++){ln(c,0,j*42/8,34,j*42/8,'#8a93a6',.7)}
  c.strokeStyle=INK;c.lineWidth=1.2;c.strokeRect(0,0,34,42);c.strokeStyle='#b9c0cc';c.lineWidth=1.6;c.strokeRect(.8,.8,32.4,40.4);
  c.fillStyle='rgba(0,0,0,.25)';c.fillRect(0,0,34,2);for(const[x,y]of[[2,2],[32,2],[2,40],[32,40]])riv(c,x,y,.8);c.restore();
  rod(c,48,60,60,54,2,'#8a93a6');haz(c,2,108,34,5)},
 hiad(c){hull(c,34,0,28,24,.5);tube(c,30,23,36,5,'#4a5266');rivrow(c,33,63,25.5,6);
  const rings=[[40,26],[52,26],[64,31],[76,38],[88,46]];
  /* sombra do cone (escudo desdobrado, tecido grafite) */
  for(let i=0;i<5;i++){const y=30+i*14,w=34+i*10,x=48-w/2;
   const g=c.createLinearGradient(x,0,x+w,0);g.addColorStop(0,'#8b90a0');g.addColorStop(.3,'#6b7080');g.addColorStop(.7,'#4a4e5b');g.addColorStop(1,'#262932');
   c.fillStyle=g;c.beginPath();const r=7;c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w+1,y+8,x+w-r+1,y+16);c.lineTo(x+r-1,y+16);c.quadraticCurveTo(x-1,y+8,x+r,y);c.fill();c.strokeStyle=INK;c.lineWidth=.7;c.stroke();
   c.strokeStyle='rgba(169,139,74,.8)';c.lineWidth=.6;c.setLineDash([2,2]);c.beginPath();c.moveTo(x+3,y+8);c.lineTo(x+w-3,y+8);c.stroke();c.setLineDash([]);
   c.strokeStyle='rgba(255,255,255,.18)';c.lineWidth=.6;c.beginPath();c.moveTo(x+r,y+1.4);c.lineTo(x+w*.45,y+1.4);c.stroke()}
  ln(c,48,28,48,100,'rgba(0,0,0,.25)',.6);haz(c,30,104,36,5)},
 drill(c){haz(c,6,108,84,5);plate(c,12,100,72,8,'#4a5266');
  rod(c,22,100,41,36,3,'#8a93a6');rod(c,74,100,55,36,3,'#8a93a6');rod(c,30,78,66,66,1.4,'#6f7a92');rod(c,66,78,30,66,1.4,'#6f7a92');
  tube(c,38,18,20,22,CREAM);tube(c,38,26,20,3,GOLD,.5);rivrow(c,40,56,20,4);ln(c,38,34,58,34,'rgba(0,0,0,.22)',.5);
  plate(c,43,40,10,7,'#4a5266');
  /* broca helicoidal */
  const g=c.createLinearGradient(44,0,52,0);g.addColorStop(0,'#c3cadb');g.addColorStop(.5,'#8a93a6');g.addColorStop(1,'#3d4558');
  c.fillStyle=g;c.beginPath();c.moveTo(43.5,47);c.lineTo(52.5,47);c.lineTo(49.4,100);c.lineTo(46.6,100);c.closePath();c.fill();c.strokeStyle=INK;c.lineWidth=.7;c.stroke();
  c.strokeStyle='#e4e8f1';c.lineWidth=.9;for(let y=50;y<96;y+=5.4){const t=(y-47)/53,hw=4.5-t*2.8;c.beginPath();c.moveTo(48-hw,y+2.4);c.lineTo(48+hw,y);c.stroke()}
  c.fillStyle='#1c2029';c.beginPath();c.moveTo(46.6,100);c.lineTo(49.4,100);c.lineTo(48,105);c.closePath();c.fill();
  plate(c,64,52,22,20,'#6f7a92');c.fillStyle='#0c1218';c.fillRect(67,56,16,6);c.fillStyle='#3f7f8a';c.fillRect(68,57,6,4);led(c,78,66,'#d9a441');rod(c,56,44,66,56,1.4,'#a7afc0')},
 isru(c){haz(c,4,108,88,5);
  tube(c,8,40,34,66,CREAM);tube(c,8,52,34,4,GOLD,.5);tube(c,8,88,34,4,GOLD,.5);ln(c,8,72,42,72,'rgba(0,0,0,.2)',.5);rivrow(c,10,40,42,6);
  c.fillStyle=cylg(c,8,42,CREAM);c.beginPath();c.ellipse(25,40,17,5,0,0,7);c.fill();c.strokeStyle=INK;c.lineWidth=.7;c.stroke();
  plate(c,13,60,24,12,'#2b3445');c.fillStyle='#0c1218';c.fillRect(15,62,20,8);c.fillStyle='#3f7f8a';for(let i=0;i<5;i++)c.fillRect(16+i*4,64+(i%2),2.4,4-(i%2));
  tube(c,50,50,14,56,'#c9bba0');tube(c,50,62,14,3,GOLD,.5);tube(c,68,66,12,40,'#c9bba0');tube(c,68,76,12,3,GOLD,.5);
  rod(c,42,70,50,70,2.4,COPPER);rod(c,64,76,68,76,2.4,COPPER);rod(c,57,50,57,26,3,'#8a93a6');plate(c,50,20,14,7,'#4a5266');
  for(let i=0;i<4;i++){c.fillStyle='rgba(205,212,225,'+(.22-i*.04)+')';c.beginPath();c.arc(57+i*3,14-i*4,3+i,0,7);c.fill()}
  c.strokeStyle='#8a93a6';c.lineWidth=.8;for(let i=0;i<5;i++)ln(c,84,50+i*5,92,50+i*5,'#8a93a6',1.2);ln(c,84,48,84,76,'#6f7a92',1);rod(c,80,70,84,70,1.4,COPPER)},
 winch(c){plate(c,8,10,80,12,'#4a5266');tube(c,22,22,52,40,'#6f7a92');ln(c,22,32,74,32,'rgba(0,0,0,.25)',.5);
  c.fillStyle='#10131a';c.beginPath();c.arc(44,44,17,0,7);c.fill();c.strokeStyle=INK;c.lineWidth=.8;c.stroke();
  for(let r=4;r<16;r+=1.7){c.strokeStyle=r%3<1.7?'#c3a36a':'#8d7040';c.lineWidth=1.2;c.beginPath();c.arc(44,44,r,0,7);c.stroke()}
  ring(c,44,44,3.2,3.2,'#4a5266',.7);riv(c,44,44,1);
  tube(c,60,40,22,16,'#4a5266');tube(c,64,38,3,20,GOLD,.5);led(c,78,48,'#6fbf73');
  ln(c,44,62,44,92,'#c3a36a',1.1);ln(c,44,62,44,92,'#0e1322',.4);
  c.strokeStyle='#b9c0cc';c.lineWidth=2.2;c.beginPath();c.moveTo(44,92);c.lineTo(44,98);c.arc(44,102,4.2,-Math.PI/2,Math.PI*1.05);c.stroke();c.strokeStyle=INK;c.lineWidth=.6;c.stroke();ring(c,44,92,2,2,'#9aa3b6',.6)},
 rail(c){c.save();c.translate(6,100);c.rotate(-.6);
  rod(c,0,-3,98,-3,2,'#8a93a6');rod(c,0,3,98,3,2,'#8a93a6');for(let x=4;x<98;x+=8){ln(c,x,-3,x+4,3,'#6f7a92',.8);ln(c,x+4,-3,x,3,'#6f7a92',.8)}
  for(let i=0;i<8;i++){const x=12+i*10;c.fillStyle=cylg(c,x-2,x+2,COPPER);c.beginPath();c.ellipse(x,0,2.6,9,0,0,7);c.fill();c.strokeStyle=INK;c.lineWidth=.6;c.stroke();ln(c,x-1,-7,x-1,7,'rgba(255,230,190,.35)',.5)}
  tube(c,70,-5,22,8,'#c9bba0');tube(c,76,-5,3,8,GOLD,.4);c.restore();
  plate(c,2,92,40,10,'#4a5266');rod(c,22,100,14,112,2.6,'#8a93a6');rod(c,36,100,44,112,2.6,'#8a93a6');haz(c,0,112,54,4);
  tube(c,50,96,20,12,'#2b3445');led(c,54,100,'#6fbf73');led(c,58,100,'#d9a441')},
 harpoon(c){hull(c,2,18,34,72,.55);plate(c,32,42,18,16,'#4a5266');
  c.save();c.translate(44,50);c.rotate(-.6);tube(c,0,-4,34,8,CREAM);tube(c,8,-4,3,8,GOLD,.5);tube(c,24,-4,3,8,GOLD,.5);tube(c,32,-5,4,10,DARK,.6);
  rod(c,34,0,52,0,1.6,'#d6d9df');c.fillStyle='#cfd5e0';c.beginPath();c.moveTo(52,0);c.lineTo(60,0);c.lineTo(56,-4);c.closePath();c.fill();c.strokeStyle=INK;c.lineWidth=.6;c.stroke();c.beginPath();c.moveTo(52,0);c.lineTo(60,0);c.lineTo(56,4);c.closePath();c.fill();c.stroke();c.restore();
  c.strokeStyle='#c3a36a';c.lineWidth=1;c.beginPath();c.moveTo(48,56);c.quadraticCurveTo(66,96,92,40);c.stroke();
  rod(c,36,66,52,80,2.8,'#a7afc0');ring(c,52,80,3,3,'#59627a',.6);tube(c,34,60,10,8,'#2b3445')},
 rotor(c){tube(c,36,56,26,42,CREAM);tube(c,36,66,26,3,GOLD,.5);ln(c,36,84,62,84,'rgba(0,0,0,.2)',.5);rivrow(c,38,60,58,5);
  rod(c,49,56,49,30,3.4,'#8a93a6');plate(c,42,22,14,9,'#4a5266');
  for(const s of[-1,1]){c.save();c.translate(49,22);c.fillStyle=cylg(c,-1,1,'#3b4354');c.beginPath();c.moveTo(0,-1.4);c.lineTo(s*44,-.4);c.lineTo(s*44,1.2);c.lineTo(0,2.2);c.closePath();c.fill();c.strokeStyle=INK;c.lineWidth=.6;c.stroke();c.fillStyle='#c9a24f';c.fillRect(s>0?36:-44,-.5,8,1.5);c.restore()}
  c.fillStyle='rgba(205,212,225,.07)';c.beginPath();c.ellipse(49,22,46,4,0,0,7);c.fill();riv(c,49,22,1.2);
  rod(c,34,104,64,104,2,'#8a93a6');rod(c,40,96,38,104,1.6,'#8a93a6');rod(c,58,96,60,104,1.6,'#8a93a6')},
 scoop(c){hull(c,28,2,40,46,.5);tube(c,22,48,52,9,'#4a5266');rivrow(c,25,71,52.5,7);
  c.fillStyle='#0c1218';c.beginPath();c.moveTo(28,57);c.lineTo(68,57);c.lineTo(60,88);c.lineTo(36,88);c.closePath();c.fill();c.strokeStyle=INK;c.lineWidth=.8;c.stroke();
  c.strokeStyle='#8a93a6';c.lineWidth=.7;for(let i=1;i<6;i++){const t=i/6;ln(c,28+t*40,57,36+t*24,88,'#8a93a6',.6)}for(let j=1;j<4;j++){const y=57+j*8,i=(y-57)/31;ln(c,28+i*8,y,68-i*8,y,'#8a93a6',.6)}
  ln(c,36,88,60,88,'#b9c0cc',1.6);haz(c,26,96,44,5);
  c.strokeStyle='rgba(63,127,138,.7)';c.lineWidth=.8;for(let i=0;i<4;i++)ln(c,38+i*7,91,39+i*7,100,'rgba(63,127,138,.6)',.8)}
};
