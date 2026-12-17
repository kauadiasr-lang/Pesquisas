// Física: tombar com peso assimétrico, torque de empuxo desalinhado, estabilidade aerodinâmica (aletas) e desintegração por carga lateral
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []); let ok = true; const check = (c, m) => { if (!c) ok = false; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const stack = [{ pid: 'eng_hawk', x: -1, y: 0, stage: 0 }, { pid: 'tank_l', x: -1, y: 1, stage: 99 }, { pid: 'pod', x: -1, y: 5, stage: 99 }];
// 1) peso só de um lado: tombar no solo
{ const w = S.makeWorld(cfg), v = S.launch(w, { name: 'a', parts: stack.concat([{ pid: 'tank_w', x: 1, y: 1, stage: 99 }, { pid: 'tank_w', x: 1, y: 5, stage: 99 }]) });
  for (let i = 0; i < 1500 && !v.dead; i++) S.stepWorld(w, 0.02, { rot: 0 });
  // 0.33.8: tombar não destrói por si só; a nave gira até apoiar em outro ponto (aqui o tanque lateral) e só quebra se o impacto passar do limite
  check(Math.abs(v.tilt) > 0.1 && (!v.dead || /bateu no chão/.test(v.reason)), 'peso excessivo de um lado faz a nave tombar na plataforma (inclinação ' + (v.tilt * 180 / Math.PI).toFixed(0) + '°, ' + (v.reason || 'inteira') + ')');
  const w2 = S.makeWorld(cfg), v2 = S.launch(w2, { name: 'b', parts: stack }); for (let i = 0; i < 1500; i++) S.stepWorld(w2, 0.02, { rot: 0 });
  check(!v2.dead && v2.landed, 'nave simétrica fica de pé'); }
// 2) torque aerodinâmico: sem aletas é instável (CP à frente do CM), com aletas na base volta alinhada
function aeroTest(parts, ang0) {
  const w = S.makeWorld(cfg), v = S.launch(w, { name: 't', parts }), T = w.bodies.terra, r = T.radius + 15000;
  v.landed = false; v.x = r; v.y = 0; v.vx = 0; v.vy = 250 - 0; v.vx = 0; v.ang = -Math.PI / 2 + ang0; v.angVel = 0; v.sas = 'off'; v.throttle = 0; v.age = 5;
  v.vx = 0; // sobe radialmente: velocidade ao longo de +x? (x = raio)
  v.vx = 250; v.vy = T.omega * r * 0; // movimento radial = +x
  let maxA = 0; const a0 = () => { const vang = Math.atan2(v.vy, v.vx) - Math.PI / 2; return Math.abs(((v.ang - vang + Math.PI * 3) % (2 * Math.PI)) - Math.PI); };
  for (let i = 0; i < 400 && !v.dead; i++) { S.stepWorld(w, 0.02, { rot: 0 }); maxA = Math.max(maxA, a0()); }
  return { dead: v.dead, reason: v.reason, aoa: a0(), maxA };
}
const base = [{ pid: 'eng_hawk', x: -1, y: 0, stage: 0 }, { pid: 'tank_l', x: -1, y: 1, stage: 99 }, { pid: 'pod', x: -1, y: 5, stage: 99 }];
const fins = base.concat([{ pid: 'fin', x: 1, y: 0, stage: 99 }, { pid: 'fin', x: -2, y: 0, stage: 99 }]);
const a = aeroTest(base, 0.35), b = aeroTest(fins, 0.35);
console.log('sem aletas', JSON.stringify(a)); console.log('com aletas', JSON.stringify(b));
check(b.aoa < a.aoa || a.dead, 'aletas na base reduzem o ângulo de ataque (estabilidade)');
check(!b.dead, 'nave com aletas sobrevive ao ângulo inicial');
// 3) análise de editor
{ const w = S.makeWorld(cfg), an = S.analyze(w, { parts: fins }), an0 = S.analyze(w, { parts: base });
  check(an.aeroMargin > an0.aeroMargin, 'aletas deslocam o centro de pressão para trás (margem ' + an0.aeroMargin.toFixed(2) + ' → ' + an.aeroMargin.toFixed(2) + ' m)'); }
// 4) desintegração por carga lateral: grande ângulo de ataque em alta pressão dinâmica
{ const w = S.makeWorld(cfg), v = S.launch(w, { name: 'q', parts: fins }), T = w.bodies.terra, r = T.radius + 3000;
  v.landed = false; v.x = r; v.y = 0; v.vx = 700; v.vy = 0; v.ang = -Math.PI / 2 + 1.0; v.sas = 'off'; v.age = 10;
  for (let i = 0; i < 200 && !v.dead; i++) S.stepWorld(w, 0.02, { rot: 0 });
  check(v.dead && /aerodin/.test(v.reason || ''), 'carga lateral extrema desintegra a nave (' + v.reason + ')'); }
process.exit(ok ? 0 : 1);
