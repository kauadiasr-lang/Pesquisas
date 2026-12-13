// Resoluções e controles: matriz de telas × telas do jogo (sem erros, sem rolagem horizontal, controles essenciais visíveis, livres e ≥44 px),
// multitoque real (CDP) e latência de toque até a mudança visível.
// Uso: node tools/resolucoes.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../app/src/main/assets/www/index.html') + '?warn=0&guide=0';
const SIZES = [[320, 568], [360, 640], [360, 800], [390, 844], [412, 915], [768, 1024], [844, 390], [915, 412], [1024, 768], [1280, 800], [1920, 1080]];
const SCREENS = ['build', 'flight', 'missions', 'workshop', 'help'];
const ESSENCIAIS = ['#bstage', '#thr', '#bmap', '[data-hold="1"]', '[data-hold="-1"]']; // controles de voo que nunca podem sumir, ficar cobertos ou ser pequenos demais
const KN = path.resolve(__dirname, 'baselines/resolucoes-conhecidos.json'), UPD = process.argv.includes('--update-known'); const known = fs.existsSync(KN) ? new Set(JSON.parse(fs.readFileSync(KN))) : new Set(), seenTiny = new Set();
let fail = 0; const warn = [], lines = [];
const F = (m) => { fail++; lines.push('FAIL ' + m); }, P = (m) => lines.push('PASS ' + m);
(async () => {
  const browser = await chromium.launch(); let cells = 0, small = new Map();
  for (const [vw, vh] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, isMobile: vw < 1000, hasTouch: true, deviceScaleFactor: 2 }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(URL); await p.waitForTimeout(400);
    for (const s of SCREENS) {
      await p.evaluate(s => { __dev.save.mode = 'free'; __dev.go(s); }, s); await p.waitForTimeout(350); cells++;
      const r = await p.evaluate(({ ess, scr }) => {
        const out = { over: document.documentElement.scrollWidth - innerWidth, missing: [], covered: [], tiny: [] };
        if (scr === 'flight') for (const sel of ess) { const e = document.querySelector(sel); if (!e) { out.missing.push(sel); continue; } const q = e.getBoundingClientRect(); if (q.width < 1 || q.height < 1 || q.right < 0 || q.bottom < 0 || q.left > innerWidth || q.top > innerHeight) { out.missing.push(sel + ' (fora da tela)'); continue; }
          const cx = Math.min(innerWidth - 1, Math.max(0, q.left + q.width / 2)), cy = Math.min(innerHeight - 1, Math.max(0, q.top + q.height / 2)), t = document.elementFromPoint(cx, cy); if (t && t !== e && !e.contains(t) && !t.contains(e)) out.covered.push(sel + ' coberto por ' + (t.id ? '#' + t.id : t.className || t.tagName)); if (Math.min(q.width, q.height) < 44 && sel !== '#thr') out.tiny.push(sel + ' ' + Math.round(q.width) + '×' + Math.round(q.height)); }
        out.small = [...document.querySelectorAll('button,[data-act],[role=button]')].filter(e => { const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0 && (q.width < 44 || q.height < 44) && getComputedStyle(e).visibility !== 'hidden'; }).map(e => (e.id ? '#' + e.id : e.dataset.act ? '[' + e.dataset.act + ']' : e.className || e.tagName) + ' ' + Math.round(e.getBoundingClientRect().width) + '×' + Math.round(e.getBoundingClientRect().height)).slice(0, 8);
        return out; }, { ess: ESSENCIAIS, scr: s });
      const tag = `${vw}×${vh} ${s}`; let ok = true;
      if (r.over > 1) { F(`${tag}: rolagem horizontal de ${r.over}px`); ok = false; }
      if (r.missing.length) { F(`${tag}: controles ausentes/fora da tela: ${r.missing.join(', ')}`); ok = false; }
      if (r.covered.length) { F(`${tag}: controles cobertos: ${r.covered.join(', ')}`); ok = false; }
      for (const t of r.tiny) { const key = vw + '×' + vh + ' ' + s + ' ' + t.replace(/ \d+×\d+$/, ''); seenTiny.add(key); if (!known.has(key) && !UPD) { F(`${tag}: controle essencial < 44 px (NOVO): ${t}`); ok = false; } else lines.push(`WARN ${tag}: ${t} (< 44 px, problema já conhecido)`); }
      for (const x of r.small) small.set(x.replace(/ \d+×\d+$/, ''), (small.get(x.replace(/ \d+×\d+$/, '')) || 0) + 1);
      if (ok) P(tag);
    }
    if (errs.length) F(`${vw}×${vh}: erros de página: ${[...new Set(errs)].slice(0, 2).join(' | ')}`);
    await ctx.close();
  }
  // multitoque e latência (retrato 390×844 e paisagem 844×390)
  const touch = {}; for (const [vw, vh] of [[390, 844], [844, 390]]) {
    const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p); await p.goto(URL); await p.waitForTimeout(400);
    await p.evaluate(() => { __dev.save.mode = 'free'; __dev.go('flight'); }); await p.waitForTimeout(500);
    const box = async sel => p.evaluate(sel => { const q = document.querySelector(sel).getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, w: q.width, h: q.height, top: q.top, left: q.left }; }, sel);
    const thr = await box('#thr'), rot = await box('[data-hold="1"]'), rotL = await box('[data-hold="-1"]');
    // 1) latência: toque na barra de gás → primeira mudança visível (#thrf) e no estado
    const lats = []; for (let k = 0; k < 7; k++) { const latP = p.evaluate(() => new Promise(res => { const f = document.querySelector('#thrf'), h0 = f.style.height; let t0 = 0, st = 0; document.addEventListener('pointerdown', () => { t0 = performance.now(); (function poll() { if (__dev.F.w.active.throttle > 0.05 && !st) st = performance.now() - t0; if (f.style.height !== h0) res({ state: st, visual: performance.now() - t0 }); else requestAnimationFrame(poll); })(); }, { once: true, capture: true }); }));
      await p.waitForTimeout(100); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: thr.x, y: thr.top + thr.h * (k % 2 ? 0.25 : 0.6), id: 1 }] }); lats.push(await latP); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(200); }
    lats.sort((a, b) => a.visual - b.visual); const L = lats[3]; L.min = lats[0].visual; L.all = lats.map(x => Math.round(x.visual));
    // 2) multitoque: gás mantido + giro mantido ao mesmo tempo
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: thr.x, y: thr.top + thr.h * 0.25, id: 1 }, { x: rot.x, y: rot.y, id: 2 }] }); await p.waitForTimeout(250);
    const both = await p.evaluate(() => ({ thr: __dev.F.w.active.throttle, rot: __dev.F.input.rot }));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: thr.x, y: thr.top + thr.h * 0.25, id: 1 }] }); await p.waitForTimeout(150);
    const afterOne = await p.evaluate(() => ({ thr: __dev.F.w.active.throttle, rot: __dev.F.input.rot }));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(150); const none = await p.evaluate(() => ({ rot: __dev.F.input.rot }));
    const tag = vw + '×' + vh; touch[tag] = { lat: L, both, afterOne, none };
    if (both.thr > 0.05 && both.rot !== 0) P(`${tag} multitoque: gás ${both.thr.toFixed(2)} e giro ${both.rot} ao mesmo tempo`); else F(`${tag} multitoque falhou: ${JSON.stringify(both)}`);
    if (afterOne.rot !== 1) F(`${tag}: soltar o dedo do gás cancelou o giro do outro dedo (${afterOne.rot})`); else P(`${tag} soltar um dedo mantém o outro`);
    if (none.rot !== 0) F(`${tag}: giro ficou preso depois de soltar todos os dedos (${none.rot})`); else P(`${tag} soltar todos os dedos libera o giro`);
    // Critério robusto ao ruído do renderizador por software (um quadro lento isolado vale ~120 ms): melhor toque ≤ 35 ms (capacidade) e mediana ≤ 150 ms (nunca sistematicamente lento)
    if (L.min <= 35 && L.visual <= 150) P(`${tag} latência do toque até a mudança visível: melhor ${L.min.toFixed(0)} ms, mediana ${L.visual.toFixed(0)} ms (7 toques: ${L.all.join(', ')})`); else F(`${tag} latência do toque: melhor ${L.min.toFixed(0)} ms, mediana ${L.visual.toFixed(0)} ms (7 toques: ${L.all.join(', ')}); limites: melhor ≤ 35, mediana ≤ 150`);
    await ctx.close();
  }
  if (UPD) { fs.writeFileSync(KN, JSON.stringify([...seenTiny].sort(), null, 1)); console.log('problemas conhecidos gravados:', seenTiny.size); }
  await browser.close(); const smallList = [...small.entries()].sort((a, b) => b[1] - a[1]);
  console.log(lines.join('\n')); console.log('\nAVISOS (alvos < 44 px, informativo):', smallList.slice(0, 12).map(([k, n]) => `${k} (${n}×)`).join('; ') || 'nenhum');
  const summary = `${cells} combinações tela×resolução, ${fail ? fail + ' falha(s)' : 'sem falhas'}; ` + Object.entries(touch).map(([k, v]) => `toque ${k}: melhor ${v.lat.min.toFixed(0)} ms / mediana ${v.lat.visual.toFixed(0)} ms`).join(', ') + `. Alvos < 44 px (aviso): ${smallList.slice(0, 5).map(([k]) => k).join(', ') || 'nenhum'}`;
  try { if (process.env.RES_OUT) fs.writeFileSync(process.env.RES_OUT, JSON.stringify({ summary: (fail ? '❌ ' : '✅ ') + summary })); } catch (e) { }
  console.log(fail ? 'RESOLUCOES: REPROVADO' : 'RESOLUCOES: OK'); process.exit(fail ? 1 : 0);
})();
