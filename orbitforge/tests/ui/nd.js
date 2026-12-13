// Nó de manobra: painel novo (passo, setas com nome, circularizar, posição, remover) muda de fato o nó
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ locale: 'en-US', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage(); const er = []; p.on('pageerror', e => er.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../../app/src/main/assets/www/index.html') + '?warn=0'); await p.waitForTimeout(400);
  await p.click('[data-act=launch]'); await p.waitForTimeout(500);
  await p.evaluate(() => { const v = __dev.F.w.active; const R = 600000, r = R + 120000, a = Math.PI / 2, sp = Math.sqrt(9.8 * R * R / r) * 1.05; v.x = r * Math.cos(a); v.y = r * Math.sin(a); v.vx = -sp; v.vy = 0; v.landed = false; v.age = 20; __dev.F.paused = false; }); await p.waitForTimeout(500);
  await p.click('[data-act=map]'); await p.waitForTimeout(400);
  await p.evaluate(() => { __dev.act('node', document.body); __dev.F.nodeCol = false; }); await p.waitForTimeout(500);
  const fixedBefore = await p.evaluate(() => { const n = __dev.F.node; return JSON.stringify([n.nu, !!n.el0, n.el0 && n.el0.a]); });
  await p.evaluate(() => { const v = __dev.F.w.active; v.vx *= 1.12; v.vy *= 1.12; }); await p.waitForTimeout(500);
  const fixedAfter = await p.evaluate(() => { const n = __dev.F.node; return JSON.stringify([n.nu, !!n.el0, n.el0 && n.el0.a]); });
  const N = () => p.evaluate(() => JSON.parse(JSON.stringify(__dev.F.node)));
  const clk = sel => p.evaluate(s => document.querySelector(s).click(), sel);
  for (let i = 0; i < 3; i++) await clk('[data-k=pro][data-v="10"]'); const a = await N();
  await clk('[data-act=nstep][data-v="100"]'); await p.waitForTimeout(150); await clk('[data-k=pro][data-v="-100"]'); const b2 = await N(); // Frear com passo 100
  await clk('[data-k=rad][data-v="100"]'); const c = await N();
  await clk('[data-k=zero]'); const z = await N();
  await clk('[data-k=circ][data-v="1"]'); const ci = await N();
  await p.evaluate(() => { const s = document.querySelector('.nslide'); s.value = 90; s.dispatchEvent(new Event('input', { bubbles: true })); }); const sl = await N();
  const txt = await p.textContent('#nodepan');
  await clk('[data-k=del]'); const gone = await p.evaluate(() => __dev.F.node);
  console.log(JSON.stringify({ a, b2, c, z, ci, sl }), er.join('|') || 'sem erros');
  const ok = a.pro === 30 && b2.pro === -70 && c.rad === 100 && z.pro === 0 && z.rad === 0 && Math.abs(ci.nu - Math.PI) < 1e-6 && Math.abs(ci.pro) > 0.1 && Math.abs(sl.nu - Math.PI / 2) < 1e-6 && /Apoapsis/.test(txt) && gone === null && fixedBefore === fixedAfter && fixedBefore.includes('true') && !er.length;
  console.log(ok ? 'OK   nd' : 'FAIL nd'); await b.close(); process.exit(ok ? 0 : 1);
})();
