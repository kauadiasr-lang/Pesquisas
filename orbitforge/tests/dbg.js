const path='../app/src/main/assets/www/';
const D=require(path+'data.js'), Sim=require(path+'sim.js');
const w=Sim.makeWorld(Sim.buildConfig(D,[])), v=Sim.launch(w,D.designs[0]);
v.sas='hold'; v.throttle=1; Sim.stage(w,v);
for(let i=0;i<20*50;i++) Sim.stepWorld(w,0.02,{rot:0});
console.log('antes',v.m.toFixed(0),v.stageIdx,v.stages);
// forçar separação
v.parts.filter(p=>p.gy>=1&&p.gy<9&&p.def.type==='tank').forEach(p=>p.fuel=0);
Sim.stage(w,v); console.log('após dec: vessels',w.vessels.length, w.vessels.map(x=>[x.name,x.m.toFixed(0),x.parts.map(p=>p.def.id).join(',')]));
console.log('v main parts', v.parts.map(p=>p.def.id+':'+p.active), 'stageIdx',v.stageIdx);
Sim.stage(w,v); console.log('após vac:', v.parts.map(p=>p.def.id+':'+p.active));
for(let i=0;i<10*50;i++) Sim.stepWorld(w,0.02,{rot:0});
console.log('thrust',v.thrustN,'m',v.m.toFixed(0), 'fuel', v.parts.filter(p=>p.def.type==='tank').map(p=>p.fuel.toFixed(0)));
