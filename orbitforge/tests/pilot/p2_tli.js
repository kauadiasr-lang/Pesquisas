const L=require('./lib.js'),{S,G,say,el,alt,step,stage,cfg}=L;const fs=require('fs');
G.w=S.restore(cfg,fs.readFileSync('leo.json','utf8'));G.v=G.w.active;
const T=G.w.bodies.terra,moon=G.w.bodies.luna,R2=moon.orbit.a;
say(`Retomando em órbita: Pe ${(el().peAlt/1000).toFixed(0)} km, Ap ${(el().apAlt/1000).toFixed(0)} km`);
// planejamento sobre cópias do mundo (como a linha de trajetória prevista do mapa): quando começar a queima e quanto empurrar
function evalPlan(offset,dvPlan){
  const w=S.restore(cfg,S.serialize(G.w));let v=w.active;
  for(let t=0;t<offset;t+=Math.min(10,offset-t))S.stepWorld(w,Math.min(10,offset-t),{rot:0});
  const sp=Math.hypot(v.vx,v.vy);v.vx+=v.vx/sp*dvPlan;v.vy+=v.vy/sp*dvPlan;
  let minD=1e99,t=0,res={enc:false};
  while(t<8*86400/10&&!v.dead){S.stepWorld(w,20,{rot:0});t+=20;v=w.active;
    const m=S.bodyRel(w,moon,w.t);
    if(v.body==='luna'){const e=S.elements(w,v);return{enc:true,pe:e.peAlt,when:t,offset,dvPlan,hz:e.hz};}
    minD=Math.min(minD,Math.hypot(v.x-m.x,v.y-m.y));if(t>1.3*Math.PI*Math.sqrt(Math.pow((T.radius+R2)/2+1,3)/T.mu)+20000)break;}
  return{enc:false,minD,offset,dvPlan};
}
const tw=S.transferWindow(G.w,G.v,moon);say(`Janela de transferência para a Luna em ~${(tw/60).toFixed(0)} min (fórmula do mapa)`);
let best=null;const all=[];
for(let o=Math.max(0,tw-300);o<=tw+400;o+=6){for(let dv=860;dv<=860;dv+=10){const r=evalPlan(o,dv);if(r.enc){all.push(r);if(r.pe>30000&&r.pe<300000&&(!best||Math.abs(r.pe-90000)<Math.abs(best.pe-90000)))best=r;}}}
console.log(all.map(r=>`${r.offset}/${r.dvPlan}:pe${(r.pe/1000)|0}`).join(' '));console.log('melhor plano',JSON.stringify(best));
fs.writeFileSync('plan_tli.json',JSON.stringify(best));
