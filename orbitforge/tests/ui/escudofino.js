// Escudo térmico fino (0.35.1): a peça passou de 1 para ¼ de célula. Saves antigos (ver 2) e códigos de blueprint antigos
// são ajustados uma vez: o que estava em cima do escudo desce ¾ e o foguete continua inteiro (válido para lançar).
const {chromium}=require('playwright');
const URL='file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html')+'?warn=0&guide=0';
(async()=>{const b=await chromium.launch();let bad=0;const er=[];const chk=(c,m)=>{if(!c){console.log('FAIL escudofino:',m);bad++}};
const old={name:'Velho',parts:[{pid:'eng_hawk',x:-1,y:0,stage:0},{pid:'tank_s',x:-1,y:1,stage:99},{pid:'dec',x:-1,y:3,stage:1},{pid:'shield',x:-1,y:4,stage:99},{pid:'pod',x:-1,y:5,stage:99},{pid:'chute',x:-1,y:7,stage:2}]};
const p=await (await b.newContext({viewport:{width:390,height:780},isMobile:true,hasTouch:true,locale:'pt-BR'})).newPage();p.on('pageerror',e=>er.push(e.message));
await p.addInitScript(d=>{if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.setItem('orbitforge.v1',JSON.stringify({ver:2,designs:[d],mods:[],cur:0,mode:'free',tour:99,guide:99}))}},old);
await p.goto(URL);await p.waitForTimeout(500);
const r=await p.evaluate(()=>{const s=__dev.save,d=s.designs.find(x=>x.name==='Velho');if(!d)return{none:true};const y=id=>d.parts.find(q=>q.pid===id).y;
 return{ver:s.ver,h:__dev.cfg.parts.find(q=>q.id==='shield').h,sh:y('shield'),pod:y('pod'),chute:y('chute'),dec:y('dec'),err:__dev.Sim.validateDesign(__dev.Sim.makeWorld(__dev.cfg),d)}});
chk(!r.none,'projeto antigo sumiu no carregamento');
chk(r.ver===3&&r.h===0.25,'save deveria migrar para ver 3 com escudo de ¼: '+JSON.stringify(r));
chk(r.sh===4&&r.pod===4.25&&r.chute===6.25&&r.dec===3,'cápsula e paraquedas deveriam descer ¾ (escudo e o que está embaixo ficam): '+JSON.stringify(r));
chk(r.err&&!r.err.length,'projeto migrado deveria ser válido (inteiro): '+JSON.stringify(r.err));
// recarregar não ajusta de novo (migração roda uma vez só)
await p.reload();await p.waitForTimeout(500);
const r2=await p.evaluate(()=>{const d=__dev.save.designs.find(x=>x.name==='Velho');return d&&d.parts.find(q=>q.pid==='pod').y});
chk(r2===4.25,'recarregar não pode descer de novo: cápsula em '+r2);
// blueprint: código novo guarda ¼ de célula; código antigo (sem versão) é ajustado
const bp=await p.evaluate(o=>{const B=window.OFBlueprint,ids=new Set(__dev.cfg.parts.map(q=>q.id)),nw=JSON.parse(JSON.stringify(__dev.save.designs.find(x=>x.name==='Velho')));
 const a=B.decode(B.encode(nw),ids),legacy=B.decode(JSON.stringify(o),ids);if(legacy.legacy)__dev.Sim.shieldFix(legacy.design);
 const y=(d,id)=>d.parts.find(q=>q.pid===id).y;return{a:a.legacy?'legacy':y(a.design,'pod'),b:y(legacy.design,'pod'),bl:legacy.legacy}},old);
chk(bp.a===4.25,'código novo deveria manter a cápsula em 4,25: '+JSON.stringify(bp));
chk(bp.bl&&bp.b===4.25,'código antigo deveria ser ajustado para 4,25: '+JSON.stringify(bp));
chk(!er.length,'erros: '+er.join(' | '));
console.log(bad?'FAIL':'PASS escudofino: save ver 2→3 desce o que está sobre o escudo ¾ uma vez só, foguete válido; blueprint novo guarda ¼, antigo é ajustado');
await b.close();process.exit(bad?1:0)})();
