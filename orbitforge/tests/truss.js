// Vigas/colunas estruturais: projeto com coluna entre dois tanques é válido, conectado, e a massa seca inclui a treliça
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg), mk = (pid, x, y, st) => ({ pid, x, y, stage: st });
const withT = [mk('pod', 1, 11, 99), mk('tank_s', 1, 9, 99), mk('truss_v', 1.5, 5, 99), mk('tank_s', 1, 3, 99), mk('eng_ion', 1, 2, 0)];
const e2 = S.validateDesign(w, { name: 'b', parts: withT });
console.log('com coluna:', e2.join('|') || 'ok');
const v = S.launch(w, { name: 'b', parts: withT }), dry = v.parts.reduce((s, p) => s + (p.def.dryMass || 0), 0);
const tr = v.parts.filter(p => p.def.id === 'truss_v').length;
const ok = !e2.length && tr === 1 && dry > 0 && D.parts.some(p => p.id === 'truss_h') && v.parts.length === 5;
console.log(ok ? 'OK   truss' : 'FAIL truss'); process.exit(ok ? 0 : 1);
