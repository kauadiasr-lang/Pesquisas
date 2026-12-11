// O satélite não some: sair do voo, montar outro foguete e lançar no mesmo mundo mantém o primeiro; se o novo explode, o mundo salvo continua com o satélite
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, locale: 'pt-BR' })).newPage(); const er = []; p.on('pageerror', e => er.push(e.message));
  await p.goto('file:///home/user/Pesquisas/orbitforge/app/src/main/assets/www/index.html?warn=0&add=1'); await p.waitForTimeout(400);
  await p.evaluate(() => { const s = __dev.save; s.mode = 'free'; s.tour = 99; s.hints = {}; s.cur = 0; s.guide = 99; __dev.go('build'); }); await p.waitForTimeout(400);
  await p.click('[data-act=launch]'); await p.waitForTimeout(400);
  await p.click('#bstage').catch(() => { }); await p.waitForTimeout(8000);
  const A = await p.evaluate(() => __dev.F.w.active.id);
  await p.evaluate(() => { __dev.F.paused = false; document.querySelectorAll('.modal,.overlay').forEach(m => m.remove()); __dev.act('fexit', document.body); }); await p.waitForTimeout(400);
  const f0 = await p.evaluate(() => ({ F: !!__dev.F, saved: !!localStorage.getItem('orbitforge.flight') }));
  await p.click('[data-act=launch]'); await p.waitForTimeout(600);
  const modal = await p.evaluate(() => /mantendo meus satélites/i.test(document.body.innerText));
  await p.click('[data-act=launchadd]'); await p.waitForTimeout(800);
  const n2 = await p.evaluate(a => ({ alive: __dev.F.w.vessels.filter(v => !v.dead).length, hasA: __dev.F.w.vessels.some(v => v.id === a && !v.dead), act: __dev.F.w.active.id }), A);
  // aba VOAR depois de sair com o voo salvo: retoma o voo (e o satélite), não cria um voo novo
  await p.evaluate(() => { __dev.F.paused = false; document.querySelectorAll('.modal,.overlay').forEach(m => m.remove()); __dev.act('fexit', document.body); }); await p.waitForTimeout(300);
  await p.evaluate(() => __dev.go('flight')); await p.waitForTimeout(500);
  const tab = await p.evaluate(a => ({ alive: __dev.F && __dev.F.w.vessels.filter(v => !v.dead).length, hasA: __dev.F && __dev.F.w.vessels.some(v => v.id === a && !v.dead) }), A);
  // o foguete novo "explode"; sair do voo não pode apagar o satélite
  await p.evaluate(() => { const w = __dev.F.w; w.active.dead = true; w.active.reason = 'teste'; __dev.F.paused = false; document.querySelectorAll('.modal,.overlay').forEach(m => m.remove()); __dev.act('fexit', document.body); }); await p.waitForTimeout(400);
  const f1 = await p.evaluate(() => !!localStorage.getItem('orbitforge.flight'));
  await p.evaluate(() => __dev.act('fresume', document.body)); await p.waitForTimeout(500);
  const n3 = await p.evaluate(a => ({ alive: __dev.F && __dev.F.w.vessels.filter(v => !v.dead).length, act: __dev.F && __dev.F.w.active.id, hasA: __dev.F && __dev.F.w.vessels.some(v => v.id === a && !v.dead) }), A);
  console.log(JSON.stringify({ A, f0, modal, n2, tab, f1, n3 }), er.join('|') || 'sem erros');
  const ok = !f0.F && f0.saved && modal && n2.alive === 2 && n2.hasA && tab.alive === 2 && tab.hasA && f1 && n3.hasA && n3.act === A && !er.length;
  console.log(ok ? 'OK   keep' : 'FAIL keep'); await b.close(); process.exit(ok ? 0 : 1);
})();
