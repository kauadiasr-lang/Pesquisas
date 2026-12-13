// Blueprint: compartilhar → apagar → importar de volta pela interface
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })).newPage(); const er = []; p.on('pageerror', e => er.push(e.message));
  await p.goto('file:///home/user/Pesquisas/orbitforge/app/src/main/assets/www/index.html?warn=0'); await p.waitForTimeout(300);
  await p.evaluate(() => { const s = __dev.save; s.mode = 'free'; s.tour = 99; s.hints = {}; s.guide = 99; s.designs = [{ name: 'Meu Foguete', parts: [{ pid: 'pod', x: -1, y: 5, stage: 99 }, { pid: 'tank_l', x: -1, y: 1, stage: 99 }, { pid: 'eng_vac', x: -1, y: 0, stage: 1 }] }]; s.cur = 0; __dev.go('build'); }); await p.waitForTimeout(400);
  await p.evaluate(() => __dev.act('bpshare', document.body)); await p.waitForTimeout(300);
  const code = await p.evaluate(() => (document.querySelector('#bpcode') || {}).value || ''); await p.screenshot({ path: '/tmp/claude-0/s/378376803129/scratchpad/of/bp_share.png' });
  await p.evaluate(() => { document.querySelectorAll('.overlay').forEach(e => e.remove()); __dev.save.designs = [{ name: 'Outro', parts: [{ pid: 'pod', x: -1, y: 0, stage: 99 }] }]; __dev.save.cur = 0; __dev.go('build'); }); await p.waitForTimeout(300);
  await p.evaluate(() => __dev.act('bpimport', document.body)); await p.waitForTimeout(200);
  await p.fill('#bpbox', 'Oi, olha:\n' + code + '\nvaleu'); await p.waitForTimeout(200);
  const sum = await p.evaluate(() => document.querySelector('#bpsum').textContent); await p.screenshot({ path: '/tmp/claude-0/s/378376803129/scratchpad/of/bp_imp.png' });
  await p.click('[data-act=bpok]'); await p.waitForTimeout(400);
  const r = await p.evaluate(() => [__dev.save.designs.length, __dev.save.designs[__dev.save.cur].name, __dev.save.designs[__dev.save.cur].parts.length]);
  console.log({ sum, r, code: code.slice(0, 60) }, er.join('|') || 'sem erros');
  const ok = /OFBP1:/.test(code) && /Meu Foguete/.test(sum) && r[0] === 2 && r[1] === 'Meu Foguete' && r[2] === 3 && !er.length; console.log(ok ? 'OK   bp' : 'FAIL bp'); await b.close(); process.exit(ok ? 0 : 1);
})();
