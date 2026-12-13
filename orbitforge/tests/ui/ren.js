// Renomear projeto (construtor) e nave salva (Frota) sem usar prompt() — o WebView do Android não mostra prompt
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ locale: 'en-US', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage(); const er = []; p.on('pageerror', e => er.push(e.message));
  await p.addInitScript(() => { window.prompt = () => null; }); // como no Android
  await p.goto('file://' + require('path').resolve(__dirname, '../../app/src/main/assets/www/index.html') + '?warn=0'); await p.waitForTimeout(400);
  await p.evaluate(() => { __dev.act('drename', document.body); }); await p.waitForTimeout(200);
  await p.fill('#asktxt', 'Meu Foguete'); await p.click('[data-act=askok]'); await p.waitForTimeout(200);
  const dn = await p.evaluate(() => __dev.save.designs[__dev.save.cur].name);
  await p.click('[data-act=launch]'); await p.waitForTimeout(500);
  await p.evaluate(() => { __dev.F.paused = false; }); 
  await p.evaluate(() => { const o = document.querySelector('[data-act=fleet]'); if (o) o.click(); else __dev.act('fleet', document.body); }); await p.waitForTimeout(300);
  const has = await p.evaluate(() => !!document.querySelector('[data-act=frn]'));
  await p.click('[data-act=frn]'); await p.waitForTimeout(200); await p.fill('#asktxt', 'Nave Alfa'); await p.press('#asktxt', 'Enter'); await p.waitForTimeout(300);
  const vn = await p.evaluate(() => __dev.F.w.vessels.map(v => v.name));
  console.log(dn, has, vn, er.join('|') || 'sem erros');
  const ok = dn === 'Meu Foguete' && has && vn.includes('Nave Alfa') && !er.length; console.log(ok ? 'OK   ren' : 'FAIL ren'); await b.close(); process.exit(ok ? 0 : 1);
})();
