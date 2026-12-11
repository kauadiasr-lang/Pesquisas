// Estágio solto sem cápsula não pode continuar acelerando; "Limpar detritos" mantém só naves com comando
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg);
const des = D.designs.find(d => d.parts.some(p => p.pid === 'dec') ) || D.designs[0];
const V = S.launch(w, des); let bad = 0;
for (let i = 0; i < 6; i++) { if (!S.stage(w, V)) break; for (let k = 0; k < 40; k++) S.stepWorld(w, 0.05, { rot: 0 }); if (w.vessels.length > 1) break; }
const kids = w.vessels.filter(v => v !== V && !v.dead);
console.log('design', des.name, 'naves', w.vessels.length, 'soltas', kids.length);
if (!kids.length) { console.log('FAIL debris: nenhum estágio solto'); process.exit(1); }
for (const kd of kids) { kd.throttle = 1; for (const p of kd.parts) if (p.def.type === 'engine' && p.fuel !== undefined) p.active = true; } // jogador tenta acelerar o destroço
for (let k = 0; k < 60; k++) S.stepWorld(w, 0.05, { rot: 0 });
for (const kd of kids) { const liq = kd.parts.some(p => p.def.type === 'engine' && p.active); if (liq && (kd.throttle > 0 || kd.thrustN > 1)) { console.log('FAIL debris: estágio sem cápsula acelerando', kd.throttle, kd.thrustN); bad++; } }
console.log(bad ? 'FAIL debris' : 'OK   debris'); process.exit(bad ? 1 : 0);
