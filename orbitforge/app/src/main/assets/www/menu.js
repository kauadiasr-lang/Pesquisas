/* Orbitforge — menu inicial: continuar, novo mundo, meus mundos. Só DOM; fala com o jogo pelos callbacks de init(). */
(function () {
  'use strict';
  const W = window.OFWorlds; if (!W) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ICON = {
    play: '<svg viewBox="0 0 24 24"><path d="M7 4l12 8-12 8z"/></svg>', add: '<svg viewBox="0 0 24 24"><path d="M4 6h6l2 2h8v11H4z"/><path d="M12 11v5M9.5 13.5h5"/></svg>',
    folder: '<svg viewBox="0 0 24 24"><path d="M3 7h7l2 2h9v10H3z"/><path d="M3 11h18"/></svg>', doc: '<svg viewBox="0 0 24 24"><path d="M5 3h10l4 4v14H5z"/><path d="M9 11h6M9 15h6M9 7h3"/></svg>',
    lock: '<svg viewBox="0 0 13 14" class="mn-lock"><path d="M3.5 6V4.2a3 3 0 016 0V6" fill="none" stroke="#8d95a3" stroke-width="1.4"/><rect x="1.5" y="6" width="10" height="7" rx="1" fill="#6d7584" stroke="#0e1322" stroke-width=".8"/><circle cx="6.5" cy="9.3" r="1" fill="#0e1322"/></svg>',
    more: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="19" r="1.7"/></svg>'
  };
  const money = v => v == null ? '' : '$ ' + Math.round(v).toLocaleString('pt-BR');
  const MODE = { career: ['CARREIRA', 'c'], sandbox: ['SANDBOX', 's'] };
  let host = null, cb = null, view = 'main', nw = null, sheet = null, confirmDel = null, renaming = null, pend = null, impTxt = '';
  const scriptMods = ms => (Array.isArray(ms) ? ms : []).filter(m => m && typeof m === 'object' && m.enabled !== false && !m.scriptOff && m.script && String(m.script).trim());
  function bg() {
    const c = host.querySelector('canvas'); if (!c) return; const d = Math.min(window.devicePixelRatio || 1, 1.5), w = host.clientWidth || 360, h = host.clientHeight || 640;
    c.width = Math.round(w * d); c.height = Math.round(h * d); const x = c.getContext('2d'); x.scale(d, d);
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#04060a'); g.addColorStop(1, '#0b1220'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 90; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.2 + r() * 0.6) + ')'; x.fillRect(r() * w, r() * h * 0.75, r() < 0.1 ? 2 : 1, 1.2); }
    const R = Math.min(Math.max(w, h * 0.5) * 0.72, h * 0.9), cx = w * 0.42, cy = h * 0.92;
    const rg = x.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.1); rg.addColorStop(0, 'rgba(126,200,255,.3)'); rg.addColorStop(1, 'rgba(126,200,255,0)'); x.fillStyle = rg; x.beginPath(); x.arc(cx, cy, R * 1.1, 0, 7); x.fill();
    let tex = null; try { const D = window.OF_DEFAULTS, b = D && D.bodies.find(q => q.id === 'terra'); tex = b && window.OFGfx && OFGfx.planetTex(b); } catch (e) { }
    x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.clip();
    if (tex) x.drawImage(tex, cx - R, cy - R, 2 * R, 2 * R); else { x.fillStyle = '#1d4258'; x.fillRect(0, 0, w, h); }
    const sh = x.createRadialGradient(cx - R * 0.4, cy - R * 0.55, R * 0.1, cx, cy, R * 1.05); sh.addColorStop(0, 'rgba(255,255,255,.1)'); sh.addColorStop(0.5, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.6)'); x.fillStyle = sh; x.fillRect(0, 0, w, h); x.restore();
    const vg = x.createLinearGradient(0, h * 0.35, 0, h); vg.addColorStop(0, 'rgba(7,9,13,0)'); vg.addColorStop(1, 'rgba(7,9,13,.78)'); x.fillStyle = vg; x.fillRect(0, 0, w, h);
  }
  function mainHtml() {
    const a = W.active(), sm = W.summary(a.id), n = W.list().length;
    const sub = esc(a.name) + ' · ' + MODE[sm.mode][0].charAt(0) + MODE[sm.mode][0].slice(1).toLowerCase() + (sm.hard ? ' · Difícil' : '') + (sm.mode === 'career' && sm.funds != null ? ' · ' + money(sm.funds) : '');
    return `<div class="mn-logo"><b>Orbitforge</b><span>${esc(window.OF_VER || '')}</span></div>
    <div class="mn-list mn-bot">
      <button class="mn-b pri" data-m="continue">${ICON.play}<span>Continuar jogo<small>${sub}</small></span></button>
      <button class="mn-b" data-m="new">${ICON.add}<span>Novo mundo</span></button>
      <button class="mn-b" data-m="worlds">${ICON.folder}<span>Meus mundos<small>${n} ${n === 1 ? 'arquivo' : 'arquivos'}</small></span></button>
      <button class="mn-b" data-m="bp">${ICON.doc}<span>Blueprints<small>Importar foguete de um amigo</small></span></button>
      <div class="mn-row"><button class="mn-b" data-m="help"><span>Ajuda</span></button><button class="mn-b" data-m="exit"><span>Sair</span></button></div>
    </div>`;
  }
  function worldsHtml() {
    const act = W.active().id;
    const items = W.list().map((w, i) => {
      const sm = W.summary(w.id), m = MODE[sm.mode], hard = sm.hard;
      const bits = [hard ? 'Difícil ×2' : m[0].charAt(0) + m[0].slice(1).toLowerCase()]; if (sm.mode === 'career') { if (sm.funds != null) bits.push(money(sm.funds)); bits.push(sm.done + ' ' + (sm.done === 1 ? 'missão' : 'missões')); } else bits.push((sm.designs || 0) + ' projetos'); if (sm.flying) bits.push('voo em andamento'); if (w.id === act) bits.push('aberto agora'); const meta = bits.join(' · ');
      return `<div class="mn-fold ${hard ? 'h' : m[1]}"><span class="mn-tb">${hard ? 'DIFÍCIL ×2' : m[0]}</span><button class="mn-open" data-m="open" data-id="${w.id}"><b>${esc(w.name)}</b><small>${esc(meta)}</small></button><span class="mn-no">Nº ${String(i + 1).padStart(3, '0')}</span><button class="mn-dots" data-m="sheet" data-id="${w.id}" aria-label="Opções do mundo ${esc(w.name)}">${ICON.more}</button></div>`;
    }).join('');
    return `<div class="mn-hd"><button class="mn-back" data-m="main" aria-label="Voltar">‹</button><span>Arquivo de mundos</span><em>${W.list().length} / 12</em></div><div class="mn-scroll">${items}<button class="mn-b dash" data-m="new">${ICON.add}<span>Abrir novo arquivo</span></button><button class="mn-b dash" data-m="imp">${ICON.doc}<span>Importar mundo<small>Cole um mundo exportado</small></span></button><p class="mn-hint">Toque no arquivo para entrar. Os três pontos abrem renomear, duplicar, exportar e excluir.</p></div>`;
  }
  function newHtml() {
    const hu = W.profile().hardUnlocked, seg = (k, t, s, lock) => `<button class="mn-o ${nw.mode === k ? 'on' : ''} ${lock ? 'lk' : ''}" data-m="mode" data-k="${k}" aria-pressed="${nw.mode === k}">${lock ? ICON.lock : ''}<b>${t}</b><small>${s}</small></button>`;
    return `<div class="mn-hd"><button class="mn-back" data-m="main" aria-label="Voltar">‹</button><span>Novo arquivo</span></div><div class="mn-scroll">
      <label class="mn-lb" for="mn-name">Nome do mundo</label><input id="mn-name" class="mn-inp" maxlength="28" value="${esc(nw.name)}" autocomplete="off">
      <div class="mn-lb">Modo</div><div class="mn-seg">${seg('sandbox', 'Sandbox', 'sem custos', false)}${seg('career', 'Carreira', 'missões + $', false)}${seg('hard', 'Difícil', hu ? 'mundos ×2' : 'complete as missões', !hu)}</div>
      <p class="mn-hint" id="mn-desc">${descMode()}</p>
      <div class="mn-bot"><button class="mn-b pri" data-m="create"><span>Criar mundo</span></button></div></div>`;
  }
  function descMode() {
    return nw.mode === 'sandbox' ? 'Oficina livre: todas as peças, sem custo nem missões obrigatórias.'
      : nw.mode === 'career' ? 'Comece com fundos limitados. Missões pagam, liberam peças e conjuntos exclusivos. Sondas sem sinal não obedecem.'
      : 'Carreira com planetas e distâncias ×2: órbitas e viagens pedem bem mais Δv. As missões pagam ×1,6.';
  }
  function sheetHtml() {
    const w = W.list().find(q => q.id === sheet); if (!w) return '';
    if (confirmDel) return `<div class="mn-ov" data-m="sheetx"><div class="mn-box" data-stop="1"><h2>Excluir “${esc(w.name)}”?</h2><p>Todo o progresso, projetos e naves em voo deste mundo serão apagados. Não dá para desfazer.</p><div class="mn-row"><button class="mn-b" data-m="sheetx"><span>Cancelar</span></button><button class="mn-b dng" data-m="delok" data-id="${w.id}"><span>Excluir</span></button></div></div></div>`;
    if (renaming) return `<div class="mn-ov" data-m="sheetx"><div class="mn-box" data-stop="1"><h2>Renomear</h2><input id="mn-rn" class="mn-inp" maxlength="28" value="${esc(w.name)}" autocomplete="off"><div class="mn-row"><button class="mn-b" data-m="sheetx"><span>Cancelar</span></button><button class="mn-b pri" data-m="rnok" data-id="${w.id}"><span>Salvar</span></button></div></div></div>`;
    const only = W.list().length <= 1;
    return `<div class="mn-ov" data-m="sheetx"><div class="mn-box" data-stop="1"><h2>${esc(w.name)}</h2><div class="mn-list"><button class="mn-b" data-m="rn" data-id="${w.id}"><span>Renomear</span></button><button class="mn-b" data-m="dup" data-id="${w.id}"><span>Duplicar</span></button><button class="mn-b" data-m="exp" data-id="${w.id}"><span>Exportar<small>Copia o mundo com as naves em voo</small></span></button><button class="mn-b dng" data-m="del" data-id="${w.id}" ${only ? 'disabled' : ''}><span>Excluir${only ? '<small>é o único mundo</small>' : ''}</span></button><button class="mn-b" data-m="sheetx"><span>Fechar</span></button></div></div></div>`;
  }
  function impHtml() {
    return `<div class="mn-hd"><button class="mn-back" data-m="worlds" aria-label="Voltar">‹</button><span>Importar mundo</span></div><div class="mn-scroll">
      <label class="mn-lb" for="mn-imp">Mundo exportado</label><textarea id="mn-imp" class="mn-inp mn-ta" placeholder="Cole aqui o texto copiado em Exportar" autocomplete="off" spellcheck="false">${esc(impTxt)}</textarea>
      <p class="mn-hint">Vira um mundo novo na lista, com progresso, projetos e naves nas mesmas posições. Nenhum mundo existente é alterado.</p>
      <div class="mn-bot"><button class="mn-b pri" data-m="impok"><span>Importar</span></button>${cb && cb.crowd ? '<button class="mn-b" data-m="crowd"><span>Criar mundo de teste<small>Superlotado: o limite de 40 naves, para testar desempenho</small></span></button>' : ''}</div></div>`;
  }
  function pendHtml() {
    if (!pend) return ''; const list = scriptMods(pend.save.mods);
    return `<div class="mn-ov" data-m="pendx"><div class="mn-box" data-stop="1"><h2>Este arquivo traz scripts</h2><p>Scripts de mod rodam código dentro do jogo e podem alterar ou apagar seu progresso. Só ative se você confia em quem enviou.</p><p>${list.map(m => '<b>' + esc(m.name || m.id || 'mod') + '</b>').join(' · ')}</p><div class="mn-list"><button class="mn-b pri" data-m="pendoff"><span>Importar com scripts desligados</span></button><button class="mn-b" data-m="pendon"><span>Importar e ativar scripts</span></button><button class="mn-b" data-m="pendx"><span>Cancelar</span></button></div></div></div>`;
  }
  function doImport(o) {
    let w; try { w = W.importWorld(o); } catch (e) { toast(e.message); return render(); }
    impTxt = ''; pend = null; view = 'worlds'; toast('Mundo importado: ' + w.name + (o.droppedFlight ? ' (voo salvo inválido descartado)' : '')); return render();
  }
  function render() {
    if (!host) return; const v = view === 'worlds' ? worldsHtml() : view === 'new' ? newHtml() : view === 'imp' ? impHtml() : mainHtml();
    const bd = host.querySelector('.mn-body'); bd.classList.toggle('dim', view !== 'main'); bd.innerHTML = v + sheetHtml() + pendHtml();
    const f = host.querySelector('#mn-rn'); if (f) { f.focus(); f.select(); }
  }
  function toast(m) { if (cb && cb.toast) cb.toast(m); }
  function enter(id, then) {
    const a = W.active().id;
    if (id && id !== a) { W.setActive(id); try { sessionStorage.setItem('of.enter', then || '1'); } catch (e) { } location.reload(); return; }
    hide(); if (cb && cb.enter) cb.enter(then);
  }
  function click(e) {
    const t = e.target.closest('[data-m]'); if (!t || t.disabled) return; const m = t.dataset.m, id = t.dataset.id;
    if (m === 'sheetx') { if (t.classList.contains('mn-ov') && e.target !== t) return; sheet = null; confirmDel = null; renaming = null; return render(); }
    if (m === 'continue') return enter(null);
    if (m === 'bp') return enter(null, 'bp');
    if (m === 'help') return enter(null, 'help');
    if (m === 'exit') { if (cb && cb.exit) cb.exit(); return; }
    if (m === 'worlds') { view = 'worlds'; return render(); }
    if (m === 'main') { view = 'main'; return render(); }
    if (m === 'new') { nw = { name: 'Mundo ' + (W.list().length + 1), mode: 'career' }; view = 'new'; return render(); }
    if (m === 'mode') { const k = t.dataset.k; if (k === 'hard' && !W.profile().hardUnlocked) { toast('Difícil: complete todas as missões da Carreira para liberar'); return; } const nm = host.querySelector('#mn-name'); if (nm) nw.name = nm.value; nw.mode = k; return render(); }
    if (m === 'create') { const nm = host.querySelector('#mn-name'); const name = (nm ? nm.value : nw.name).trim() || nw.name; const hard = nw.mode === 'hard'; if (hard && !W.profile().hardUnlocked) return;
      const w = W.create({ name, mode: nw.mode === 'sandbox' ? 'sandbox' : 'career', hard }); if (!w) { toast('Limite de 12 mundos: exclua algum'); return; } return enter(w.id, 'new'); }
    if (m === 'open') return enter(id);
    if (m === 'sheet') { sheet = id; confirmDel = null; renaming = null; return render(); }
    if (m === 'rn') { renaming = true; return render(); }
    if (m === 'rnok') { const f = host.querySelector('#mn-rn'); if (f && W.rename(id, f.value)) { sheet = null; renaming = null; render(); } else toast('Digite um nome'); return; }
    if (m === 'dup') { const w = W.duplicate(id); sheet = null; if (!w) toast('Não foi possível duplicar (limite de 12 ou sem espaço)'); else toast('Duplicado: ' + w.name); return render(); }
    if (m === 'del') { confirmDel = true; return render(); }
    if (m === 'exp') { const txt = W.exportWorld(id); sheet = null; if (!txt) { toast('Não foi possível exportar este mundo'); return render(); } if (cb && cb.copy) cb.copy(txt); else toast('Sem área de transferência'); render(); return; }
    if (m === 'imp') { impTxt = ''; if (cb && cb.paste) { try { const t = cb.paste(); if (t && /orbitforgeWorld/.test(t)) impTxt = t; } catch (e) { } } view = 'imp'; return render(); }
    if (m === 'impok') { const f = host.querySelector('#mn-imp'); impTxt = f ? f.value : impTxt; let o; try { o = W.parseWorld(impTxt); } catch (e) { toast(e.message); return; } if (scriptMods(o.save.mods).length) { pend = o; return render(); } return doImport(o); }
    if (m === 'crowd') { let o; try { o = cb.crowd(); } catch (e) { toast('Falhou: ' + e.message); return; } return doImport(o); }
    if (m === 'pendx') { if (t.classList.contains('mn-ov') && e.target !== t) return; pend = null; return render(); }
    if (m === 'pendoff' || m === 'pendon') { const o = pend; pend = null; if (!o) return render(); if (m === 'pendoff') for (const md of scriptMods(o.save.mods)) md.scriptOff = true; return doImport(o); }
    if (m === 'delok') { const was = W.active().id === id; const ok = W.remove(id); sheet = null; confirmDel = null; if (!ok) { toast('Não foi possível excluir'); return render(); } if (was) { try { sessionStorage.removeItem('of.enter'); } catch (e) { } location.reload(); return; } toast('Mundo excluído'); return render(); }
  }
  function show(v) { if (!host) return; view = v || 'main'; sheet = null; confirmDel = null; renaming = null; host.hidden = false; document.body.classList.add('inmenu'); render(); bg(); }
  function hide() { if (!host) return; host.hidden = true; document.body.classList.remove('inmenu'); }
  function init(o) {
    cb = o || {}; host = document.createElement('div'); host.id = 'menu'; host.hidden = true; host.setAttribute('role', 'dialog'); host.setAttribute('aria-label', window.OFI18n ? OFI18n.tr('Menu inicial') : 'Menu inicial');
    host.innerHTML = '<canvas></canvas><div class="mn-body"></div>'; document.body.appendChild(host);
    host.addEventListener('click', click);
    host.addEventListener('input', e => { if (e.target.id === 'mn-name' && nw) nw.name = e.target.value; if (e.target.id === 'mn-imp') impTxt = e.target.value; });
    host.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'mn-name') { e.preventDefault(); host.querySelector('[data-m="create"]').click(); } if (e.key === 'Enter' && e.target.id === 'mn-rn') { e.preventDefault(); host.querySelector('[data-m="rnok"]').click(); } });
    window.addEventListener('resize', () => { if (!host.hidden) bg(); });
  }
  /** voltar (Android): sub-telas voltam ao menu principal; no principal devolve false (o app decide) */
  function back() { if (!host || host.hidden) return false; if (pend) { pend = null; render(); return true; } if (view === 'imp') { view = 'worlds'; render(); return true; } if (sheet) { sheet = null; confirmDel = null; renaming = null; render(); return true; } if (view !== 'main') { view = 'main'; render(); return true; } return false; }
  window.OFMenu = { init, show, hide, back, isOpen: () => !!host && !host.hidden };
})();
