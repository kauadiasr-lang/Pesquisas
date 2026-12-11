const L=require('./lib.js'),{S,G,say,el,step,cfg}=L;const fs=require('fs');
G.w=S.restore(cfg,fs.readFileSync('lunorbit2_ok.json','utf8'));G.v=G.w.active;
function evalTEI(off,dv){const w=S.restore(cfg,S.serialize(G.w));let v=w.active;
  for(let t=0;t<off;t+=Math.min(15,off-t))S.stepWorld(w,Math.min(15,off-t),{rot:0});v=w.active;
  const sp=Math.hypot(v.vx,v.vy);v.vx+=v.vx/sp*dv;v.vy+=v.vy/sp*dv;
  for(let t=0;t<4e5;t+=30){S.stepWorld(w,30,{rot:0});v=w.active;if(v.dead)return null;
    if(v.body==='terra'){const e=S.elements(w,v);return{pe:e.peAlt,bound:e.bound};}}
  return null;}
const res=[];
for(let off=0;off<3600;off+=90)for(let dv=250;dv<=330;dv+=20){const r=evalTEI(off,dv);if(r&&r.pe!=null)res.push({off,dv,pe:r.pe});}
res.sort((a,b)=>a.dv-b.dv);
console.log(res.filter(r=>r.pe>-100000&&r.pe<200000).map(r=>`${r.off}/${r.dv}:${(r.pe/1000)|0}`).join(' '));
fs.writeFileSync('tei_scan.json',JSON.stringify(res));
