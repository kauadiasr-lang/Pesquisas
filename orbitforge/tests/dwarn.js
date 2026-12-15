// Avisos de projeto (não bloqueiam): motor fora de estágio e motor sem tanque
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg); let ok = true; const check = (c, m) => { if (!c) ok = false; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const P = (pid, x, y, stage = 99) => ({ pid, x, y, stage });
const W = parts => S.designWarnings(w, { name: 't', parts });
check(W([P('eng_hawk', -1, 0, 1), P('tank_l', -1, 1), P('pod', -1, 5)]).length === 0, 'foguete normal: sem aviso');
check(W([P('eng_hawk', -1, 0, 99), P('tank_l', -1, 1), P('pod', -1, 5)]).some(m => /estágio/.test(m)), 'motor sem estágio: avisa');
check(W([P('eng_hawk', -1, 0, 1), P('pod', -1, 1)]).some(m => /sem tanque/.test(m)), 'motor ligado direto à cápsula (sem tanque): avisa');
check(W([P('pod', -1, 0)]).length === 0, 'sonda sem motor: sem aviso');
process.exit(ok ? 0 : 1);
