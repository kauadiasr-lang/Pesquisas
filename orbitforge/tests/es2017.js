// Compatibilidade com WebViews antigas: todo o JS do jogo deve analisar como ES2017 (sem ??, ?., spread de objeto...). Usa acorn se houver.
const fs=require('fs'),path=require('path');let acorn=null;
for(const p of ['acorn','/opt/node-tools/node_modules/acorn']){try{acorn=require(p);break}catch(e){}}
if(!acorn){console.log('SKIP es2017 (acorn indisponível)');process.exit(0)}
const dir=path.resolve(__dirname,'../app/src/main/assets/www');let ok=true;
for(const f of fs.readdirSync(dir).filter(x=>x.endsWith('.js'))){try{acorn.parse(fs.readFileSync(path.join(dir,f),'utf8'),{ecmaVersion:2017})}catch(e){ok=false;console.log('FAIL',f,e.message)}}
console.log(ok?'OK':'FAIL');process.exit(ok?0:1);
