// Barra do mapa: Terra e Luna têm que estar alcançáveis (não cortados à esquerda) em tela de celular
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage(); const er = []; p.on('pageerror', e => er.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../../app/src/main/assets/www/index.html') + '?warn=0'); await p.waitForTimeout(400);
  await p.click('[data-act=launch]'); await p.waitForTimeout(500);
  await p.evaluate(() => { const v = __dev.F.w.active, B = __dev.F.w.bodies[v.body], r = B.radius + 120000; v.x = 0; v.y = r; v.vx = -Math.sqrt(B.mu / r); v.vy = 0; v.landed = false; v.age = 20; __dev.F.paused = false; }); await p.waitForTimeout(300);
  await p.click('[data-act=map]'); await p.waitForSelector('#mapbar [data-id=luna]', { timeout: 10000 }); await p.waitForTimeout(300); // espera a barra existir (com testes em paralelo 500 ms fixos às vezes não bastavam)
  const r = await p.evaluate(() => { const m = document.querySelector('#mapbar'), mr = m.getBoundingClientRect(), f = id => { const e = m.querySelector('[data-id=' + id + ']'), q = e.getBoundingClientRect(); return q.left >= mr.left - 1 && q.right <= mr.right + 1; }; const all = [...m.querySelectorAll('[data-act=mfocus]')].every(e => e.getBoundingClientRect().left >= mr.left - 1 || m.scrollWidth > m.clientWidth); m.scrollLeft = 0; return { terra: f('terra'), luna: f('luna'), ok: m.scrollLeft === 0, first: m.querySelector('button').getBoundingClientRect().left >= mr.left - 1, all }; });
  console.log(r, er.join('|') || 'sem erros');
  const ok = r.terra && r.luna && r.first && !er.length; console.log(ok ? 'OK   mbar' : 'FAIL mbar'); await b.close(); process.exit(ok ? 0 : 1);
})();
