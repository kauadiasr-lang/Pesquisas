// Auto-estágios reproduz a numeração dos projetos padrão e o foguete resultante chega à órbita/pousa como o original.
const path='../app/src/main/assets/www/';
const D=require(path+'data.js'), S=require(path+'sim.js');
let ok=true; const check=(c,m)=>{ if(!c) ok=false; console.log((c?'PASS ':'FAIL ')+m); };
const w=S.makeWorld(S.buildConfig(D,[]));
for(const d0 of D.designs){ if(d0.noAuto) continue; // exemplos com numeração própria de estágios
  const orig=d0.parts.map(p=>p.pid+':'+p.stage), d=JSON.parse(JSON.stringify(d0)); d.parts.forEach(p=>{p.stage=99});
  S.autoStage(w,d); const got=d.parts.map(p=>p.pid+':'+p.stage);
  const stagesOnly=a=>a.filter(x=>!/:99$/.test(x));
  const norm=a=>a.map(x=>{const [pid,s]=x.split(':');return pid+':'+(+s>=99?'-':s)}).join(' ');
  // chute_l no Beta: original 3, auto = max(top, 3) = 3 ; fins etc. permanecem 99
  console.log(d0.name,'\n  orig',norm(orig),'\n  auto',norm(got));
  check(norm(orig)===norm(got),'auto‑estágios reproduz "'+d0.name+'"');
}
process.exit(ok?0:1);
