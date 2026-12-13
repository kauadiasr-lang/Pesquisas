// Alvo no mapa + previsão do nó (atmosfera, encontro/erro com a lua)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ locale: 'en-US', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage(); const er = []; p.on('pageerror', e => er.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../../app/src/main/assets/www/index.html') + '?warn=0'); await p.waitForTimeout(400);
  await p.click('[data-act=launch]'); await p.waitForTimeout(500);
  await p.evaluate(() => { const v = __dev.F.w.active, B = __dev.F.w.bodies[v.body], r = B.radius + 120000, a = Math.PI / 2, sp = Math.sqrt(B.mu / r); v.x = r * Math.cos(a); v.y = r * Math.sin(a); v.vx = -sp; v.vy = 0; v.landed = false; v.age = 20; __dev.F.paused = false; }); await p.waitForTimeout(500);
  await p.click('[data-act=map]'); await p.waitForTimeout(400);
  await p.evaluate(() => { __dev.act('node', document.body); __dev.F.nodeCol = false; }); await p.waitForTimeout(400);
  const clk = async sel => { await p.waitForSelector(sel, { state: 'attached', timeout: 8000 }); await p.evaluate(s => document.querySelector(s).click(), sel); };
  const txt = () => p.evaluate(() => (document.querySelector('.npred') || {}).textContent || '');
  const hasBtn = await p.evaluate(() => !!document.querySelector('#nodepan [data-act=mtgt][data-id=luna]')); // marcar a lua direto no painel do nó
  await clk('#nodepan [data-act=mtgt][data-id=luna]'); await p.waitForTimeout(300);
  const tg = await p.evaluate(() => __dev.F.tgtBody);
  console.log((await p.evaluate(() => [document.querySelector('#nodepan').style.display, !!__dev.F.node, document.querySelector('#nodepan').innerHTML.length]))); await clk('[data-act=nstep][data-v="500"]'); await p.waitForTimeout(100); for (let i = 0; i < 2; i++) await clk('[data-k=pro][data-v="500"]'); await p.waitForTimeout(400);
  const t1 = await txt();
  await clk('[data-k=zero]'); await clk('[data-k=pro][data-v="-500"]'); await clk('[data-k=pro][data-v="-500"]'); await p.waitForTimeout(400); const t2 = await txt();
  await p.screenshot({ path: '/tmp/tgt_phone.png' });
  await clk('[data-act=nhide]'); await p.waitForTimeout(300);
  const hid = await p.evaluate(() => [getComputedStyle(document.querySelector('#nodepan')).display, !!__dev.F.node, !!document.querySelector('[data-act=nopen]')]);
  await clk('[data-act=nopen]'); await p.waitForTimeout(300);
  const shown = await p.evaluate(() => getComputedStyle(document.querySelector('#nodepan')).display);
  console.log('hide', hid, shown);
  console.log(hasBtn, tg, '|', t1, '|', t2, er.join('|') || 'sem erros');
  const ok = hasBtn && tg === 'luna' && /Does not reach|Encounter/.test(t1) && /atmosphere|ground/.test(t2) && hid[0] === 'none' && hid[1] && hid[2] && shown === 'flex' && !er.length;
  console.log(ok ? 'OK   tgt' : 'FAIL tgt'); await b.close(); process.exit(ok ? 0 : 1);
})();
