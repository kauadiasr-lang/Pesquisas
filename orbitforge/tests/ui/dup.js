// Duplicar peça(s) no construtor
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage(); const er = []; p.on('pageerror', e => er.push(e.message));
  await p.goto('file:///home/user/Pesquisas/orbitforge/app/src/main/assets/www/index.html?warn=0'); await p.waitForTimeout(300);
  await p.evaluate(() => { const s = __dev.save; s.mode = 'free'; s.tour = 99; s.hints = {}; s.guide = 99; s.designs = [{ name: 'F', parts: [{ pid: 'pod', x: -1, y: 4, stage: 99 }, { pid: 'tank_l', x: -1, y: 0, stage: 99 }, { pid: 'leg', x: 1, y: 0, stage: 99, fx: 1 }] }]; s.cur = 0; __dev.go('build'); }); await p.waitForTimeout(500);
  const parts = () => p.evaluate(() => __dev.save.designs[0].parts.map(q => [q.pid, q.x, q.y, q.fx || 0]));
  await p.click('[data-act=dup]'); const r0 = await parts(); // sem seleção
  await p.evaluate(() => { __dev.ui.sel = 2; }); await p.click('[data-act=dup]'); await p.waitForTimeout(150); const r1 = await parts();
  await p.click('[data-act=undo]'); await p.waitForTimeout(150); const r2 = await parts();
  console.log(JSON.stringify({ r0, r1, r2 }), er.join('|') || 'sem erros');
  const ok = r0.length === 3 && r1.length === 4 && r1[3][0] === 'leg' && r1[3][3] === 1 && (r1[3][1] !== 1 || r1[3][2] !== 0) && r2.length === 3 && !er.length;
  console.log(ok ? 'OK   dup' : 'FAIL dup'); await b.close(); process.exit(ok ? 0 : 1);
})();
