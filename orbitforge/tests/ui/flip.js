// Inverter peça na horizontal/vertical no construtor; salva no projeto e vai para o voo
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage(); const er = []; p.on('pageerror', e => er.push(e.message));
  await p.goto('file:///home/user/Pesquisas/orbitforge/app/src/main/assets/www/index.html?warn=0'); await p.waitForTimeout(300);
  await p.evaluate(() => { const s = __dev.save; s.mode = 'free'; s.tour = 99; s.hints = {}; s.guide = 99; s.designs = [{ name: 'F', parts: [{ pid: 'pod', x: -1, y: 4, stage: 99 }, { pid: 'tank_l', x: -1, y: 1, stage: 99 }, { pid: 'leg', x: -2, y: -1, stage: 99 }, { pid: 'leg', x: 1, y: -1, stage: 99 }, { pid: 'eng_side', x: 2, y: 2, stage: 1, rot: 1 }] }]; s.cur = 0; __dev.go('build'); }); await p.waitForTimeout(500);
  const px = () => p.evaluate(() => { const c = document.querySelector('canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) | 0; return h; });
  const parts = () => p.evaluate(() => __dev.save.designs[0].parts.map(q => [q.fx || 0, q.fy || 0]));
  const h0 = await px();
  await p.click('[data-act=flipx]'); // sem seleção: não muda nada
  let r0 = await parts();
  await p.evaluate(() => { __dev.ui.sel = 2; }); await p.click('[data-act=flipx]'); await p.waitForTimeout(150);
  await p.evaluate(() => { __dev.ui.sel = 4; }); await p.click('[data-act=flipy]'); await p.waitForTimeout(150); // girada 90°: vertical da tela = fx da arte
  const r1 = await parts(), h1 = await px();
  await p.click('[data-act=flipy]'); await p.waitForTimeout(150); const r2 = await parts();
  await p.click('[data-act=undo]'); await p.waitForTimeout(150); const r3 = await parts();
  await p.evaluate(() => { const s = __dev.save; __dev.go('build'); }); await p.waitForTimeout(200);
  const fl = await p.evaluate(() => { try { const w = __dev.Sim.makeWorld(__dev.cfg), ip = __dev.Sim.instParts(w, { name: 'x', parts: [{ pid: 'pod', x: -1, y: 4 }, { pid: 'leg', x: -2, y: 0, fx: 1 }] }); return ip.map(q => [q.fx, q.fy]); } catch (e) { return 'ERRO ' + e.message; } });
  console.log(JSON.stringify({ r0, r1, r2, r3, fl }), er.join('|') || 'sem erros');
  const ok = r0.every(a => !a[0] && !a[1]) && r1[2][0] === 1 && r1[4][0] === 1 && r1[4][1] === 0 && h1 !== h0 && !r2[4][0] && r3[4][0] === 1 && Array.isArray(fl) && fl[1][0] === 1 && !er.length;
  console.log(ok ? 'OK   flip' : 'FAIL flip'); await b.close(); process.exit(ok ? 0 : 1);
})();
