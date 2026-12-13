// Regressão visual: capturas determinísticas (relógio e aleatório controlados) comparadas com a referência, pixel a pixel.
// Uso: node tools/visual.js [--update] [--thr 0.05] [--modo sync|legado] [--base DIR]
//   --thr   % máximo de pixels diferentes por cena (padrão 0.05; não afrouxar)
//   --modo  sync (padrão): captura determinística entre versões (ver docs/QA-VISUAL-SYNC.md): aleatório cosmético semeado POR QUADRO
//                 e cenas de voo capturadas no MESMO INSTANTE SIMULADO (relógio da simulação, não do navegador).
//           legado: captura original da 0.32.9 (relógio livre, aleatório em sequência) contra os PNGs originais arquivados em tools/baselines/visual-pre-etapa1 (só histórico; reprova após a Etapa 1 por desenho).
//   --base  pasta das referências (padrão: baselines/visual no modo sync; baselines/visual-pre-etapa1 no legado).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), UPDATE = args.includes('--update'), THR = args.includes('--thr') ? +args[args.indexOf('--thr') + 1] : 0.05;
const URL = 'file://' + (process.env.OF_WWW || path.resolve(__dirname, '../app/src/main/assets/www')) + '/index.html?warn=0&guide=0';
const MODO = args.includes('--modo') ? args[args.indexOf('--modo') + 1] : (process.env.OF_VISUAL_MODO || 'sync'), SYNC = MODO === 'sync';
if (UPDATE && !SYNC) { console.error('--update no modo legado é proibido: as referências originais ficam arquivadas e preservadas'); process.exit(2); }
const BASE = args.includes('--base') ? path.resolve(args[args.indexOf('--base') + 1]) : path.resolve(__dirname, SYNC ? 'baselines/visual' : 'baselines/visual-pre-etapa1'), OUT = (process.env.OF_QA_OUT || '/tmp/orbitforge-qa') + '/visual'; fs.mkdirSync(BASE, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
const SEED = () => { let s = 12345; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
// Modo sync — instrumentação só da página de teste (o jogo não muda). Três ajustes, todos no capturador:
//  1) Math.random é re-semeado no início de cada quadro: o nº de sorteios de um quadro (ex.: tremor de tela, gfx.js:729, que depende do estado)
//     não desloca os quadros seguintes.
//  2) O rAF recebe carimbos sintéticos de exatamente 1/60 s (o relógio falso do Playwright tem quadros de 16 ms, que não casam com o passo físico).
//     Assim a versão antiga (dt por quadro) e a nova (passo fixo 1/60) executam a MESMA sequência de passos.
//  3) A captura ocorre após exatamente SYNC_FRAMES quadros (o laço é parado; nada roda depois) e confere que o tempo simulado = quadros/60.
const SYNC_FRAMES = 90;
const SYNC_DRIVER = (K) => { const r = window.requestAnimationFrame.bind(window), P0 = performance.now(); window.__fr = 0; let s = 1;
  const seed = k => { s = (Math.imul(k + 1, 2654435761) ^ 0x9e3779b9) >>> 0 || 1; };
  Math.random = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  window.requestAnimationFrame = cb => r(() => { if (window.__fr >= K) return; window.__fr++; seed(window.__fr); cb(P0 + window.__fr * 1000 / 60); }); seed(0); };
const SCENES = {
  construtor: async p => { await p.evaluate(() => { __dev.save.mode = 'free'; __dev.go('build'); }); },
  voo_chao: async p => { await p.evaluate(() => { __dev.save.mode = 'free'; __dev.go('flight'); }); },
  voo_orbita: async p => { await p.evaluate(() => { __dev.save.mode = 'free'; __dev.go('flight'); const F = __dev.F, v = F.w.active, B = F.w.bodies[v.body], r = B.radius + 300000; v.landed = false; v.x = r; v.y = 0; v.vx = 0; v.vy = Math.sqrt(B.mu / r); F.zoom = 0.0004; }); },
  voo_reentrada: async p => { await p.evaluate(() => { __dev.save.mode = 'free'; __dev.go('flight'); const F = __dev.F, v = F.w.active, B = F.w.bodies[v.body]; v.landed = false; v.heatTol = 1e9; v.x = 0; v.y = B.radius + 45000; v.vx = 7500; v.vy = -200; v.T = 900; F.zoom = 0.07; }); },
  mapa: async p => { await p.evaluate(() => { __dev.save.mode = 'free'; __dev.go('flight'); const F = __dev.F, v = F.w.active, B = F.w.bodies[v.body], r = B.radius + 300000; v.landed = false; v.x = r; v.y = 0; v.vx = 0; v.vy = Math.sqrt(B.mu / r); F.map = true; F.mz = 0; }); },
  missoes: async p => { await p.evaluate(() => { __dev.save.mode = 'career'; __dev.go('missions'); }); },
  ajuda: async p => { await p.evaluate(() => { __dev.go('help'); }); }
};
const VIEWS = [['retrato', 390, 844], ['paisagem', 844, 390], ['pequeno', 320, 568]];
async function diff(page, a, b) { // devolve fração de pixels diferentes (canal > 24) e a imagem de diferença
  return page.evaluate(async ([a, b]) => { const L = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; }); const [A, B] = await Promise.all([L(a), L(b)]);
    if (A.width !== B.width || A.height !== B.height) return { frac: 1, size: true };
    const mk = i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height); }; const X = mk(A), Y = mk(B); let n = 0; const out = document.createElement('canvas'); out.width = A.width; out.height = A.height; const ox = out.getContext('2d'), od = ox.createImageData(A.width, A.height);
    for (let i = 0; i < X.data.length; i += 4) { const d = Math.max(Math.abs(X.data[i] - Y.data[i]), Math.abs(X.data[i + 1] - Y.data[i + 1]), Math.abs(X.data[i + 2] - Y.data[i + 2])); const bad = d > 24; if (bad) n++; od.data[i] = bad ? 255 : X.data[i] >> 2; od.data[i + 1] = bad ? 0 : X.data[i + 1] >> 2; od.data[i + 2] = bad ? 0 : X.data[i + 2] >> 2; od.data[i + 3] = 255; }
    ox.putImageData(od, 0, 0); return { frac: n / (X.data.length / 4), diff: out.toDataURL('image/png').split(',')[1] }; }, [a, b]);
}
(async () => {
  const browser = await chromium.launch(); const tool = await (await browser.newContext()).newPage(); let bad = 0, total = 0, worst = 0; const lines = [];
  for (const [vn, vw, vh] of VIEWS) for (const sn in SCENES) {
    const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(SEED); await p.clock.install({ time: 0 }); await p.goto(URL);  await p.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}' }); await p.clock.pauseAt(1000); await p.clock.runFor(600);
    await SCENES[sn](p);
    if (SYNC) { await p.evaluate(SYNC_DRIVER, SYNC_FRAMES); await p.clock.runFor(16 * (SYNC_FRAMES + 6)); // o relógio falso substitui o rAF no início da página: o gancho entra depois dele, após montar a cena
      const fr = await p.evaluate(() => window.__fr), fl = await p.evaluate(() => !!(window.__dev && __dev.ui && __dev.ui.screen === 'flight')); if (fl && fr !== SYNC_FRAMES) errs.push('capturador fora de sincronia: ' + fr + ' quadros');
      const st = await p.evaluate(() => { const F = window.__dev && __dev.F; return F && F.w && __dev.ui.screen === 'flight' ? F.w.t : null; });
      if (st != null && Math.abs(st - SYNC_FRAMES / 60) > 1e-6) errs.push('tempo simulado ' + st + ' ≠ ' + SYNC_FRAMES / 60); }
    else await p.clock.runFor(1500); const name = `${sn}_${vn}.png`, buf = await p.screenshot(); await ctx.close(); total++;
    const file = path.join(BASE, name); if (errs.length) { bad++; lines.push(`FAIL ${name}: ${errs.join('; ')}`); continue; } if (UPDATE || !fs.existsSync(file)) { fs.writeFileSync(file, buf); lines.push(`gravada ${name}`); continue; }
    const r = await diff(tool, fs.readFileSync(file).toString('base64'), buf.toString('base64')); worst = Math.max(worst, r.frac * 100); const pct = (r.frac * 100).toFixed(3);
    if (r.frac * 100 > THR || errs.length) { bad++; fs.writeFileSync(path.join(OUT, name), buf); if (r.diff) fs.writeFileSync(path.join(OUT, 'diff_' + name), Buffer.from(r.diff, 'base64')); lines.push(`FAIL ${name}: ${pct}% dos pixels diferentes (limite ${THR}%)${errs.length ? ', erros de página: ' + errs[0] : ''}`); } else lines.push(`PASS ${name}: ${pct}%`);
  }
  await browser.close(); console.log(lines.join('\n')); const summary = UPDATE ? total + ' capturas de referência gravadas' : `${total - bad}/${total} cenas dentro do limite de ${THR}% (pior ${worst.toFixed(3)}%)`;
  console.log(bad ? 'VISUAL: REPROVADO' : 'VISUAL: OK', '-', summary); try { if (process.env.VISUAL_OUT) fs.writeFileSync(process.env.VISUAL_OUT, JSON.stringify({ summary: (bad ? '❌ ' : '✅ ') + summary })); } catch (e) { } process.exit(bad ? 1 : 0);
})();
