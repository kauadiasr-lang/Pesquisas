// Viagem a Eos: impulso de transferência (Hohmann) na órbita baixa e aceleração de tempo até entrar na esfera de influência
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg), T = w.bodies.terra, E = w.bodies.eos;
const r1 = T.radius + 3e5, r2 = E.orbit.a, a = (r1 + r2) / 2, tof = Math.PI * Math.sqrt(a ** 3 / T.mu), nE = Math.sqrt(T.mu / r2 ** 3);
const phaseNeeded = Math.PI - nE * tof; // fase de Eos para encontrar a sonda no apoastro (só no cenário de teste)
const w2 = S.makeWorld(Object.assign({}, cfg, { bodies: cfg.bodies.map(b => b.id === 'eos' ? Object.assign({}, b, { orbit: Object.assign({}, b.orbit, { phase: phaseNeeded }) }) : b) }));
const v2 = S.launch(w2, { name: 'sonda', parts: [{ pid: 'probe', x: 0, y: 0, stage: 99 }, { pid: 'solar', x: 1, y: 0, stage: 99 }] });
v2.landed = false; v2.sas = 'off'; v2.ang = 0; v2.angVel = 0; v2.x = r1; v2.y = 0; const vp = Math.sqrt(T.mu * (2 / r1 - 1 / a)); v2.vx = 0; v2.vy = vp;
let entered = false, minD = 1e99, t = 0;
for (let i = 0; i < 400000 && !v2.dead; i++) { S.stepWorld(w2, 20, { rot: 0 }); t += 20; if (v2.body === 'eos') { entered = true; break; } if (t > tof * 1.3) break; }
console.log('SOI de Eos atingida', entered, 'em', (t / 3600).toFixed(1), 'h (previsto', (tof / 3600).toFixed(1), 'h)', 'corpo atual', v2.body, 'vivo', !v2.dead);
const ok = entered && !v2.dead; console.log(ok ? 'OK   eostrip' : 'FAIL eostrip'); process.exit(ok ? 0 : 1);
