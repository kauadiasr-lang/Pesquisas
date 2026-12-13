// Benchmark reprodutível do Orbitforge (Chromium sem GPU, CPU 4× mais lento, DPR 3).
// Uso: node tools/bench.js [--runs N] [--quick] [--update-baseline] [--out DIR]
// Mede tempo de quadro (mediana/p95/pior) por cena e viewport, chamadas de canvas por quadro e o travo da 1ª entrada em voo.
// Compara com tools/baselines/bench.json e REPROVA se a mediana piorar mais que a tolerância.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), has = f => args.includes(f), val = (f, d) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : d; };
const RUNS = has('--quick') ? 1 : +val('--runs', 3), OUT = val('--out', (process.env.OF_QA_OUT || '/tmp/orbitforge-qa') + '/bench'), THROTTLE = 4, FRAMES = has('--quick') ? 90 : 150, TOL = 1.30;
const URL = 'file://' + path.resolve(__dirname, '../app/src/main/assets/www/index.html') + '?warn=0&guide=0';
const VIEWS = has('--quick') ? [[390, 844]] : [[390, 844], [844, 390], [360, 640]];
const SCENES = {
  chao: () => { },
  subida: () => { const F = __dev.F, v = F.w.active; F.paused = false; v.throttle = 1; __dev.Sim.stage(F.w, v); },
  mapa: () => { const F = __dev.F, v = F.w.active, B = F.w.bodies[v.body]; v.throttle = 0; v.landed = false; const r = B.radius + 300000; v.x = r; v.y = 0; v.vx = 0; v.vy = Math.sqrt(B.mu / r); F.map = true; F.mz = 0; },
  orbita: () => { const F = __dev.F; F.map = false; F.zoom = 0.0004; },
  reentrada: () => { const F = __dev.F, v = F.w.active, B = F.w.bodies[v.body]; F.map = false; v.landed = false; v.heatTol = 1e9; v.x = 0; v.y = B.radius + 45000; v.vx = 7500; v.vy = -200; v.T = 900; F.zoom = 0.07; },
  frota: () => { const F = __dev.F, w = F.w, a = w.active, B = w.bodies[a.body]; F.map = false; a.landed = false; a.throttle = 0; const r = B.radius + 300000; a.x = r; a.y = 0; a.vx = 0; a.vy = Math.sqrt(B.mu / r);
    for (let i = 0; i < 24; i++) { const o = __dev.Sim.launch(w, { name: 'd' + i, parts: [{ pid: 'pod', x: -1, y: 0, stage: 99 }] }); o.landed = false; o.x = r + (i % 6) * 14 - 35; o.y = Math.floor(i / 6) * 14 - 20; o.vx = a.vx; o.vy = a.vy; o.ang = i; } w.active = a; F.zoom = 0.12; }
};
const FRAMEFN = n => new Promise(res => { const t = []; let last = performance.now(), k = 0; const f = now => { t.push(now - last); last = now; if (++k < n) requestAnimationFrame(f); else { t.shift(); const s = [...t].sort((a, b) => a - b), sum = t.reduce((a, b) => a + b, 0); res({ med: s[s.length >> 1], p95: s[Math.floor(s.length * 0.95)], max: s[s.length - 1], avg: sum / t.length }); } }; requestAnimationFrame(f); });
const COUNT_INIT = () => { window.__calls = {}; const names = ['save', 'restore', 'fill', 'stroke', 'drawImage', 'fillText', 'strokeText', 'createRadialGradient', 'createLinearGradient', 'fillRect', 'arc']; const P = CanvasRenderingContext2D.prototype; for (const n of names) { const o = P[n]; window.__calls[n] = 0; P[n] = function () { window.__calls[n]++; return o.apply(this, arguments); }; } };
const med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const browser = await chromium.launch(); const rows = [], cold = [];
  const boot = async (vw, vh, init) => { const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 }); const p = await ctx.newPage(); if (init) await p.addInitScript(init); const cdp = await ctx.newCDPSession(p); const errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(URL); await p.waitForTimeout(500); return { ctx, p, cdp, errs }; };
  for (const [vw, vh] of VIEWS) {
    const perScene = {}; for (const s in SCENES) perScene[s] = [];
    for (let run = 0; run < RUNS; run++) {
      // 1ª entrada em voo (travo de montagem de arte), com página nova
      { const { ctx, p, cdp, errs } = await boot(vw, vh); await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
        await p.evaluate(() => { __dev.save.mode = 'free'; });
        const r = await p.evaluate(n => new Promise(res => { const t0 = performance.now(); __dev.go('flight'); const t = []; let last = performance.now(), k = 0; const f = now => { t.push(now - last); last = now; if (++k < n) requestAnimationFrame(f); else res({ worst: Math.max(...t), total: performance.now() - t0 }); }; requestAnimationFrame(f); }), 40);
        cold.push({ viewport: vw + 'x' + vh, worst: r.worst, errs: errs.length }); await ctx.close(); }
      const { ctx, p, cdp, errs } = await boot(vw, vh); await p.evaluate(() => { __dev.save.mode = 'free'; __dev.go('flight'); }); await p.waitForTimeout(500); await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
      for (const s in SCENES) {
        await p.evaluate(`(${SCENES[s]})()`); await p.waitForTimeout(400); const r = await p.evaluate(`(${FRAMEFN})(${FRAMES})`); perScene[s].push(r);
      }
      if (errs.length) console.log('ERROS de página:', errs.slice(0, 3)); await ctx.close();
    }
    // chamadas de canvas por quadro (passe separado, com contagem ligada)
    const { ctx, p, cdp } = await boot(vw, vh, COUNT_INIT); await p.evaluate(() => { __dev.save.mode = 'free'; __dev.go('flight'); }); await p.waitForTimeout(500); await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
    for (const s in SCENES) {
      await p.evaluate(`(${SCENES[s]})()`); await p.waitForTimeout(400);
      const c = await p.evaluate(() => new Promise(res => { for (const k in __calls) __calls[k] = 0; let n = 0; const f = () => { if (++n < 40) requestAnimationFrame(f); else { const o = {}; for (const k in __calls) o[k] = Math.round(__calls[k] / n); res(o); } }; requestAnimationFrame(f); }));
      const r = perScene[s], m = x => med(r.map(q => q[x]));
      rows.push({ scene: s, viewport: vw + 'x' + vh, avg: m('avg'), med: m('med'), p95: m('p95'), max: Math.max(...r.map(q => q.max)), fps: 1000 / m('avg'), runs: RUNS, spread: Math.max(...r.map(q => q.med)) - Math.min(...r.map(q => q.med)), calls: c.save + c.restore + c.fill + c.stroke + c.drawImage + c.fillText + c.strokeText, detail: c });
    }
    await ctx.close();
  }
  await browser.close();
  const out = { when: new Date().toISOString(), throttle: THROTTLE, frames: FRAMES, runs: RUNS, rows, cold };
  fs.writeFileSync(path.join(OUT, '..', 'bench.json'), JSON.stringify(out, null, 1)); fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'bench.json'), JSON.stringify(out, null, 1));
  for (const r of rows) console.log(`${r.scene.padEnd(10)} ${r.viewport.padEnd(8)} média ${r.avg.toFixed(1)} med ${r.med.toFixed(1)} p95 ${r.p95.toFixed(1)} pior ${r.max.toFixed(1)} fps~${r.fps.toFixed(0)} calls ${r.calls} (variação entre rodadas ${r.spread.toFixed(1)} ms)`);
  for (const c of cold) console.log('1ª entrada em voo', c.viewport, 'pior quadro', c.worst.toFixed(0), 'ms');
  const bl = path.resolve(__dirname, 'baselines/bench.json');
  if (has('--update-baseline')) { fs.writeFileSync(bl, JSON.stringify({ when: out.when, rows: rows.map(r => ({ scene: r.scene, viewport: r.viewport, avg: r.avg, med: r.med, calls: r.calls })), cold: cold.map(c => ({ viewport: c.viewport, worst: c.worst })) }, null, 1)); console.log('linha de base atualizada'); process.exit(0); }
  let bad = 0; if (fs.existsSync(bl)) { const B = JSON.parse(fs.readFileSync(bl)); for (const r of rows) { const b = B.rows.find(x => x.scene === r.scene && x.viewport === r.viewport); if (b && r.avg > b.avg * TOL + 2) { console.log(`REGRESSÃO ${r.scene} ${r.viewport}: média ${r.avg.toFixed(1)} ms > ${(b.avg * TOL + 2).toFixed(1)} ms (base ${b.avg.toFixed(1)})`); bad++; } } } else console.log('sem linha de base (use --update-baseline)');
  console.log(bad ? 'BENCH: REPROVADO' : 'BENCH: OK'); process.exit(bad ? 1 : 0);
})();
