const path=__dirname+'/../app/src/main/assets/www/';
const D=require(path+'data.js'),S=require(path+'sim.js');
const cfg=S.buildConfig(D,[]),w=S.makeWorld(cfg);
const des={name:'Apollo-ish',parts:[
 {pid:'eng_big',x:-2,y:0,stage:1},{pid:'tank_xl',x:-2,y:2,stage:99},{pid:'tank_xl',x:-2,y:8,stage:99},
 {pid:'dec',x:-1,y:14,stage:2},{pid:'eng_vac',x:-1,y:15,stage:2},{pid:'tank_l',x:-1,y:16,stage:99},{pid:'tank_l',x:-1,y:20,stage:99},{pid:'tank_l',x:-1,y:24,stage:99},
 {pid:'shield',x:-1,y:28,stage:99},{pid:'pod',x:-1,y:28.25,stage:99},{pid:'chute',x:-1,y:30.25,stage:3},
 {pid:'leg',x:1,y:15,stage:99},{pid:'rtg',x:1,y:22,stage:99},{pid:'leg',x:-2,y:15,stage:99}]};
const errs=S.validateDesign(w,des);console.log('erros:',errs.join('|')||'ok');
const rows=S.stageAnalysis(w,des);console.log(JSON.stringify(rows.map(r=>({dv:Math.round(r.dv),twr:+(r.twrSL||0).toFixed(2),m:Math.round(r.m||0)}))));
console.log('Δv total',rows.reduce((a,r)=>a+r.dv,0).toFixed(0));
module.exports=des;
