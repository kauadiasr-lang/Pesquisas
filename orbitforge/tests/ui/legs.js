// Botão de abrir/recolher pernas durante o voo (0.32.34: pousada, não recolhe — a nave está apoiada nelas; o vaivém é testado no ar)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage(); const er = []; p.on('pageerror', e => er.push(e.message));
  await p.goto('file:///home/user/Pesquisas/orbitforge/app/src/main/assets/www/index.html?warn=0'); await p.waitForTimeout(300);
  await p.evaluate(() => { const s = __dev.save; s.mode = 'free'; s.tour = 99; s.hints = {}; s.guide = 99; s.designs = [{ name: 'L', parts: [{ pid: 'pod', x: -1, y: 5, stage: 99 }, { pid: 'tank_l', x: -1, y: 1, stage: 99 }, { pid: 'eng_vac', x: -1, y: 0, stage: 1 }, { pid: 'leg', x: 1, y: 0, stage: 99 }, { pid: 'leg', x: -2, y: 0, stage: 99 }] }]; s.cur = 0; __dev.go('build'); }); await p.waitForTimeout(400);
  await p.evaluate(() => __dev.act('launch', document.body)); await p.waitForTimeout(800);
  await p.evaluate(() => { document.querySelectorAll('.overlay,.modal,.toast').forEach(e => e.remove()); });
  await p.waitForTimeout(600);
  const lr0 = await p.evaluate(() => __dev.F.w.active.landed); await p.click('[data-act=a_legs]'); await p.waitForTimeout(300); const lr1 = await p.evaluate(() => __dev.F.w.active.legsWant); // pousada: recusa
  await p.evaluate(() => { const v = __dev.F.w.active, B = __dev.F.w.bodies[v.body]; v.landed = false; v.x = 0; v.y = B.radius + 3000; v.vx = 0; v.vy = 0; }); await p.waitForTimeout(300);
  const has = await p.evaluate(() => !!document.querySelector('[data-act=a_legs]'));
  const lab = () => p.evaluate(() => (document.querySelector('[data-act=a_legs]') || {}).textContent);
  const l0 = await lab(); await p.click('[data-act=a_legs]'); await p.waitForTimeout(400);
  const w1 = await p.evaluate(() => __dev.F.w.active.legsWant), l1 = await lab();
  await p.click('[data-act=a_legs]'); await p.waitForTimeout(400);
  const w2 = await p.evaluate(() => __dev.F.w.active.legsWant), l2 = await lab();
  await p.click('[data-act=a_legs]'); await p.waitForTimeout(400); const w3 = await p.evaluate(() => __dev.F.w.active.legsWant);
  console.log(lr0, lr1, has, [l0, l1, l2], w1, w2, w3, er.join('|') || 'sem erros');
  const ok = lr0 === true && lr1 !== false && has && w1 !== w2 && w2 !== w3 && l1 !== l0 && l2 !== l1 && !er.length; console.log(ok ? 'OK   legs' : 'FAIL legs'); await b.close(); process.exit(ok ? 0 : 1);
})();
