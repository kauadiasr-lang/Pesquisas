// Diâmetro de 6: um lançador pesado (Colosso + tanques colossais + adaptador 6→4) é válido, tem TWR>1 e decola.
const Sim=require('../app/src/main/assets/www/sim.js'),D=require('../app/src/main/assets/www/data.js');
const cfg=JSON.parse(JSON.stringify(D.DEFAULTS||D));
const w=Sim.makeWorld(cfg);
const design={name:'Pesado',parts:[
 {pid:'eng_giant',x:-3,y:0,stage:1},{pid:'tank_xxl',x:-3,y:3,stage:99},{pid:'tank_xxl',x:-3,y:9,stage:99},
 {pid:'adapter_xl',x:-3,y:15,stage:99},{pid:'tank_xl',x:-2,y:17,stage:99},{pid:'adapter',x:-2,y:23,stage:99},{pid:'pod',x:-1,y:25,stage:99},{pid:'fin',x:-4,y:3,stage:99},{pid:'fin',x:3,y:3,stage:99}]};
let fail=0;const ck=(ok,m)=>{if(!ok){fail++;console.log('FAIL',m)}};
const errs=Sim.validateDesign(w,design);ck(!errs.length,'válido: '+errs.join('; '));
const an=Sim.analyze(w,design);ck(an&&an.thrust,'analisa');
const sa=Sim.stageAnalysis(w,design);ck(sa&&sa.length>=1,'estágios');
const f=sa[0]&&sa[0].F, m=sa[0]&&sa[0].m0; console.log('F',f,'m0',m,'TWR',f&&m?(f/(m*9.8)).toFixed(2):'?');
ck(f>0&&f/(m*9.8)>1,'TWR>1');
const cfg2=Sim.buildConfig(D,[]),w2=Sim.makeWorld(cfg2);let v=Sim.launch(w2,design);v.sas='hold';v.throttle=1;Sim.stage(w2,v);let ap=0;
for(let i=0;i<400000&&!v.dead;i++){const B=w2.bodies[v.body],r=Math.hypot(v.x,v.y),alt=r-B.radius,el=Sim.elements(w2,v),radAng=Math.atan2(v.y,v.x)-Math.PI/2;
  v.sas='hold';v.holdAng=radAng-Math.min(1.25,Math.pow(Math.max(alt,0)/60000,0.65)*1.25);
  v.throttle=(alt<30000&&Sim.surfaceSpeed(w2,v)>300+alt*0.03)?0.5:1;ap=el.apAlt;if(el.bound&&el.apAlt>=110000)break;Sim.stepWorld(w2,0.02,{rot:0});}
ck(!v.dead&&ap>=100000,'o pesado chega ao espaço (apoastro '+Math.round(ap/1000)+' km, vivo='+!v.dead+')');
console.log(fail?'FALHOU':'OK heavy');process.exit(fail?1:0);
