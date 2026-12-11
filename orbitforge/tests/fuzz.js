// Robustez: designs aleatórios (pilha + laterais) voam com controles aleatórios; nenhuma exceção nem NaN/Infinity no estado.
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []);
let seed = 12345; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const defs = cfg.parts, pick = a => a[Math.floor(rnd() * a.length)];
let bad = 0, flights = 0, rejected = 0;
for (let n = 0; n < (+process.env.N || 150); n++) {
  const w = S.makeWorld(cfg), parts = []; let y = 0;
  const k = 2 + Math.floor(rnd() * 8);
  for (let i = 0; i < k; i++) { const d = i === 0 ? defs.find(p => p.id === 'pod') : pick(defs.filter(p => p.w <= 4)); parts.push({ pid: d.id, x: 0, y, stage: rnd() < 0.3 ? 99 : Math.floor(rnd() * 4) + 1 }); y += d.h; if (rnd() < 0.2) parts.push({ pid: pick(defs).id, x: 2, y: y - 2, stage: Math.floor(rnd() * 3) + 1 }); }
  let v; try { v = S.launch(w, { name: 'f' + n, parts }); } catch (e) { if (/sobrepostas|soltos|cápsula|controle/.test(e.message)) { rejected++; continue; } bad++; console.log('FAIL launch', n, e.message); continue; }
  if (!v) continue; flights++;
  try {
    for (let t = 0; t < 1200; t++) {
      const dt = t < 600 ? 0.05 : 1;
      if (t % 40 === 0 && rnd() < 0.5) S.stage(w, w.active || v);
      S.stepWorld(w, dt, { rot: rnd() < 0.3 ? rnd() * 2 - 1 : 0, throttle: rnd() < 0.5 ? 1 : 0 });
      for (const q of w.vessels) for (const f of ['x', 'y', 'vx', 'vy', 'ang']) if (!Number.isFinite(q[f])) throw new Error('NaN em ' + f);
    }
  } catch (e) { bad++; console.log('FAIL voo', n, e.message, JSON.stringify(parts)); }
}
console.log(bad ? 'FAIL fuzz' : 'OK   fuzz (' + flights + ' voos, ' + rejected + ' projetos inválidos recusados)'); process.exit(bad ? 1 : 0);
