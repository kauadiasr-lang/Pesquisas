// Gera os contornos de colisão (ART_HULLS em sim.js) traçando a silhueta da arte de cada peça.
// Uso: node tools/hulls.js            → refaz as peças já listadas em ART_HULLS
//      node tools/hulls.js id1,id2    → inclui/refaz essas peças também
// Silhueta: união das variantes de animação (aberta/fechada, disparada, fases), extremos esq./dir. por faixas de 8 cm,
// simplificada (Douglas-Peucker, ≤24 vértices) e encostada nas bordas da célula (junções e apoio no chão).
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const SIM=path.resolve(__dirname,'../app/src/main/assets/www/sim.js');
const src=fs.readFileSync(SIM,'utf8'),blk=src.match(/const ART_HULLS = \{\n([\s\S]*?)\n  \};/);
const IDS=[...new Set([...(blk?[...blk[1].matchAll(/^    (\w+):/gm)].map(m=>m[1]):[]),...(process.argv[2]?process.argv[2].split(','):[])])];
(async()=>{const b=await chromium.launch();const p=await (await b.newContext()).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+path.resolve(__dirname,'../app/src/main/assets/www/index.html')+'?warn=0&guide=0');await p.waitForTimeout(300);
const r=await p.evaluate((IDS)=>{const S=48,pad=0.5,res={};
 const variants=def=>{if(def.type==='leg')return def.id==='leg'?[{ext:1,anch:'L'},{ext:1,anch:'R'}]:[{ext:1,anch:'L'}];const v=[];for(const fired of [false,true])for(const ext of [undefined,0,1])for(const t of [0,0.37,0.71])v.push({fired,ext,t});return v};
 for(const def of __dev.cfg.parts){if(!IDS.includes(def.id))continue;const W=def.w,H=def.h,cw=Math.round((W+2*pad)*S),ch=Math.round((H+2*pad)*S);const mask=new Uint8Array(cw*ch);
  for(const o of variants(def)){const cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const c=cv.getContext('2d');c.setTransform(S,0,0,-S,pad*S,(H+pad)*S);OFGfx.drawPart(c,def,W,H,o);const a=c.getImageData(0,0,cw,ch).data;for(let i=0;i<mask.length;i++)if(a[i*4+3]>40)mask[i]=1}
  // silhueta por faixas: extremos esquerdo/direito de cada faixa de altura (sobe pela esquerda, desce pela direita)
  const band=Math.max(2,Math.round(S*0.08)),L=[],R=[];
  for(let y0=0;y0<ch;y0+=band){let x0=1e9,x1=-1;const y1=Math.min(ch,y0+band);for(let y=y0;y<y1;y++)for(let x=0;x<cw;x++)if(mask[y*cw+x]){if(x<x0)x0=x;if(x>x1)x1=x}if(x1<0)continue;
   const ua=(x0/S-pad)/W,ub=((x1+1)/S-pad)/W,vt=(H-(y0/S-pad))/H,vb=(H-(y1/S-pad))/H;L.push([ua,vt],[ua,vb]);R.push([ub,vt],[ub,vb])}
  if(L.length<2)continue;
  // contorno no sentido anti-horário (v para cima): esquerda de baixo para cima? L está de cima para baixo -> desce pela esquerda, sobe pela direita
  let hu=L.concat(R.reverse()).map(([u,v])=>[Math.min(1,Math.max(0,u)),Math.min(1,Math.max(0,v))]);
  // remove pontos colineares/escada: Douglas-Peucker fechado com tolerância 0,035 m, mantendo pontos que deixariam arte para fora
  const dp=(pts,tol)=>{if(pts.length<3)return pts;const [a,b]=[pts[0],pts[pts.length-1]];let bi=-1,bd=0;for(let i=1;i<pts.length-1;i++){const p=pts[i],dx=(b[0]-a[0])*W,dy=(b[1]-a[1])*H,l=Math.hypot(dx,dy)||1e-9,d=Math.abs(dx*((a[1]-p[1])*H)-dy*((a[0]-p[0])*W))/l;if(d>bd){bd=d;bi=i}}if(bd<=tol)return [a,b];return dp(pts.slice(0,bi+1),tol).slice(0,-1).concat(dp(pts.slice(bi),tol))};
  const n2=hu.length>>1,raw=hu;for(const tol of [0.03,0.05,0.08,0.12,0.18,0.25]){hu=dp(raw.slice(0,n2+1),tol).slice(0,-1).concat(dp(raw.slice(n2).concat([raw[0]]),tol).slice(0,-1));if(hu.length<=28)break}
  const sn=x=>x<0.04?0:x>0.96?1:Math.round(x*100)/100;hu=hu.map(([u,v])=>[sn(u),sn(v)]);
  hu=hu.filter((q,i)=>{const n=hu[(i+1)%hu.length];return q[0]!==n[0]||q[1]!==n[1]});
  // preenchido (sem buracos internos) para medir o vazio da colisão
  const fill=new Uint8Array(mask.length);for(let y=0;y<ch;y++){let x0=-1,x1=-1;for(let x=0;x<cw;x++)if(mask[y*cw+x]){if(x0<0)x0=x;x1=x}if(x0>=0)for(let x=x0;x<=x1;x++)fill[y*cw+x]=1}
  // mede: arte fora / colisão vazia, novo e atual
  const meas=h=>{const m=document.createElement('canvas');m.width=cw;m.height=ch;const mc=m.getContext('2d');mc.setTransform(S,0,0,-S,pad*S,(H+pad)*S);mc.beginPath();h.forEach(([u,v],j)=>j?mc.lineTo(u*W,v*H):mc.moveTo(u*W,v*H));mc.closePath();mc.fillStyle='#fff';mc.fill();const d=mc.getImageData(0,0,cw,ch).data;let n=0,o=0,hh=0,e=0;for(let i=0;i<mask.length;i++){const ih=d[i*4+3]>128;if(mask[i]){n++;if(!ih)o++}if(ih){hh++;if(!fill[i])e++}}return[+(100*o/n).toFixed(1),+(100*e/hh).toFixed(1)]};
  res[def.id]={hull:hu,now:meas(__dev.Sim.hullOf(def)),gen:meas(hu)}}
 return res},IDS);
const lines=IDS.filter(id=>r[id]).map(id=>'    '+id+': '+JSON.stringify(r[id].hull.map(([u,v])=>[+u.toFixed(2),+v.toFixed(2)]))+',');
const out=src.replace(/(const ART_HULLS = \{\n)[\s\S]*?(\n  \};)/,(m,a,b)=>a+lines.join('\n')+b);fs.writeFileSync(SIM,out);
for(const id of IDS)if(r[id])console.log(id.padEnd(12),'arte fora / colisão vazia (%):',JSON.stringify(r[id].gen).padEnd(12),r[id].hull.length+' vértices');
console.log(er.join('|'));await b.close()})();
