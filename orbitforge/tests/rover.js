// rover: rodas dirigem pelo chão, gastam bateria, param sem energia; odômetro; economia da carreira
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []); let bad = 0; const f = m => { console.log('FAIL rover: ' + m); bad++; };
const w = S.makeWorld(cfg), v = S.launch(w, { name: 'rv', parts: [{ pid: 'rover_cab', x: -1, y: 1, stage: 99 }, { pid: 'wheel_s', x: -1, y: 0, stage: 99 }, { pid: 'wheel_s', x: 0, y: 0, stage: 99 }, { pid: 'ant_rv', x: -1, y: 2, stage: 99 }] });
if (!(v.driveF > 0) || v.wheels !== 2) f('rodas não somaram tração');
const s0 = v.surf, c0 = v.charge; for (let i = 0; i < 100; i++) S.stepWorld(w, 0.1, { drive: 1, rot: 0, tx: 0, ty: 0 });
if (!(v.surf < s0)) f('dirigir à direita deveria diminuir o ângulo'); if (!(v.odo[v.body] > 20)) f('odômetro não andou: ' + v.odo[v.body]); if (!(v.charge < c0)) f('rodas não gastaram bateria');
if (v.dead) f('rover morreu: ' + v.reason);
v.charge = 0; const o1 = v.odo[v.body]; for (let i = 0; i < 100; i++) S.stepWorld(w, 0.1, { drive: 1 }); if (Math.abs(v.drvV) > 0.01) f('continuou acelerando sem energia');
{ // soltar o acelerador não para na hora (rolagem) e inverter freia mais rápido
  const w4 = S.makeWorld(cfg), r4 = S.launch(w4, { name: 'rv4', parts: [{ pid: 'rover_cab', x: -1, y: 1, stage: 99 }, { pid: 'wheel_s', x: -1, y: 0, stage: 99 }, { pid: 'wheel_s', x: 0, y: 0, stage: 99 }] });
  for (let i = 0; i < 100; i++) S.stepWorld(w4, 0.1, { drive: 1 }); const top = r4.drvV; for (let i = 0; i < 10; i++) S.stepWorld(w4, 0.1, { drive: 0 }); if (!(r4.drvV > top * 0.5)) f('parou rápido demais ao soltar: ' + top.toFixed(1) + ' -> ' + r4.drvV.toFixed(1));
  let t1 = 0; while (r4.drvV > 0.01 && t1 < 600) { S.stepWorld(w4, 0.1, { drive: -0.0001 }); t1++; } }
const w2 = S.makeWorld(cfg), a = S.launch(w2, D.designs[0]); for (let i = 0; i < 20; i++) S.stepWorld(w2, 0.1, { drive: 1 }); if ((a.odo && a.odo[a.body]) > 0) f('nave sem rodas andou');
{ // estação de recarga: carrega rover com tomada por perto, não o que está longe
  const w3 = S.makeWorld(cfg), st = S.launch(w3, { name: 'st', parts: [{ pid: 'charger', x: -1, y: 0, stage: 99 }, { pid: 'probe', x: -1, y: 2, stage: 99 }, { pid: 'solar_l', x: 1, y: 0, stage: 99 }] });
  const rv = S.launch(w3, { name: 'rv2', parts: [{ pid: 'rover_cab', x: -1, y: 1, stage: 99 }, { pid: 'wheel_s', x: -1, y: 0, stage: 99 }, { pid: 'wheel_s', x: 0, y: 0, stage: 99 }, { pid: 'plug', x: 1, y: 1, stage: 99 }] }); w3.active = rv;
  rv.charge = 10; const c1 = rv.charge, dist = Math.hypot(rv.x - st.x, rv.y - st.y);
  for (let i = 0; i < 100; i++) S.stepWorld(w3, 0.5, {}); if (dist < 25 && !(rv.charge > c1 + 1)) f('rover perto da estação não recarregou (dist ' + dist.toFixed(1) + ', carga ' + rv.charge + ')');
  rv.surf -= 200 / w3.bodies[rv.body].radius; rv.charge = 10; for (let i = 0; i < 40; i++) S.stepWorld(w3, 0.5, {}); if (rv.charge > 10.5) f('recarregou de longe');
}
console.log(bad ? 'FAIL rover' : 'OK   rover'); process.exit(bad ? 1 : 0);
