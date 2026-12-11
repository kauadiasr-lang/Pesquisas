const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [name,val] of [['lixo','{{not json'],['vazio','{}'],['designs inválidos','{"designs":"x","cur":5}'],['sem mods','{"designs":[{"name":"a","parts":[]}],"cur":9}'],['partes inválidas','{"designs":[{"name":"a","parts":[{"pid":"nope","x":0,"y":0}]}],"cur":0}'],['voo corrompido','']]){
 const ctx=await b.newContext({locale:'pt-BR',viewport:{width:800,height:360}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(([n,v])=>{ if(n==='voo corrompido'){localStorage.setItem('orbitforge.flight','{"v":1,"w":"garbage"}');} else localStorage.setItem('orbitforge.v1',v)},[name,val]);
 await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(500);
 let extra='';
 if(name==='voo corrompido'){ await p.click('[data-act=fresume]').catch(()=>{}); await p.waitForTimeout(300); extra=' toast='+await p.textContent('#toast'); }
 console.log(name,'-> designs:',await p.evaluate(()=>__dev.save.designs&&__dev.save.designs.length),'erros:',errs.length?errs:'nenhum',extra);
 await ctx.close();}
await b.close();})();
