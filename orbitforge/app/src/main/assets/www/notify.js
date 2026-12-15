/* Orbitforge — avisos de conquista: cartão com carimbo (um por vez, some sozinho) e cartão grande para conjuntos.
   Nunca bloqueiam o jogo: pointer-events só no cartão pequeno (toque abre o diário) e no botão do cartão grande. */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const q = []; let busy = false, cur = null, host = null, cbs = {}, bigEl = null, bigT = 0;
  const SHOW = 3300, GAP = 350, BIG = 6500;
  const KINDS = { mission: ['FICHA', 'CONCLUÍDO', ''], contract: ['ORDEM DE SERVIÇO', 'PAGO', 'blue'], set: ['CONJUNTO', 'APROVADO', ''], info: ['AVISO', 'OK', 'blue'] };
  function init(o) { cbs = o || {}; host = document.createElement('div'); host.id = 'nf'; host.setAttribute('role', 'status'); host.setAttribute('aria-live', 'polite'); document.body.appendChild(host); }
  function next() {
    if (busy || bigEl || !q.length || !host) return;
    if (cbs.hold && cbs.hold()) { clearTimeout(next.h); next.h = setTimeout(next, 700); return; }
    busy = true;
    const n = q.shift(), K = KINDS[n.kind] || KINDS.info;
    const el = document.createElement('button'); el.type = 'button'; el.className = 'nf-card ' + K[2];
    el.innerHTML = `<span class="nf-t"><small>${esc(n.head || K[0])}</small><b>${esc(n.title)}</b>${n.sub ? '<em>' + esc(n.sub) + '</em>' : ''}</span><span class="nf-stamp">${esc(n.stamp || K[1])}</span>`;
    el.addEventListener('click', () => { if (cbs.open) cbs.open(n); done(); });
    host.appendChild(el); requestAnimationFrame(() => el.classList.add('in'));
    let fin = false; cur = done; function done() { if (fin) return; fin = true; el.classList.remove('in'); el.classList.add('out'); setTimeout(() => { el.remove(); busy = false; setTimeout(next, GAP); }, 260); }
    n._t = setTimeout(done, SHOW);
    if (cbs.sound) { try { cbs.sound(n); } catch (e) { } }
  }
  function show(n) { if (!n || !n.title) return; if (q.length >= 6) q.shift(); q.push(n); next(); }
  /** cartão central de conjunto completo: parts = [{name, draw(canvas)}] */
  function big(o) {
    if (!host) return; if (bigEl) { bigEl.remove(); bigEl = null; clearTimeout(bigT); }
    const el = document.createElement('div'); el.className = 'nf-big'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Conjunto liberado');
    el.innerHTML = `<div class="nf-bc"><span class="nf-stampb">APROVADO</span><small>Conjunto liberado</small><h2>${esc(o.title)}</h2><p>${esc(o.text || '')}</p><div class="nf-pr">${(o.parts || []).map((p, i) => `<div class="nf-s"><canvas data-i="${i}" width="120" height="150"></canvas><span>${esc(p.name)}</span></div>`).join('')}</div><button type="button" class="nf-go">Ver na oficina</button></div>`;
    host.appendChild(el); bigEl = el;
    (o.parts || []).forEach((p, i) => { const c = el.querySelector('canvas[data-i="' + i + '"]'); try { p.draw && p.draw(c); } catch (e) { } });
    requestAnimationFrame(() => el.classList.add('in'));
    const close = () => { if (bigEl !== el) return; clearTimeout(bigT); el.classList.remove('in'); el.classList.add('out'); setTimeout(() => { el.remove(); if (bigEl === el) bigEl = null; setTimeout(next, GAP); }, 260); };
    el.querySelector('.nf-go').addEventListener('click', () => { if (cbs.openSet) cbs.openSet(o); close(); });
    bigT = setTimeout(close, BIG); if (cbs.sound) { try { cbs.sound({ kind: 'set' }); } catch (e) { } }
  }
  function dismiss() { if (cur) { const f = cur; cur = null; f(); } }
  function clear() { q.length = 0; if (host) host.innerHTML = ''; busy = false; bigEl = null; clearTimeout(bigT); }
  window.OFNotify = { init, show, big, clear, dismiss, _q: q, isBusy: () => busy || !!bigEl };
})();
