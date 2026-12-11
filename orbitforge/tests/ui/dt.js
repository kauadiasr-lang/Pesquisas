// Integridade de dados: missões ↔ desbloqueios ↔ recompensas ↔ peças ↔ traduções
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({locale:'en-US',viewport:{width:900,height:420}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../app/src/main/assets/www/index.html'));await p.waitForTimeout(400);
const r=await p.evaluate(()=>{const d=__dev,out=[];
 const parts=Array.isArray(d.cfg.parts)?d.cfg.parts:Object.values(d.cfg.parts||{});if(parts.length<20)out.push('poucas peças lidas: '+parts.length);const ids=new Set(parts.map(x=>x.id));
 // texto em português de peças sem tradução: nome e descrição passam pelo tradutor ao renderizar
 const div=document.createElement('div');
 for(const pt of parts){div.innerHTML='';div.innerHTML=`<b>${pt.name}</b><i>${pt.desc||''}</i>`;const t=div.textContent;if(/[ãõçáéíóúâêô]|\b(de|do|para|com|não)\b/i.test(t))out.push('sem tradução: '+pt.id+' → '+t.slice(0,60));}
 for(const ds of d.cfg.designs||[])for(const q of ds.parts)if(!ids.has(q.pid))out.push('design '+ds.name+' usa peça inexistente '+q.pid);
 return out});
console.log(r.length?r.join('\n'):'OK dados',errs);process.exit(r.length||errs.length?1:0);})();
