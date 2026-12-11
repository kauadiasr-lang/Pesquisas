// Lançar uma segunda nave no mesmo mundo (a primeira continua em órbita/voo)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, locale: 'en-US' })).newPage(); const er = []; p.on('pageerror', e => er.push(e.message));
  await p.goto('file:///home/user/Pesquisas/orbitforge/app/src/main/assets/www/index.html?warn=0&add=1'); await p.waitForTimeout(400);
  await p.evaluate(() => { const s = __dev.save; s.mode = 'free'; s.tour = 99; s.hints = {}; s.cur = 0; s.guide = 99; __dev.go('build'); }); await p.waitForTimeout(500);
  await p.click('[data-act=launch]'); await p.waitForTimeout(500);
  await p.click('#bstage').catch(() => { }); await p.waitForTimeout(9000);
  const n1 = await p.evaluate(() => ({ n: __dev.F.w.vessels.length, t: __dev.F.w.t, id: __dev.F.w.active.id }));
  await p.evaluate(() => __dev.go('build')); await p.waitForTimeout(500);
  await p.click('[data-act=launch]'); await p.waitForTimeout(600);
  const hasModal = await p.evaluate(() => /keeping my satellites/i.test(document.body.innerText));
  await p.click('[data-act=launchadd]'); await p.waitForTimeout(900);
  const n2 = await p.evaluate(() => ({ n: __dev.F.w.vessels.filter(v => !v.dead).length, t: __dev.F.w.t, id: __dev.F.w.active.id, landed: __dev.F.w.active.landed }));
  console.log(JSON.stringify(n1), hasModal, JSON.stringify(n2), er.join('|') || 'sem erros');
  const ok = hasModal && n2.n === 2 && n2.id !== n1.id && n2.landed && n2.t >= n1.t && !er.length;
  console.log(ok ? 'OK   add' : 'FAIL add'); await b.close(); process.exit(ok ? 0 : 1);
})();
