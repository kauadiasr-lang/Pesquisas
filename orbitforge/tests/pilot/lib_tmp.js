const path=__dirname+'/../../app/src/main/assets/www/';
const D=require(path+'data.js'),S=require(path+'sim.js');
const cfg=S.buildConfig(D,[]);
const des=require('/tmp/claude-0/s/378376803129/scratchpad/design_station3.json');
const G={w:null,v:null,log:[]};
function say(m){const w=G.w,v=G.v;const s=`[T+${(w.t/60).toFixed(1).padStart(6)} min] ${m}`;console.log(s);G.log.push(s)}
function el(){return S.elements(G.w,G.v)}
function body(){return G.w.bodies[G.v.body]}
function alt(){return Math.hypot(G.v.x,G.v.y)-body().radius}
function step(dt){S.stepWorld(G.w,dt,{rot:0});G.v=G.w.active}
function stage(){S.stage(G.w,G.v);G.v=G.w.active}
function fuel(lo){return G.v.parts.filter(p=>p.def.type==='tank'&&(lo===undefined?true:lo?p.gy<14:p.gy>=14)).reduce((s,p)=>s+p.fuel,0)}
function clone(){const w=S.restore(cfg,S.serialize(G.w));return w}
module.exports={S,D,cfg,des,G,say,el,body,alt,step,stage,fuel,clone,path};
