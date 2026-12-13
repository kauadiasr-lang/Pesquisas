// Dentro de uma cratera funda o chão é desenhado até o fim da tela (não fica espaço preto com estrelas)
const { chromium } = require('playwright'); 
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })).newPage();
  await p.goto('file:///home/user/Pesquisas/orbitforge/app/src/main/assets/www/index.html?warn=0'); await p.waitForTimeout(400);
  await p.evaluate(() => { const s = __dev.save; s.mode='free'; s.tour = 99; s.hints = {}; s.guide = 99; s.designs = [{ name: 'L', parts: [{ pid: 'pod', x: -1, y: 5, stage: 99 }, { pid: 'tank_l', x: -1, y: 1, stage: 99 }, { pid: 'eng_vac', x: -1, y: 0, stage: 1 }, { pid: 'leg', x: 1, y: 0, stage: 99 }, { pid: 'leg', x: -2, y: 0, stage: 99 }] }]; s.cur = 0; __dev.go('build'); });
  await p.waitForTimeout(400); await p.evaluate(() => __dev.act('launch', document.body)); await p.waitForTimeout(800);
  const info = await p.evaluate(() => { const w = __dev.F.w, v = w.active, L = w.bodies.luna; let bi = 0, bm = 1e9; for (let i = 0; i < 20000; i++) { const a = i / 20000 * 6.2832 - 3.1416, h = __dev.Sim.terrainH(L, a, 20); if (h < bm) { bm = h; bi = a; } } v.body = 'luna'; v.surf = bi; v.landed = true; v.tilt = 0; v.age = 10; __dev.Sim.stepWorld(w, 0.02, { rot: 0 }); return [bm, bi, __dev.Sim.groundAlt(w, v)]; });
  await p.waitForTimeout(800); await p.evaluate(() => document.querySelectorAll('.overlay,.modal,.toast').forEach(e => e.remove()));
  const lum = await p.evaluate(() => { const cv = document.querySelector('#fc'), c = cv.getContext('2d'), x = Math.round(cv.width * 0.5), y = Math.round(cv.height * 0.97), d = c.getImageData(x, y, 1, 1).data; return d[0] + d[1] + d[2]; });
  const ok = lum > 40; console.log('luminância do chão no fundo da cratera', lum, info[2].toFixed(1)); console.log(ok ? 'OK   crater' : 'FAIL crater'); await b.close(); process.exit(ok ? 0 : 1); })();
