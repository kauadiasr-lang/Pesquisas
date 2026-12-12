// Abrir/recolher painéis e pernas no construtor muda o desenho
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage(); const er = []; p.on('pageerror', e => er.push(e.message));
  await p.goto('file:///home/user/Pesquisas/orbitforge/app/src/main/assets/www/index.html?warn=0'); await p.waitForTimeout(300);
  await p.evaluate(() => { const s = __dev.save; s.mode = 'free'; s.tour = 99; s.hints = {}; s.guide = 99; s.designs = [{ name: 'F', parts: [{ pid: 'pod', x: -1, y: 4, stage: 99 }, { pid: 'tank_l', x: -1, y: 0, stage: 99 }, { pid: 'solar', x: 1, y: 2, stage: 99 }, { pid: 'solar', x: -4, y: 2, stage: 99 }, { pid: 'leg', x: 1, y: 0, stage: 99 }, { pid: 'leg', x: -2, y: 0, stage: 99 }] }]; s.cur = 0; __dev.go('build'); }); await p.waitForTimeout(500);
  const hash = () => p.evaluate(() => { const c = document.querySelector('canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 53) h = (h * 31 + d[i]) | 0; return h; });
  const shot = n => p.screenshot({ path: '/tmp/dep_' + n + '.png', clip: { x: 60, y: 430, width: 270, height: 300 } });
  const h0 = await hash(); await shot('a');
  await p.click('[data-act=dep]'); await p.waitForTimeout(200); const h1 = await hash(); await shot('b');
  await p.click('[data-act=dep]'); await p.waitForTimeout(200); const h2 = await hash(); await shot('c');
  console.log(h0, h1, h2, er.join('|') || 'sem erros');
  const ok = h1 !== h0 && h2 !== h1 && !er.length; console.log(ok ? 'OK   dep' : 'FAIL dep'); await b.close(); process.exit(ok ? 0 : 1);
})();
