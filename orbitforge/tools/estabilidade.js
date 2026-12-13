// Teste prolongado de estabilidade: voo contínuo alternando cenários (subida, órbita, salto de tempo, mapa, reentrada, frota),
// medindo erros, crescimento de memória (heap após GC), nós de DOM, ouvintes de evento e canvases.
// Uso: node tools/estabilidade.js [--min 10]   (padrão 3 min; no verify completo use 10)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const MIN = (() => { const i = process.argv.indexOf('--min'); return i > 0 ? +process.argv[i + 1] : 3; })();
const URL = 'file://' + path.resolve(__dirname, '../app/src/main/assets/www/index.html') + '?warn=0&guide=0';
(async () => {
  const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(URL); await p.waitForTimeout(500); await cdp.send('Performance.enable'); await cdp.send('HeapProfiler.enable');
  await p.evaluate(() => { __dev.save.mode = 'free'; __dev.go('flight'); }); await p.waitForTimeout(500);
  const snap = async () => { await cdp.send('HeapProfiler.collectGarbage'); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value])); return { heapMB: m.JSHeapUsedSize / 1048576, nodes: m.Nodes, listeners: m.JSEventListeners, docs: m.Documents, t: Date.now() }; };
  const CYCLE = [
    () => { const F = __dev.F, v = F.w.active; F.map = false; F.paused = false; F.warpI = 0; v.throttle = 1; if (v.landed) __dev.Sim.stage(F.w, v); },
    () => { const F = __dev.F, v = F.w.active, B = F.w.bodies[v.body], r = B.radius + 300000; v.throttle = 0; v.landed = false; v.x = r; v.y = 0; v.vx = 0; v.vy = Math.sqrt(B.mu / r); F.zoom = 0.0004; },
    () => { const F = __dev.F; F.map = true; F.mz = 0; F.warpI = Math.min(3, (F.w.S.warp || [1]).length - 1); },
    () => { const F = __dev.F; F.map = false; F.warpI = 0; F.zoom = 0.07; const v = F.w.active, B = F.w.bodies[v.body]; v.heatTol = 1e9; v.x = 0; v.y = B.radius + 45000; v.vx = 7500; v.vy = -200; v.T = 900; },
    () => { const F = __dev.F, w = F.w, a = w.active, B = w.bodies[a.body]; F.map = false; a.landed = false; const r = B.radius + 300000; a.x = r; a.y = 0; a.vx = 0; a.vy = Math.sqrt(B.mu / r); for (let i = 0; i < 12; i++) { const o = __dev.Sim.launch(w, { name: 'e' + i, parts: [{ pid: 'pod', x: -1, y: 0, stage: 99 }] }); o.landed = false; o.x = r + (i % 4) * 14; o.y = Math.floor(i / 4) * 14; o.vx = 0; o.vy = a.vy; } w.active = a; },
    () => { const F = __dev.F; F.map = false; __dev.go('build'); },
    () => { __dev.go('flight'); }
  ];
  const warm = await (async () => { for (const c of CYCLE.slice(0, 2)) { await p.evaluate(`(${c})()`); await p.waitForTimeout(1500); } return snap(); })();
  const t0 = Date.now(), samples = [warm]; let cyc = 0, frames = [];
  while ((Date.now() - t0) < MIN * 60000) {
    await p.evaluate(`(${CYCLE[cyc % CYCLE.length]})()`).catch(e => errs.push('cenário: ' + e.message)); cyc++;
    const fr = await p.evaluate(() => new Promise(res => { const t = []; let l = performance.now(), n = 0; const f = now => { t.push(now - l); l = now; if (++n < 90) requestAnimationFrame(f); else { t.shift(); t.sort((a, b) => a - b); res({ med: t[t.length >> 1], max: t[t.length - 1] }); } }; requestAnimationFrame(f); })); frames.push(fr);
    await p.waitForTimeout(3500); if (cyc % CYCLE.length === 0) samples.push(await snap());
  }
  const end = await snap(); samples.push(end); await browser.close();
  const growth = end.heapMB - warm.heapMB, growthPct = growth / Math.max(0.5, warm.heapMB) * 100, nodesPct = (end.nodes - warm.nodes) / Math.max(1, warm.nodes) * 100, lis = end.listeners - warm.listeners;
  const worst = Math.max(...frames.map(f => f.max)), medAll = frames.map(f => f.med).sort((a, b) => a - b)[frames.length >> 1];
  const res = [
    ['sem erros de página/console', errs.length === 0, errs.length ? [...new Set(errs)].slice(0, 2).join(' | ') : 'nenhum'],
    ['heap de JS estável (após GC)', growth < 15 && growthPct < 60, `${warm.heapMB.toFixed(1)} → ${end.heapMB.toFixed(1)} MB (${growth >= 0 ? '+' : ''}${growth.toFixed(1)} MB, ${growthPct.toFixed(0)}%)`],
    ['nós de DOM estáveis', nodesPct < 50, `${warm.nodes} → ${end.nodes} (${nodesPct.toFixed(0)}%)`],
    ['ouvintes de evento não vazam', lis < 200, `${warm.listeners} → ${end.listeners} (+${lis})`],
    ['jogo seguiu respondendo', worst < 3000, `pior quadro ${worst.toFixed(0)} ms, mediana ${medAll.toFixed(1)} ms em ${frames.length} cenários`]
  ];
  for (const [n, ok, d] of res) console.log((ok ? 'PASS ' : 'FAIL ') + n + ': ' + d);
  const ok = res.every(r => r[1]); const summary = `${MIN} min, ${cyc} trocas de cenário — ` + res.map(r => (r[1] ? '✅ ' : '❌ ') + r[0] + ' (' + r[2] + ')').join('; ');
  try { if (process.env.STAB_OUT) fs.writeFileSync(process.env.STAB_OUT, JSON.stringify({ summary, samples })); } catch (e) { }
  console.log(ok ? 'ESTABILIDADE: OK' : 'ESTABILIDADE: REPROVADO'); process.exit(ok ? 0 : 1);
})();
