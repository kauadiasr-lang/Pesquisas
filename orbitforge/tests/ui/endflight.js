// Pausar → Encerrar voo (com confirmação) volta para Montar
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage(); const er = []; p.on('pageerror', e => er.push(e.message));
  await p.goto('file:///home/user/Pesquisas/orbitforge/app/src/main/assets/www/index.html?warn=0'); await p.waitForTimeout(300);
  await p.evaluate(() => { const s = __dev.save; s.mode = 'free'; s.tour = 99; s.hints = {}; s.guide = 99; s.designs = [{ name: 'L', parts: [{ pid: 'pod', x: -1, y: 5, stage: 99 }, { pid: 'tank_l', x: -1, y: 1, stage: 99 }, { pid: 'eng_vac', x: -1, y: 0, stage: 1 }] }]; s.cur = 0; __dev.go('build'); }); await p.waitForTimeout(300);
  await p.evaluate(() => __dev.act('launch', document.body)); await p.waitForTimeout(800); await p.evaluate(() => { __dev.F.w.active.flew = true; document.querySelectorAll('.overlay,.modal,.toast').forEach(e => e.remove()); });
  await p.click('[data-act=pause]'); await p.waitForTimeout(400);
  const has = await p.evaluate(() => !!document.querySelector('[data-act=endflight]')); await p.click('[data-act=endflight]'); await p.waitForTimeout(400);
  const conf = await p.evaluate(() => !!document.querySelector('[data-act=endflight2]')); await p.click('[data-act=endflight2]'); await p.waitForTimeout(500);
  const inBuild = await p.evaluate(() => !!document.querySelector('[data-act=launch]'));
  console.log({ has, conf, inBuild }, er.join('|') || 'sem erros'); const ok = has && conf && inBuild && !er.length; console.log(ok ? 'OK   endflight' : 'FAIL endflight'); await b.close(); process.exit(ok ? 0 : 1);
})();
