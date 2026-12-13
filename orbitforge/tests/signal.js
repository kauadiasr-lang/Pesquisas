// Cadeia de sinal Luna: parabólica na Luna + relé parabólico na órbita da Terra liga; antena pequena ou relé do lado oposto não
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), mk = (pid, x, y) => ({ pid, x, y, stage: 99 }), w = S.makeWorld(cfg), L = w.bodies.luna, T = w.bodies.terra;
const lp = S.bodyAbs(w, L, w.t), tp = S.bodyAbs(w, T, w.t), ul = Math.hypot(lp.x - tp.x, lp.y - tp.y), dx = (lp.x - tp.x) / ul, dy = (lp.y - tp.y) / ul;
const mkv = (ant, body, x, y) => { const v = S.launch(w, { name: ant, parts: [mk('pod', -1, 2), mk(ant, -1, 4), mk('tank_s', -1, 0)] }); v.body = body; v.x = x; v.y = y; v.vx = 0; v.vy = 0; v.landed = false; v.age = 10; v.charge = 400; return v; };
const run = (pa, ra, ang) => { w.vessels = []; const pv = mkv(pa, 'luna', -dx * L.radius, -dy * L.radius); pv.landed = true; const vs = [pv];
  if (ra) { const r = 2.6e6, c = Math.cos(ang), s = Math.sin(ang); vs.push(mkv(ra, 'terra', r * (c * dx - s * dy), r * (s * dx + c * dy))); } w.vessels = vs; w.active = pv; w._cn = null; return S.hasSignal(w, pv); };
const r = [run('ant_l', null), run('ant_l', 'ant_l', 0), run('ant_s', 'ant_l', 0), run('ant_l', 'ant_l', Math.PI), run('ant_l', 'ant_l', Math.PI / 2)];
console.log(r.join(' '));
const ok = !r[0] && r[1] && !r[2] && !r[3] && r[4]; console.log(ok ? 'OK   signal' : 'FAIL signal'); process.exit(ok ? 0 : 1);
