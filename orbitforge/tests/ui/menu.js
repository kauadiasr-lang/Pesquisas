// Menu inicial e mundos: criar (sandbox/carreira/difícil bloqueado), trocar, renomear, duplicar, excluir, voltar do jogo
const { chromium } = require('playwright');
const URL = 'file:///home/user/Pesquisas/orbitforge/app/src/main/assets/www/index.html?warn=0&menu=1';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const er = []; p.on('pageerror', e => er.push(e.message));
  const ok = []; const chk = (n, v) => { ok.push(!!v); if (!v) console.log('FALHOU:', n); };
  const wait = ms => p.waitForTimeout(ms);
  const vis = () => p.evaluate(() => { const m = document.getElementById('menu'); return !!m && !m.hidden; });
  await p.goto(URL); await wait(500);
  chk('menu aparece ao abrir', await vis());
  chk('Continuar mostra mundo ativo', /(Mundo|World) 1/.test(await p.textContent('.mn-b.pri')));
  // novo mundo: difícil trancado
  await p.click('[data-m=new]'); await wait(150);
  await p.click('[data-k=hard]'); await wait(100);
  chk('difícil trancado não seleciona', await p.evaluate(() => !document.querySelector('[data-k=hard]').classList.contains('on')));
  await p.screenshot({ path: '/tmp/menu_new.png' });
  // cria sandbox
  await p.fill('#mn-name', 'Oficina Teste'); await p.click('[data-k=sandbox]'); await wait(100);
  chk('sandbox selecionado', await p.evaluate(() => document.querySelector('[data-k=sandbox]').classList.contains('on')));
  await p.click('[data-m=create]'); await p.waitForLoadState('load'); await wait(700);
  chk('menu fechado após criar', !(await vis()));
  const s1 = await p.evaluate(() => ({ mode: __dev.save.mode, wid: __dev.save.wid, hard: __dev.save.hard, nm: OFWorlds.active().name, tour: __dev.save.tour }));
  chk('mundo sandbox = modo livre', s1.mode === 'free' && s1.wid !== 'w1' && !s1.hard && s1.nm === 'Oficina Teste');
  // projeto do mundo novo é independente do w1
  await p.evaluate(() => { __dev.save.designs[0].name = 'SóNoSandbox'; __dev.act('ddup', document.body); });
  await p.evaluate(() => { const s = __dev.save; s.funds = 12345; });
  // volta ao menu pelo botão ☰
  await p.click('#nav [data-go=menu]'); await wait(200);
  chk('☰ abre o menu', await vis());
  await p.click('[data-m=worlds]'); await wait(150);
  chk('lista com 2 mundos', (await p.$$('.mn-fold')).length === 2);
  await p.screenshot({ path: '/tmp/menu_worlds.png' });
  // abre o w1
  await p.evaluate(() => document.querySelector('.mn-open[data-id=w1]').click()); await p.waitForLoadState('load'); await wait(700);
  const s2 = await p.evaluate(() => ({ mode: __dev.save.mode, wid: __dev.save.wid, names: __dev.save.designs.map(d => d.name).join(',') }));
  chk('w1 em carreira e sem o projeto do sandbox', s2.wid === 'w1' && s2.mode === 'career' && !/SóNoSandbox/.test(s2.names));
  // renomear / duplicar / excluir
  await p.click('#nav [data-go=menu]'); await wait(150); await p.click('[data-m=worlds]'); await wait(100);
  await p.evaluate(() => document.querySelector('.mn-dots[data-id=w1]').click()); await wait(100);
  await p.click('[data-m=rn]'); await wait(100); await p.fill('#mn-rn', 'Alfa'); await p.click('[data-m=rnok]'); await wait(100);
  chk('renomeado', await p.evaluate(() => OFWorlds.list().some(w => w.name === 'Alfa')));
  await p.evaluate(() => document.querySelector('.mn-dots[data-id=w1]').click()); await wait(100); await p.click('[data-m=dup]'); await wait(150);
  chk('duplicado (3 mundos)', (await p.$$('.mn-fold')).length === 3);
  const dupId = await p.evaluate(() => OFWorlds.list().find(w => /cópia/.test(w.name)).id);
  await p.evaluate(id => document.querySelector('.mn-dots[data-id=' + id + ']').click(), dupId); await wait(100); await p.click('[data-m=del]'); await wait(100);
  await p.screenshot({ path: '/tmp/menu_del.png' });
  await p.click('.mn-ov [data-m=sheetx]:not(.mn-ov)'); await wait(100);
  chk('cancelar não exclui', (await p.$$('.mn-fold')).length === 3);
  await p.evaluate(id => document.querySelector('.mn-dots[data-id=' + id + ']').click(), dupId); await wait(100); await p.click('[data-m=del]'); await wait(100); await p.click('[data-m=delok]'); await wait(150);
  chk('excluído (2 mundos)', (await p.$$('.mn-fold')).length === 2 && !(await p.evaluate(id => localStorage.getItem('orbitforge.w.' + id), dupId)));
  // difícil liberado no perfil
  await p.evaluate(() => OFWorlds.setProfile({ hardUnlocked: true })); await p.click('[data-m=main]'); await wait(100); await p.click('[data-m=new]'); await wait(100);
  await p.click('[data-k=hard]'); await wait(100); await p.fill('#mn-name', 'Titã');
  chk('difícil liberado seleciona', await p.evaluate(() => document.querySelector('[data-k=hard]').classList.contains('on')));
  await p.click('[data-m=create]'); await p.waitForLoadState('load'); await wait(700);
  const s3 = await p.evaluate(() => ({ mode: __dev.save.mode, hard: __dev.save.hard, nm: OFWorlds.active().name }));
  chk('mundo difícil = carreira + hard', s3.mode === 'career' && s3.hard === true && s3.nm === 'Titã');
  await p.evaluate(() => __dev.act('mode', document.body)); await wait(100);
  chk('difícil não vira livre', await p.evaluate(() => __dev.save.mode === 'career'));
  // sem armazenamento corrompido: registro inválido volta ao padrão
  await p.evaluate(() => localStorage.setItem('orbitforge.worlds', '{"list":[{"id":"../x"}],"active":"zz"}')); await p.goto(URL); await wait(500);
  chk('registro inválido cai no mundo 1', await p.evaluate(() => OFWorlds.list().length === 1 && OFWorlds.active().id === 'w1'));
  chk('sem erros', !er.length); if (er.length) console.log(er.join('|'));
  const all = ok.every(Boolean); console.log(all ? 'OK   menu' : 'FAIL menu', ok.filter(Boolean).length + '/' + ok.length); await b.close(); process.exit(all ? 0 : 1);
})();
