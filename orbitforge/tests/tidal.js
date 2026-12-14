// Luas sem rotação ficavam com um hemisfério em noite permanente. Agora giram travadas por maré (rotação = órbita): dia e noite alternam.
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []); let ok = true; const check = (c, m) => { if (!c) ok = false; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const w = S.makeWorld(cfg), TAU = 2 * Math.PI;
check(Math.abs(TAU / w.bodies.terra.omega - 21600) < 1, 'Terra mantém 6 h de rotação');
for (const id of ['luna', 'mira', 'nix', 'eos', 'foba', 'titan']) {
  const B = w.bodies[id], P = w.bodies[B.parent], per = TAU * Math.sqrt(Math.pow(B.orbit.a, 3) / P.mu);
  check(B.omega > 0 && Math.abs(TAU / B.omega - per) / per < 1e-9, id + ': rotação travada = período orbital (' + (per / 86400).toFixed(2) + ' d)');
}
check(w.bodies.sol.omega === 0, 'a estrela segue sem rotação definida');
// um ponto fixo na superfície da Luna passa por dia E noite ao longo de um dia lunar
const L = w.bodies.luna, per = TAU / L.omega; let day = 0, night = 0;
for (let i = 0; i < 48; i++) { const t = per * i / 48, ph = 1.0 + L.omega * t, sa = S.sunAngleAt(w, 'luna', t); if (Math.cos(ph - sa) > 0.1) day++; else if (Math.cos(ph - sa) < -0.1) night++; }
check(day > 10 && night > 10, 'ponto da superfície da Luna: ' + day + ' amostras de dia e ' + night + ' de noite em um dia lunar');
process.exit(ok ? 0 : 1);
