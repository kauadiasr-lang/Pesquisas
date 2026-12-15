/* Orbitforge — registro de mundos (saves independentes) e perfil.
   O mundo "w1" usa as chaves antigas (orbitforge.v1 / orbitforge.flight), então quem já joga não perde nada. */
(function (root) {
  'use strict';
  const RK = 'orbitforge.worlds', PK = 'orbitforge.profile';
  const store = () => { try { return root.localStorage; } catch (e) { return null; } };
  const rd = k => { const s = store(); if (!s) return null; try { return JSON.parse(s.getItem(k) || 'null'); } catch (e) { return null; } };
  const wr = (k, o) => { const s = store(); if (!s) return false; try { s.setItem(k, JSON.stringify(o)); return true; } catch (e) { return false; } };
  const MODES = ['sandbox', 'career'];
  const keyFor = id => id === 'w1' ? 'orbitforge.v1' : 'orbitforge.w.' + id;
  const flightKeyFor = id => id === 'w1' ? 'orbitforge.flight' : 'orbitforge.w.' + id + '.flight';
  let reg = null;
  function clean(w) {
    if (!w || typeof w !== 'object' || typeof w.id !== 'string' || !/^[a-z0-9]{1,16}$/.test(w.id)) return null;
    return { id: w.id, name: String(w.name || 'Mundo').slice(0, 28), mode: MODES.includes(w.mode) ? w.mode : 'career', hard: !!w.hard, fresh: !!w.fresh, created: +w.created || Date.now(), played: +w.played || 0 };
  }
  function load() {
    let r = rd(RK), list = [];
    if (r && Array.isArray(r.list)) list = r.list.map(clean).filter(Boolean);
    const seen = new Set(); list = list.filter(w => !seen.has(w.id) && seen.add(w.id));
    if (!list.length) list = [{ id: 'w1', name: 'Mundo 1', mode: 'career', hard: false, fresh: false, created: Date.now(), played: Date.now() }];
    let active = r && list.some(w => w.id === r.active) ? r.active : list[0].id;
    reg = { v: 1, list, active }; save(); return reg;
  }
  function save() { wr(RK, reg); }
  const get = () => reg || load();
  function uid() { const R = get(); for (let k = 0; k < 99; k++) { const id = 'w' + (Date.now().toString(36).slice(-4) + Math.floor(Math.random() * 1296).toString(36)).slice(0, 8); if (!R.list.some(w => w.id === id)) return id; } return 'w' + Date.now().toString(36); }
  const api = {
    MODES, keyFor, flightKeyFor,
    list: () => get().list.slice(),
    active: () => { const R = get(); return R.list.find(w => w.id === R.active) || R.list[0]; },
    setActive(id) { const R = get(); if (!R.list.some(w => w.id === id)) return false; R.active = id; const w = R.list.find(q => q.id === id); w.played = Date.now(); save(); return true; },
    create({ name, mode, hard }) {
      const R = get(); if (R.list.length >= 12) return null;
      const w = clean({ id: uid(), name: String(name || '').trim() || 'Mundo ' + (R.list.length + 1), mode, hard: !!hard && mode === 'career', fresh: true, created: Date.now(), played: Date.now() });
      R.list.push(w); save(); return w;
    },
    rename(id, name) { const w = get().list.find(q => q.id === id); name = String(name || '').trim(); if (!w || !name) return false; w.name = name.slice(0, 28); save(); return true; },
    markInit(id) { const w = get().list.find(q => q.id === id); if (w && w.fresh) { w.fresh = false; save(); } },
    meta(id, patch) { const w = get().list.find(q => q.id === id); if (w) { Object.assign(w, patch); save(); } },
    /** copia o save (e o voo) para um novo mundo; devolve o novo registro */
    duplicate(id) {
      const R = get(), src = R.list.find(q => q.id === id); if (!src || R.list.length >= 12) return null;
      const s = store(), w = clean(Object.assign({}, src, { id: uid(), name: src.name + ' (cópia)', created: Date.now(), played: Date.now() }));
      try { for (const [a, b] of [[keyFor(id), keyFor(w.id)], [flightKeyFor(id), flightKeyFor(w.id)]]) { const t = s.getItem(a); if (t != null) s.setItem(b, t); } } catch (e) { return null; }
      R.list.push(w); save(); return w;
    },
    /** apaga o mundo e seus dados; nunca apaga o último; devolve false se não deu */
    remove(id) {
      const R = get(); if (R.list.length <= 1 || !R.list.some(q => q.id === id)) return false;
      const s = store(); try { for (const k of [keyFor(id), flightKeyFor(id)]) { s.removeItem(k); s.removeItem(k + '.bak'); } } catch (e) { }
      R.list = R.list.filter(q => q.id !== id); if (R.active === id) R.active = R.list[0].id; save(); return true;
    },
    /** resumo para o menu: lê o save do mundo sem carregá-lo */
    summary(id) {
      const st = store(), w = get().list.find(q => q.id === id); let o = null;
      if (st && w) { for (const k of [keyFor(id), keyFor(id) + '.bak']) { try { o = JSON.parse(st.getItem(k) || 'null'); } catch (e) { o = null; } if (o && Array.isArray(o.designs)) break; o = null; } }
      const flying = !!(st && w && st.getItem(flightKeyFor(id)));
      if (!o) return { mode: w ? w.mode : 'career', hard: w ? w.hard : false, funds: null, done: 0, designs: 0, flying };
      return { mode: o.mode === 'free' ? 'sandbox' : 'career', hard: !!o.hard || (w ? w.hard && w.fresh : false), funds: isFinite(o.funds) ? o.funds : null, done: o.missions && typeof o.missions === 'object' ? Object.keys(o.missions).length : 0, designs: o.designs.length, flying };
    },
    /** texto para exportar o mundo inteiro: progresso + voo salvo (naves com posições e velocidades) */
    exportWorld(id) {
      const w = get().list.find(q => q.id === id), s = store(); if (!w || !s) return null; let save = null, flight = null;
      for (const k of [keyFor(id), keyFor(id) + '.bak']) { try { save = JSON.parse(s.getItem(k) || 'null'); } catch (e) { save = null; } if (save && Array.isArray(save.designs)) break; save = null; }
      if (!save) return null; for (const k of [flightKeyFor(id), flightKeyFor(id) + '.bak']) { try { flight = JSON.parse(s.getItem(k) || 'null'); } catch (e) { flight = null; } if (flight && flight.v === 1 && flight.w) break; flight = null; }
      return JSON.stringify({ orbitforgeWorld: 1, name: w.name, mode: w.mode, hard: w.hard, save, flight });
    },
    /** lê o texto de um mundo exportado; lança Error com mensagem para o jogador */
    parseWorld(txt) {
      let o; try { o = JSON.parse(String(txt || '').trim()); } catch (e) { throw new Error('Texto inválido: cole o mundo exportado inteiro'); }
      if (!o || typeof o !== 'object' || o.orbitforgeWorld !== 1) throw new Error('Não é um mundo do Orbitforge');
      const sv = o.save; if (!sv || typeof sv !== 'object' || !Array.isArray(sv.designs) || !sv.designs.length || !sv.designs.every(d => d && Array.isArray(d.parts))) throw new Error('Mundo sem projetos válidos');
      if (sv.mods != null && !Array.isArray(sv.mods)) throw new Error('Mundo com lista de mods inválida');
      let fl = o.flight; if (fl != null) { const okW = fl && fl.v === 1 && typeof fl.w === 'string' && (() => { try { const ww = JSON.parse(fl.w); return ww && Array.isArray(ww.vessels); } catch (e) { return false; } })(); if (!okW) fl = null; }
      return { name: String(o.name || 'Mundo importado').slice(0, 28), mode: MODES.includes(o.mode) ? o.mode : (sv.mode === 'free' ? 'sandbox' : 'career'), hard: !!o.hard, save: sv, flight: fl, droppedFlight: o.flight != null && !fl };
    },
    /** cria um mundo novo com o conteúdo lido por parseWorld; devolve o registro ou lança Error */
    importWorld(o) {
      const R = get(); if (R.list.length >= 12) throw new Error('Limite de 12 mundos: exclua algum');
      let name = o.name; if (R.list.some(w => w.name === name)) name = (name + ' (importado)').slice(0, 28);
      const w = clean({ id: uid(), name, mode: o.mode, hard: !!o.hard && o.mode === 'career', fresh: false, created: Date.now(), played: Date.now() }), s = store();
      if (!w || !s) throw new Error('Armazenamento indisponível');
      try { s.setItem(keyFor(w.id), JSON.stringify(o.save)); if (o.flight) s.setItem(flightKeyFor(w.id), JSON.stringify(o.flight)); }
      catch (e) { try { s.removeItem(keyFor(w.id)); s.removeItem(flightKeyFor(w.id)); } catch (e2) { } throw new Error('Sem espaço para salvar este mundo'); }
      R.list.push(w); save(); return w;
    },
    profile() { const p = rd(PK); return { hardUnlocked: !!(p && p.hardUnlocked), done: (p && +p.done) || 0 }; },
    setProfile(patch) { const p = Object.assign(api.profile(), patch); wr(PK, p); return p; },
    _reset() { reg = null; }
  };
  root.OFWorlds = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
