// família RCS: monopropelente primeiro, mono não alimenta motor, roda de reação gira sem combustível, anel mais forte que mini
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []); let bad = 0; const f = m => { console.log('FAIL rcsfam: ' + m); bad++; };
const w = S.makeWorld(cfg);
const mk = parts => { const v = S.launch(w, { name: 'r', parts }); v.landed = false; const B = w.bodies[v.body]; v.x = 0; v.y = B.radius + 400000; v.vx = Math.sqrt(B.mu / (B.radius + 400000)); v.vy = 0; return v; };
const base = [{ pid: 'pod', x: -1, y: 4, stage: 99 }, { pid: 'tank_s', x: -1, y: 2, stage: 99 }, { pid: 'rcs_tank', x: 1, y: 3, stage: 99 }, { pid: 'rcs_ring', x: -1, y: 6, stage: 99 }];
const v = mk(base); w.active = v; const mono = v.parts.find(p => p.def.mono), main = v.parts.find(p => p.def.id === 'tank_s');
const m0 = mono.fuel, f0 = main.fuel; v.sas = 'off';
for (let i = 0; i < 100; i++) S.stepWorld(w, 0.05, { rot: 1, tx: 0, ty: 0, throttle: 0 });
if (!(mono.fuel < m0)) f('RCS não gastou monopropelente'); if (main.fuel < f0 - 1e-6) f('RCS gastou combustível principal havendo mono');
if (!(v.rcsTorque > D.parts.find(p => p.id === 'rcs').rcsTorque)) f('anel deveria ser mais forte que o RCS comum');
const ring = S.makeWorld(cfg); 
if (D.parts.find(p => p.id === 'rcs_mini').rcsTorque >= D.parts.find(p => p.id === 'rcs').rcsTorque) f('mini deveria ser mais fraco');
const eng = mk([{ pid: 'pod', x: -1, y: 3, stage: 99 }, { pid: 'tank_s', x: -1, y: 1, stage: 99 }, { pid: 'eng_hawk', x: -1, y: 0, stage: 0 }, { pid: 'rcs_tank', x: 1, y: 2, stage: 99 }]);
if (S.feedTanks(eng, eng.parts.find(p => p.def.type === 'engine')).some(t => t.def.mono)) f('tanque mono alimentou motor');
const wh = mk([{ pid: 'pod', x: -1, y: 4, stage: 99 }, { pid: 'wheel', x: -1, y: 6, stage: 99 }]); if (!(wh.torqueMax > mk([{ pid: 'pod', x: -1, y: 4, stage: 99 }]).torqueMax)) f('roda não somou giro');
console.log(bad ? 'FAIL rcsfam' : 'OK   rcsfam'); process.exit(bad ? 1 : 0);
