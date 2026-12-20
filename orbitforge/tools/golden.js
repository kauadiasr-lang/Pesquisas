// Regressão de física: roda cenários determinísticos no Node (sem navegador) e compara trajetórias com a referência.
// Uso: node tools/golden.js [--update] [--tol N]    (N multiplica as tolerâncias; use só ao mudar a física de propósito, com justificativa)
const fs = require('fs'), path = require('path'); const W = process.env.OF_WWW || path.resolve(__dirname, '../app/src/main/assets/www/');
const D = require(W + '/data.js'), S = require(W + '/sim.js'); const args = process.argv.slice(2), TOLK = args.includes('--tol') ? +args[args.indexOf('--tol') + 1] : 1;
const BASE = path.resolve(__dirname, 'baselines/golden.json'), cfg = () => S.buildConfig(D, []);
const mk = (w, parts, name) => S.launch(w, { name: name || 's', parts });
const circ = (w, v, alt) => { const B = w.bodies[v.body], r = B.radius + alt; v.landed = false; v.age = 10; v.x = r; v.y = 0; v.vx = 0; v.vy = Math.sqrt(B.mu / r); };
const sample = (out, w, v) => out.push([+w.t.toFixed(3), v.x, v.y, v.vx, v.vy, v.ang, v.angVel || 0, v.T, v.m, v.dead ? 1 : 0, v.landed ? 1 : 0]);
function run(seconds, dt, w, v, ctl, every, hook) { const out = []; let next = 0; const n = Math.round(seconds / dt); for (let i = 0; i < n; i++) { if (hook) hook(i * dt, w, v); S.stepWorld(w, dt, ctl || { rot: 0 }); if (w.t >= next) { sample(out, w, v); next += every; } if (v.dead) { sample(out, w, v); break; } } return out; }
const SC = {
  subida_vertical() { const w = S.makeWorld(cfg()), v = S.launch(w, D.designs[0]); v.sas = 'hold'; v.throttle = 1; S.stage(w, v); return run(90, 0.02, w, v, { rot: 0 }, 1); },
  subida_gravitacional() { const w = S.makeWorld(cfg()), v = S.launch(w, D.designs[0]); v.sas = 'hold'; v.throttle = 1; S.stage(w, v); return run(150, 0.05, w, v, { rot: 0 }, 2, (t, w, v) => { if (t > 60) v.sas = 'pro'; }); },
  orbita_circular_300km() { const w = S.makeWorld(cfg()), v = S.launch(w, D.designs[0]); circ(w, v, 300000); v.sas = 'off'; return run(12000, 2, w, v, { rot: 0 }, 200); },
  transferencia_lua() { const w = S.makeWorld(cfg()), v = S.launch(w, D.designs[0]); circ(w, v, 300000); v.sas = 'off'; v.vy *= 1.3; return run(400000, 20, w, v, { rot: 0 }, 5000); },
  reentrada_com_escudo() { const w = S.makeWorld(cfg()), T = w.bodies.terra, v = mk(w, [{ pid: 'shield', x: -1, y: 0, stage: 99 }, { pid: 'pod', x: -1, y: 0.25, stage: 99 }, { pid: 'chute', x: -1, y: 2.25, stage: 1 } /* escudo de ¼ de célula (0.35.1) */]); v.landed = false; v.age = 10; v.sas = 'pro'; const r0 = T.radius + 120000, rp = T.radius + 40000, a = (r0 + rp) / 2; v.x = r0; v.y = 0; v.vx = 0; v.vy = Math.sqrt(T.mu * (2 / r0 - 1 / a)); v.ang = Math.PI; S.stage(w, v); return run(6000, 0.05, w, v, { rot: 0 }, 20); },
  colisao_fora_do_centro() { const w = S.makeWorld(cfg()), P = [{ pid: 'pod', x: -1, y: 0, stage: 99 }, { pid: 'tank_l', x: -1, y: -4, stage: 99 }], a = mk(w, P, 'a'), b = mk(w, P, 'b'), B = w.bodies[a.body]; for (const v of [a, b]) { v.landed = false; v.ang = 0; v.angVel = 0; v.vx = v.vy = 0; v.x = 0; v.y = B.radius + 5e6; v.sas = 'off'; } b.x = a.x - 1.9; b.y = a.y + 1.5; b.vx = 1; w.t += 100; w.active = a;
    const out = []; for (let i = 0; i < 400; i++) { S.stepWorld(w, 0.05, { rot: 0 }); if (i % 20 === 0) { sample(out, w, a); sample(out, w, b); } } return out; },
  aquecimento_paineis() { const o = []; for (const ext of [0, 1]) { const w = S.makeWorld(cfg()), v = mk(w, [{ pid: 'pod', x: -1, y: 4, stage: 99 }, { pid: 'tank_l', x: -1, y: 0, stage: 99 }, { pid: 'solar_l', x: -6, y: 3, stage: 99 }, { pid: 'solar_l', x: 1, y: 3, stage: 99 }]), B = w.bodies[v.body]; v.landed = false; v.heatTol = 1e9; v.x = 0; v.y = B.radius + 45000; v.vx = 7500; v.vy = -200; v.ang = -Math.PI / 2; v.T = 300; v.sas = 'off'; for (const p of v.parts) if (p.def.type === 'solar') p.ext = ext; o.push(...run(3, 0.05, w, v, { rot: 0 }, 0.5)); } return o; },
  warp_heliocentrico() { const w = S.makeWorld(cfg()), v = S.launch(w, D.designs[0]); circ(w, v, 300000); v.sas = 'off'; const out = []; for (let i = 0; i < 400; i++) { S.stepWorld(w, 5000, { rot: 0 }); if (i % 20 === 0) { sample(out, w, v); out.push([w.t, S.sunAngleAt(w, 'terra', w.t), 0, 0, 0, 0, 0, 0, 0, 0, 0]); } } return out; }
};
const TOL = { t: 1e-9, pos: 2e-3, vel: 2e-5, ang: 1e-6, w: 1e-6, T: 1e-3, m: 1e-6 }; // folga para ruído de ponto flutuante; mudar a física de propósito exige --update
const cur = {}; for (const k in SC) cur[k] = SC[k]().map(r => r.map(x => +(+x).toPrecision(14)));
if (args.includes('--update')) { fs.writeFileSync(BASE, JSON.stringify({ when: new Date().toISOString(), scenarios: cur })); console.log('referência gravada:', Object.keys(cur).map(k => k + ' (' + cur[k].length + ')').join(', ')); process.exit(0); }
if (!fs.existsSync(BASE)) { console.log('sem referência: rode com --update'); process.exit(1); }
const ref = JSON.parse(fs.readFileSync(BASE)).scenarios; let bad = 0, worst = {};
const tolOf = i => [TOL.t, TOL.pos, TOL.pos, TOL.vel, TOL.vel, TOL.ang, TOL.w, TOL.T, TOL.m, 0, 0][i] * TOLK;
for (const k in cur) { const A = ref[k], B = cur[k]; if (!A) { console.log('FAIL', k, 'sem referência'); bad++; continue; } if (A.length !== B.length) { console.log('FAIL', k, 'número de amostras mudou', A.length, '→', B.length); bad++; continue; }
  let maxPos = 0, maxVel = 0, off = null; for (let i = 0; i < A.length && !off; i++) for (let j = 0; j < 11; j++) { const d = Math.abs(A[i][j] - B[i][j]); if (j === 1 || j === 2) maxPos = Math.max(maxPos, d); if (j === 3 || j === 4) maxVel = Math.max(maxVel, d); if (d > tolOf(j) + 1e-12 * Math.abs(A[i][j])) { off = { i, j, t: A[i][0], ref: A[i][j], now: B[i][j] }; break; } }
  worst[k] = { maxPos, maxVel }; if (off) { bad++; console.log(`FAIL ${k}: divergiu em t=${off.t}s, campo ${['t', 'x', 'y', 'vx', 'vy', 'ang', 'angVel', 'T', 'm', 'morto', 'pousado'][off.j]}: ref ${off.ref} agora ${off.now}`); } else console.log(`PASS ${k}: ${A.length} amostras, maior erro de posição ${maxPos.toExponential(2)} m, de velocidade ${maxVel.toExponential(2)} m/s`); }
const summary = bad ? bad + ' cenário(s) divergiram' : Object.keys(cur).length + ' cenários idênticos à referência'; console.log(bad ? 'GOLDEN: REPROVADO' : 'GOLDEN: OK'); 
try { const o = process.env.GOLDEN_OUT; if (o) fs.writeFileSync(o, JSON.stringify({ summary: (bad ? '❌ ' : '✅ ') + summary + ' (' + Object.keys(cur).join(', ') + ')' })); } catch (e) { }
process.exit(bad ? 1 : 0);
