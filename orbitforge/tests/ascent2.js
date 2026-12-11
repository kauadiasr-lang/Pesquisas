// Subida completa do foguete de progressão (feasible.js) até a órbita baixa com piloto automático (gravidade + limite de q): sobra Δv para as luas.
const path=__dirname+'/../app/src/main/assets/www/';
const D=require(path+'data.js'), Sim=require(path+'sim.js');
const cfg=Sim.buildConfig(D,[]), w=Sim.makeWorld(cfg);
const src=require('fs').readFileSync(__dirname+'/feasible.js','utf8');
const des=eval('('+src.match(/const des = (\{[\s\S]*?\}\] \});/)[1]+')');
let v=Sim.launch(w,des);
const tankF=lo=>v.parts.filter(p=>p.def.type==='tank'&&(lo?p.gy<14:p.gy>=14)).reduce((s,p)=>s+p.fuel,0);
let phase='ascent',staged=false,last=-1;v.sas='hold';v.throttle=1;Sim.stage(w,v);
for(let i=0;i<600000&&!v.dead;i++){
  const B=w.bodies[v.body],r=Math.hypot(v.x,v.y),alt=r-B.radius,el=Sim.elements(w,v),ph=Math.atan2(v.y,v.x),radAng=ph-Math.PI/2;
  if(phase==='ascent'){
    if(alt<800){v.sas='hold';v.holdAng=radAng;}
    else if(Sim.surfaceSpeed(w,v)<260||alt<2500){v.sas='hold';v.holdAng=radAng-Math.min(0.45,0.08+(alt-800)/1700*0.3);}
    else v.sas='pro';
    v.throttle=(alt<35000&&Sim.surfaceSpeed(w,v)>400+alt*0.03)?0.35:1;
    if(!staged&&tankF(true)<=1){Sim.stage(w,v);staged=true;0&&console.log('vessels',w.vessels.map(q=>q.name+':'+q.dead+':'+q.parts.length+':'+(q===w.active)).join(' '));v=w.active;}
    if(el.bound&&el.apAlt>=110000){v.throttle=0;phase='coast';}
    if(staged&&tankF(false)<=0.5){console.log('sem combustível');break;}
  }else if(phase==='coast'){v.sas='pro';v.throttle=0;const vr=(v.x*v.vx+v.y*v.vy)/r;if(alt>70000&&vr<15)phase='circ';}
  else if(phase==='circ'){v.sas='pro';v.throttle=1;if(el.peAlt>90000||(el.e<0.003&&el.peAlt>60000)){v.throttle=0;phase='done';break;}if(tankF(false)<=0.5){console.log('sem comb. circ');break;}}
  Sim.stepWorld(w,0.02*((phase==='coast'&&alt>75000)?30:1),{rot:0});
}
const el = Sim.elements(w, v), rem = Math.round(Sim.currentDv(w, v) || 0);
const ok = phase === 'done' && !v.dead && el.peAlt > 80000 && rem > 3500;
console.log((ok ? 'OK   ascent2' : 'FAIL ascent2') + ' (pe ' + (el.peAlt / 1000).toFixed(0) + ' km, ap ' + (el.apAlt / 1000).toFixed(0) + ' km, Δv restante ' + rem + ' m/s)');
process.exit(ok ? 0 : 1);
