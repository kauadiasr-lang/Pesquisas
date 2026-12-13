// Botão Recolher (antes de decolar) e Recuperar (pousado e parado) na barra de ações
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage(); const er = []; p.on('pageerror', e => er.push(e.message));
  await p.goto('file:///home/user/Pesquisas/orbitforge/app/src/main/assets/www/index.html?warn=0'); await p.waitForTimeout(300);
  const setup = async () => { await p.evaluate(() => { const s = __dev.save; s.mode = 'free'; s.tour = 99; s.hints = {}; s.guide = 99; s.designs = [{ name: 'L', parts: [{ pid: 'pod', x: -1, y: 5, stage: 99 }, { pid: 'tank_l', x: -1, y: 1, stage: 99 }, { pid: 'eng_vac', x: -1, y: 0, stage: 1 }, { pid: 'leg', x: 1, y: 0, stage: 99 }, { pid: 'leg', x: -2, y: 0, stage: 99 }] }]; s.cur = 0; __dev.go('build'); }); await p.waitForTimeout(300); await p.evaluate(() => __dev.act('launch', document.body)); await p.waitForTimeout(800); await p.evaluate(() => document.querySelectorAll('.overlay,.modal,.toast').forEach(e => e.remove())); await p.waitForTimeout(500); };
  const has = s => p.evaluate(s => !!document.querySelector('[data-act=' + s + ']'), '');
  await setup(); const r1 = await p.evaluate(() => !!document.querySelector('[data-act=a_recall]')), r1b = await p.evaluate(() => !!document.querySelector('[data-act=a_recover]'));
  await p.evaluate(() => { __dev.F.w.active.flew = true; }); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => !!document.querySelector('[data-act=a_recall]')), r3 = await p.evaluate(() => !!document.querySelector('[data-act=a_recover]'));
  await p.click('[data-act=a_recover]'); await p.waitForTimeout(600);
  const inBuild = await p.evaluate(() => !!document.querySelector('[data-act=launch]'));
  console.log({ r1, r1b, r2, r3, inBuild }, er.join('|') || 'sem erros');
  const ok = r1 && !r1b && !r2 && r3 && inBuild && !er.length; console.log(ok ? 'OK   recover' : 'FAIL recover'); await b.close(); process.exit(ok ? 0 : 1);
})();
