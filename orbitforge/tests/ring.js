// Ao separar, o desacoplador axial vira uma peça solta (anel do conector); o estágio de cima e o de baixo seguem como naves próprias
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg);
const mk = (pid, x, y, st) => ({ pid, x, y, stage: st });
const v = S.launch(w, { name: 'r', parts: [mk('pod', 1, 14, 99), mk('tank_w', 0, 10, 99), mk('eng_ion', 1, 9, 2), mk('dec', 1, 8, 1), mk('tank_w', 0, 4, 99), mk('eng_big', 0, 2, 0)] });
const n0 = w.vessels.length; S.stage(w, v); S.stage(w, v); for (let i = 0; i < 40; i++) S.stepWorld(w, 0.05, { rot: 0 });
const ring = w.vessels.find(x => x.parts.length === 1 && x.parts[0].def.id === 'dec'), low = w.vessels.find(x => x !== v && x.parts.some(p => p.def.id === 'eng_big'));
console.log('naves', n0, '->', w.vessels.length, '| anel', !!ring, '| estágio de baixo', !!low, '| principal tem', v.parts.map(p => p.def.id).join(','));
const ok = !!ring && !!low && !v.parts.some(p => p.def.id === 'dec') && v.parts.some(p => p.def.id === 'eng_ion');
console.log(ok ? 'OK   ring' : 'FAIL ring'); process.exit(ok ? 0 : 1);
