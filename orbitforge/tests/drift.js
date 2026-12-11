// Estabilidade numérica: órbita circular de 300 km por ~1 dia de jogo com passos de aceleração de tempo; a altitude não pode derivar
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg), T = w.bodies.terra;
const v = S.launch(w, { name: 's', parts: [{ pid: 'probe', x: 0, y: 0, stage: 99 }, { pid: 'solar', x: 1, y: 0, stage: 99 }] });
const r = T.radius + 3e5; v.landed = false; v.sas = 'off'; v.x = r; v.y = 0; v.vx = 0; v.vy = Math.sqrt(T.mu / r); v.age = 100;
let maxdev = 0, t = 0; const dts = [0.05, 5, 50, 500];
for (const dt of dts) { const n = Math.round(21600 / dt); for (let i = 0; i < n; i++) { S.stepWorld(w, dt, { rot: 0 }); t += dt; maxdev = Math.max(maxdev, Math.abs(Math.hypot(v.x, v.y) - r)); } console.log('dt', dt, 'altitude', ((Math.hypot(v.x, v.y) - T.radius) / 1000).toFixed(3), 'km, desvio máx', maxdev.toFixed(1), 'm'); }
const ok = !v.dead && maxdev < 2000; console.log(ok ? 'OK   drift' : 'FAIL drift'); process.exit(ok ? 0 : 1);
