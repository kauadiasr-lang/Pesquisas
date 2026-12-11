const L=require('./lib.js'),{S,G,say,el,alt,step,stage,fuel,des,cfg}=L;
G.w=S.makeWorld(cfg);G.v=S.launch(G.w,des);
const tankF=lo=>G.v.parts.filter(p=>p.def.type==='tank'&&(lo?p.gy<14:p.gy>=14)).reduce((s,p)=>s+p.fuel,0);
let phase='ascent',staged=false,rep=0;
G.v.sas='hold';G.v.throttle=1;say('Acendendo motores — foguete de 2 estágios na plataforma');stage();
for(let i=0;i<900000&&!G.v.dead;i++){
  const v=G.v,w=G.w,B=w.bodies[v.body],r=Math.hypot(v.x,v.y),a=r-B.radius,e=el(),ph=Math.atan2(v.y,v.x),radAng=ph-Math.PI/2;
  if(w.t>=rep){rep+=60;if(phase!=='done')say(`${phase}: alt ${(a/1000).toFixed(1)} km, vel ${S.surfaceSpeed(w,v).toFixed(0)} m/s, Ap ${(e.apAlt/1000).toFixed(0)} km, comb. estágio atual ${(staged?tankF(false):tankF(true)).toFixed(0)} kg`)}
  if(phase==='ascent'){
    if(a<800){v.sas='hold';v.holdAng=radAng;}
    else if(S.surfaceSpeed(w,v)<260||a<2500){v.sas='hold';v.holdAng=radAng-Math.min(0.45,0.08+(a-800)/1700*0.3);}
    else v.sas='pro';
    v.throttle=(a<35000&&S.surfaceSpeed(w,v)>400+a*0.03)?0.35:1;
    if(!staged&&tankF(true)<=1){say('Estágio 1 vazio: separando e acendendo o motor a vácuo');stage();staged=true;stage();}
    if(e.bound&&e.apAlt>=110000){v.throttle=0;phase='coast';say('Apoastro de 110 km atingido: motor desligado, planando até o apoastro');}
  }else if(phase==='coast'){v.sas='pro';v.throttle=0;const vr=(v.x*v.vx+v.y*v.vy)/r;if(a>70000&&vr<15){phase='circ';say('No apoastro: queima de circularização');}}
  else if(phase==='circ'){v.sas='pro';v.throttle=1;if(e.peAlt>90000||(e.e<0.003&&e.peAlt>60000)){v.throttle=0;phase='done';say(`Em órbita baixa: Pe ${(e.peAlt/1000).toFixed(0)} km, Ap ${(e.apAlt/1000).toFixed(0)} km`);break;}}
  step(0.02*((phase==='coast'&&a>75000)?30:1));
}
const fs=require('fs');fs.writeFileSync('leo.json',S.serialize(G.w));console.log('Δv restante',Math.round(S.currentDv(G.w,G.v)),'| mass',Math.round(G.v.m),'| dead',G.v.dead);
