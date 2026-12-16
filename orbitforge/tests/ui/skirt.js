// Carenagem em cunha (transição de largura) só entre dois trechos de casco em pé e centrados (0.32.39).
// Antes ela aparecia em qualquer junção vertical com mudança de largura: motor sob tanque, cápsula/cone/paraquedas em cima,
// adaptador (que já é cônico), pernas, peças deitadas ou fora do eixo.
const {chromium}=require('playwright');
const URL='file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0&guide=0';
(async()=>{const b=await chromium.launch();let bad=0;const er=[];const chk=(c,m)=>{if(!c){console.log('FAIL skirt:',m);bad++}};
const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();p.on('pageerror',e=>er.push(e.message));
await p.goto(URL);await p.waitForTimeout(300);
const r=await p.evaluate(()=>{if(!OFGfx.skirtPair)return{err:'sem skirtPair'};const S=__dev.Sim,w=S.makeWorld(__dev.cfg);
 // base: tanque largo (4 m) em x -2..2, y 0..4; peça de cima apoiada em y=4 (ou embaixo, terminando em y=0)
 const top=(pid,x,o)=>({name:'t',parts:[{pid:'tank_w',x:-2,y:0},Object.assign({pid,x,y:4},o||{})]});
 const bot=(pid,x,h,o)=>({name:'t',parts:[{pid:'tank_w',x:-2,y:0},Object.assign({pid,x,y:-h},o||{})]});
 const n=d=>{const js=S.joints(S.instParts(w,d));return{js:js.length,on:js.filter(j=>OFGfx.skirtPair(j)&&Math.abs(j.wA-j.wB)>=0.3).length}};
 return{
  tanque:n(top('tank_l',-1)), tanqueBaixo:n(bot('tank_l',-1,4)), xxl:n({name:'t',parts:[{pid:'tank_w',x:-2,y:0},{pid:'tank_xxl',x:-3,y:4}]}),
  srb:n(top('srb',-1)), bateria:n(top('battery_l',-1)),
  motor:n(bot('eng_hawk',-1,1)), capsula:n(top('pod',-1)), cone:n(top('nose',-0.5)), chute:n(top('chute_s',-0.5)),
  adaptador:n({name:'t',parts:[{pid:'tank_w',x:-2,y:0},{pid:'adapter',x:-2,y:4},{pid:'tank_l',x:-1,y:6}]}),
  deitado:n(top('tank_l',-2,{rot:1})), foraDoEixo:n(top('tank_s',-2)), perna:n(bot('leg_t2',-0.5,3)), viga:n(top('truss_v3',-0.5))}});
chk(!r.err,r.err);
if(!r.err){
 for(const k of ['tanque','tanqueBaixo','xxl','srb','bateria'])chk(r[k].js>0&&r[k].on===1,'deveria ter cunha ('+k+'): '+JSON.stringify(r[k]));
 for(const k of ['motor','capsula','cone','chute','adaptador','deitado','foraDoEixo','perna','viga'])chk(r[k].on===0,'não deveria ter cunha ('+k+'): '+JSON.stringify(r[k]));
 chk(r.motor.js>0&&r.capsula.js>0,'as junções existem (só a cunha some): '+JSON.stringify([r.motor,r.capsula]))}
chk(!er.length,'erros: '+er.join(' | '));
await b.close();console.log(bad?'skirt: '+bad+' falha(s)':'skirt: OK');process.exit(bad?1:0)})();
