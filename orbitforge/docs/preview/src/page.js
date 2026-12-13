function cv(el,w,h,css){const d=2;el.width=w*d;el.height=h*d;if(css!==false){el.style.width=w+'px';el.style.height=h+'px'}const c=el.getContext('2d');c.scale(d,d);c.lineJoin='round';c.lineCap='round';return c}
function part(el,id,ext){const c=cv(el,96,120,false);CONCEPT[id](c,ext)}
const PARTS=[
 ['Perna telescópica','Fundação · Terra','Estende em comprimento (3 tamanhos) e recolhe. Muda altura, base de apoio e tolerância de pouso.','leg'],
 ['Aleta de grade','Fundação · Terra','Superfície móvel: guia o estágio na atmosfera sem gastar combustível; permite pousar um estágio de volta.','grid'],
 ['Escudo inflável','Fundação · Terra','Fica compacto e infla antes da reentrada: proteção alta com pouca massa.','hiad'],
 ['Perfurador de regolito','Pioneiro lunar','No solo, extrai pedra e gelo (gasta energia) para encher o funil.','drill'],
 ['Refinaria ISRU','Pioneiro lunar','Transforma o material extraído em combustível. Muita energia: combine com painéis.','isru'],
 ['Guincho com cabo','Pioneiro lunar','Puxa rover ou carga até 60 m e prende em outra nave: monta bases.','winch'],
 ['Lançador eletromagnético','Pioneiro lunar','Lança cargas leves à órbita sem combustível, só energia.','rail'],
 ['Arpão de ancoragem','Salto · luas minúsculas','Prende um cabo em corpos de gravidade quase nula: pouso sem motor.','harpoon'],
 ['Rotor','Voo local · Nix e Titã','Levanta a nave na atmosfera densa (drone); limitado pela bateria.','rotor'],
 ['Coletor de gás','Gigantes · Jovo e Glacia','Em voo baixo na atmosfera de um gigante, coleta combustível.','scoop']];
const pg=document.getElementById('pg');
(function(){const d=document.createElement('div');d.className='pc';d.style.gridColumn='1/-1';d.innerHTML='<div style="display:flex;gap:6px"><canvas></canvas><canvas></canvas><canvas></canvas></div><div><h3>Perna telescópica: 3 comprimentos</h3><div class="st2">Curta · Média · Longa</div><p>Corrige a limitação atual (a perna só gira para fora): aqui os tubos <i>deslizam</i> uns dentro dos outros, com anéis de trava dourados.</p></div>';pg.appendChild(d);[0,.5,1].forEach((e,i)=>part(d.querySelectorAll('canvas')[i],'leg',e))})();
PARTS.forEach(p=>{const d=document.createElement('div');d.className='pc';d.innerHTML='<canvas></canvas><div><h3>'+p[0]+'</h3><div class="st2">'+p[1]+'</div><p>'+p[2]+'</p></div>';pg.appendChild(d);part(d.querySelector('canvas'),p[3],.7)});
[['cs1','leg',.8],['cs2','grid'],['cs3','hiad'],['cs4','drill'],['cs5','isru'],['cs6','winch'],['cn1','leg',.8],['cn2','grid'],['cn3','hiad']].forEach(a=>part(document.getElementById(a[0]),a[1],a[2]));
function replay(el){el.classList.remove('go');void el.offsetWidth;el.classList.add('go')}
function playN(){replay(document.getElementById('n1'));setTimeout(()=>replay(document.getElementById('n2')),4400)}
function playBig(){replay(document.getElementById('n3'))}
setTimeout(playN,600);
