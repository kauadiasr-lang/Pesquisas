// 0.33.8: tombar não explode. A nave gira em torno do apoio (gravidade × braço, com a inércia dela) até outro ponto encostar; só quebra se esse
// ponto bater no chão acima do limite de impacto. Antes: passou de 35° → destruída, mesmo sem bater; e um rover numa roda só ficava em pé
// (a roda redonda contava como base de ~1 m).
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []); let ok = true; const check = (c, m) => { if (!c) ok = false; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const P = (pid, x, y) => ({ pid, x, y, stage: 99 }), deg = r => (r * 180 / Math.PI).toFixed(0) + '°';
const run = (parts, o) => { o = o || {}; const w = S.makeWorld(cfg), v = S.launch(w, { name: 't', parts }); w.active = v;
  if (o.body) { const B = w.bodies[o.body], ph = 0.4, r = S.groundR(w, B, ph) + 0.5; v.body = o.body; v.x = r * Math.cos(ph); v.y = r * Math.sin(ph); v.surf = ph - B.omega * w.t; }
  if (o.tilt) v.tilt = o.tilt; for (let i = 0; i < 900 && !v.dead; i++) S.stepWorld(w, 1 / 60, { rot: 0 }); return { v, w }; };
{ const { v } = run([P('rover_cab', -1, 2), P('wheel_l', -1, 0)]);
  check(!v.dead && Math.abs(v.tilt) > 1.2, 'rover numa roda só cai de lado, sem explodir (' + deg(v.tilt) + ')'); }
{ const { v } = run([P('rover_cab', -1, 2), P('battery_l', 1, 2), P('wheel_l', -1, 0), P('wheel_s', 2, 1)]);
  check(!v.dead && Math.abs(v.tilt) > 0.2 && Math.abs(v.tilt) < 0.6, 'roda grande + pequena: inclina até a pequena encostar e fica (' + deg(v.tilt) + ')'); }
{ const { v } = run([P('rover_cab', -1, 2), P('battery_l', -3, 2), P('battery_l', 1, 2), P('wheel_l', -3, 0), P('wheel_l', 1, 0)]);
  check(!v.dead && Math.abs(v.tilt) < 0.01, 'rover com duas rodas fica em pé'); }
const tall = [P('tank_slim', -0.5, 0), P('tank_slim', -0.5, 3), P('tank_slim', -0.5, 6), P('tank_slim', -0.5, 9), P('probe', -0.5, 12)];
{ const { v } = run(tall, { tilt: 0.3 });
  check(v.dead && /bateu no chão a (\d+\.\d)/.test(v.reason) && +/a (\d+\.\d)/.exec(v.reason)[1] > 8, 'foguete de 13 m que tomba na Terra quebra pelo impacto (' + v.reason + ')'); }
{ const { v } = run(tall, { tilt: 0.3, body: 'luna' });
  check(!v.dead && v.toppled && Math.abs(v.tilt) > 1.4, 'o mesmo foguete na Luna cai devagar e fica deitado inteiro (' + deg(v.tilt) + ')'); }
{ const { v } = run(tall, { tilt: 0.05 });
  check(!v.dead && Math.abs(v.tilt) < 0.03, 'levemente inclinado com base suficiente volta a ficar em pé (' + deg(v.tilt) + ')'); }
console.log(ok ? 'OK   tipover' : 'FAIL tipover'); process.exit(ok ? 0 : 1);
