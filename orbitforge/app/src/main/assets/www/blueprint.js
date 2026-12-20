/* Blueprint: compartilhar foguetes por código de texto.
   Formato: "OFBP1:" + base64 (UTF-8) de um JSON enxuto {n:nome, p:[...peças], c:pintura}.
   O código pode vir colado dentro de uma mensagem inteira (WhatsApp etc.): o leitor procura o trecho OFBP1:... no texto.
   Também aceita o JSON antigo do "Copiar projeto". Tudo que vem de fora é validado: ids conhecidos, números limitados, sem chaves perigosas. */
(function (root) {
  'use strict';
  const TAG = 'OFBP1:', MAX_PARTS = 400, MAX_LEN = 400000, BAD = { __proto__: 1, constructor: 1, prototype: 1 };
  const b64e = s => { const u = unescape(encodeURIComponent(s)); return (typeof btoa === 'function' ? btoa(u) : Buffer.from(u, 'binary').toString('base64')); };
  const b64d = s => { const b = typeof atob === 'function' ? atob(s) : Buffer.from(s, 'base64').toString('binary'); return decodeURIComponent(escape(b)); };
  const clampI = (n, a, b) => Math.max(a, Math.min(b, Math.round(+n)));
  /** peça -> objeto enxuto (só chaves simples) */
  function cleanPart(p) {
    const o = {};
    for (const k of Object.keys(p || {})) {
      if (BAD[k] || k.length > 16) continue;
      const v = p[k];
      if (typeof v === 'number' && isFinite(v)) o[k] = k === 'x' || k === 'y' ? Math.round(Math.max(-300, Math.min(300, v)) * 4) / 4 /* passo de ¼ (escudo fino) */ : Math.round(v * 1000) / 1000;
      else if (typeof v === 'boolean') o[k] = v;
      else if (typeof v === 'string' && v.length <= 40) o[k] = v;
      else if (k === 'paint' && v && typeof v === 'object') { const q = {}; for (const kk of Object.keys(v)) if (!BAD[kk] && typeof v[kk] === 'string' && v[kk].length <= 24) q[kk] = v[kk]; o[k] = q; }
    }
    return o;
  }
  const cleanName = s => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40) || 'Importado';
  function encode(design) {
    const j = { n: cleanName(design.name), s: 2 /* versão do escudo: 2 = escudo de ¼ de célula */, p: (design.parts || []).slice(0, MAX_PARTS).map(cleanPart) };
    if (design.paint && typeof design.paint === 'object') j.c = cleanPart({ paint: design.paint }).paint;
    return TAG + b64e(JSON.stringify(j));
  }
  /** texto livre (mensagem com o código, ou JSON antigo) -> { ok, design, dropped, error } */
  function decode(text, knownIds) {
    try {
      text = String(text || '').trim(); if (!text) return { ok: false, error: 'Nada para importar' };
      if (text.length > MAX_LEN) return { ok: false, error: 'Texto grande demais' };
      let j; const m = text.match(/OFBP1:([A-Za-z0-9+/=_-]+)/);
      if (m) { j = JSON.parse(b64d(m[1].replace(/-/g, '+').replace(/_/g, '/'))); }
      else { const o = JSON.parse(text); j = { n: o && o.name, p: o && o.parts, c: o && o.paint }; }
      if (!j || !Array.isArray(j.p)) return { ok: false, error: 'Não é um blueprint do Orbitforge' };
      let dropped = 0; const parts = [];
      for (const raw of j.p.slice(0, MAX_PARTS)) {
        const p = cleanPart(raw);
        if (typeof p.pid !== 'string' || typeof p.x !== 'number' || typeof p.y !== 'number') { dropped++; continue; }
        if (knownIds && !knownIds.has(p.pid)) { dropped++; continue; }
        if (p.stage != null) p.stage = clampI(p.stage, 0, 99);
        if (p.rot != null) p.rot = ((Math.round(p.rot) % 4) + 4) % 4;
        parts.push(p);
      }
      if (j.p.length > MAX_PARTS) dropped += j.p.length - MAX_PARTS;
      if (!parts.length) return { ok: false, error: 'Nenhuma peça reconhecida (mods diferentes?)' };
      const d = { name: cleanName(j.n), parts }; if (j.c && typeof j.c === 'object') d.paint = cleanPart({ paint: j.c }).paint;
      return { ok: true, design: d, dropped, legacy: j.s !== 2 /* código de antes do escudo fino: quem importa ajusta com Sim.shieldFix */ };
    } catch (e) { return { ok: false, error: 'Código inválido ou cortado' }; }
  }
  const api = { encode, decode, TAG };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OFBlueprint = api;
})(typeof window !== 'undefined' ? window : globalThis);
