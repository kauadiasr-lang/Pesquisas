// Força de separação da porta de acoplamento no construtor
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ locale: 'en-US', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage(); const er = []; p.on('pageerror', e => er.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../../app/src/main/assets/www/index.html') + '?warn=0'); await p.waitForTimeout(400);
  await p.evaluate(() => { const s = __dev.save; s.mode = 'free'; s.tour = 99; s.hints = {}; s.guide = 99; s.designs = [{ name: 'P', parts: [{ pid: 'tank_l', x: -1, y: 0, stage: 99 }, { pid: 'port', x: -1, y: 4, stage: 99 }, { pid: 'probe', x: -1, y: 5, stage: 99 }] }]; s.cur = 0; __dev.go('build'); __dev.ui.sel = 1; }); await p.waitForTimeout(400);
  await p.click('[data-act=psep]'); await p.waitForTimeout(200);
  const t0 = await p.textContent('.sepv b');
  await p.click('[data-act=psd][data-v="0.5"]'); await p.waitForTimeout(150); await p.click('[data-act=psd][data-v="0.5"]'); await p.waitForTimeout(150);
  const v1 = await p.evaluate(() => __dev.save.designs[0].parts[1].sep); await p.click('[data-act=psv][data-v="4"]'); await p.waitForTimeout(150);
  const v2 = await p.evaluate(() => __dev.save.designs[0].parts[1].sep);
  await p.evaluate(() => __dev.ui.sel = 0); await p.evaluate(() => __dev.act('psep', document.body)); await p.waitForTimeout(150); const none = await p.evaluate(() => !document.querySelector('.sepv'));
  console.log(t0, v1, v2, none, er.join('|') || 'sem erros');
  const ok = /1\.0/.test(t0) && v1 === 2 && v2 === 4 && none && !er.length; console.log(ok ? 'OK   sep' : 'FAIL sep'); await b.close(); process.exit(ok ? 0 : 1);
})();
