/* Gerador de .pack (Unity AssetBundle) sem Unity.
   Pega um "template" (arquivo serializado do Unity com campos marcados) e preenche os campos.
   Funciona no navegador (WebView) e no Node (testes). */
(function (root) {
  'use strict';
  var ALIGN8 = function (n) { return (n + 7) & ~7; };
  var ALIGN4 = function (n) { return (n + 3) & ~3; };

  function utf8(s) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s);
    return Uint8Array.from(Buffer.from(s, 'utf8'));
  }
  function b64ToBytes(b64) {
    if (typeof atob === 'function') {
      var bin = atob(b64), out = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  function bytesToB64(u8) {
    if (typeof btoa === 'function') {
      var s = '', CH = 0x8000;
      for (var i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
      return btoa(s);
    }
    return Buffer.from(u8).toString('base64');
  }

  // monta os bytes de um objeto aplicando os campos
  function buildObject(src, edits) {
    // edits: [{off, kind, value, sentlen}] ordenado por off
    edits.sort(function (a, b) { return a.off - b.off; });
    var parts = [], pos = 0, total = 0;
    function push(u8) { parts.push(u8); total += u8.length; }
    for (var i = 0; i < edits.length; i++) {
      var e = edits[i];
      if (e.off < pos) throw new Error('campos sobrepostos');
      push(src.subarray(pos, e.off));
      if (e.kind === 'str') {
        var b = utf8(String(e.value));
        var padLen = ALIGN4(b.length);
        var buf = new Uint8Array(4 + padLen);
        new DataView(buf.buffer).setInt32(0, b.length, true);
        buf.set(b, 4);
        push(buf);
        pos = e.off + 4 + ALIGN4(e.sentlen);
      } else if (e.kind === 'f32') {
        var f = new Uint8Array(4); new DataView(f.buffer).setFloat32(0, +e.value, true); push(f); pos = e.off + 4;
      } else if (e.kind === 'f64') {
        var g = new Uint8Array(8); new DataView(g.buffer).setFloat64(0, +e.value, true); push(g); pos = e.off + 8;
      } else throw new Error('tipo ' + e.kind);
    }
    push(src.subarray(pos));
    var out = new Uint8Array(total), p = 0;
    for (var k = 0; k < parts.length; k++) { out.set(parts[k], p); p += parts[k].length; }
    return out;
  }

  // Preenche o template. values: {slotName: valor}. Retorna Uint8Array do arquivo serializado.
  function fillTemplate(meta, tpl, values) {
    var byObj = {};
    meta.slots.forEach(function (s) {
      if (!(s.name in values)) throw new Error('valor ausente: ' + s.name);
      (byObj[s.obj] = byObj[s.obj] || []);
      s.offs.forEach(function (off) {
        byObj[s.obj].push({ off: off, kind: s.kind, value: values[s.name], sentlen: s.sentlen });
      });
    });
    var objs = meta.objects, dataOff = meta.dataOffset, blobs = [], starts = [], pos = 0;
    for (var i = 0; i < objs.length; i++) {
      var o = objs[i];
      var src = tpl.subarray(dataOff + o.start, dataOff + o.start + o.size);
      var blob = byObj[i] ? buildObject(src, byObj[i]) : src;
      pos = ALIGN8(pos);
      starts.push(pos); blobs.push(blob);
      pos += blob.length;
    }
    var fileSize = dataOff + pos;
    var out = new Uint8Array(fileSize);
    out.set(tpl.subarray(0, dataOff), 0);
    var dv = new DataView(out.buffer);
    for (var j = 0; j < objs.length; j++) {
      out.set(blobs[j], dataOff + starts[j]);
      var t = objs[j].table;
      dv.setBigInt64 ? dv.setBigInt64(t + 8, BigInt(starts[j]), true) : (dv.setUint32(t + 8, starts[j], true), dv.setUint32(t + 12, 0, true));
      dv.setUint32(t + 16, blobs[j].length, true);
    }
    // cabeçalho (big-endian): file_size i64 em 24
    dv.setUint32(24, 0, false); dv.setUint32(28, fileSize, false);
    return out;
  }

  function hex32(str) { // 32 hex deterministicos (FNV-1a 4x com sementes)
    var h = '', seeds = [0x811c9dc5, 0x01000193, 0xdeadbeef, 0x9e3779b9];
    for (var s = 0; s < 4; s++) {
      var x = seeds[s] >>> 0;
      for (var i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619) >>> 0; }
      h += ('00000000' + x.toString(16)).slice(-8);
    }
    return h;
  }

  // Envolve o arquivo serializado num UnityFS (sem compressão, mesmo formato do Unity 6)
  function wrapUnityFS(sf, unityVer, cabName) {
    var enc = function (s) { var b = utf8(s); var o = new Uint8Array(b.length + 1); o.set(b); return o; };
    var cab = enc(cabName);
    var info = []; // blocksInfo
    function u32(n) { var a = new Uint8Array(4); new DataView(a.buffer).setUint32(0, n, false); return a; }
    function u16(n) { var a = new Uint8Array(2); new DataView(a.buffer).setUint16(0, n, false); return a; }
    function i64(n) { var a = new Uint8Array(8); var d = new DataView(a.buffer); d.setUint32(0, Math.floor(n / 4294967296), false); d.setUint32(4, n >>> 0, false); return a; }
    function cat(arrs) { var n = 0; arrs.forEach(function (a) { n += a.length; }); var o = new Uint8Array(n), p = 0; arrs.forEach(function (a) { o.set(a, p); p += a.length; }); return o; }
    var blocksInfo = cat([new Uint8Array(16), u32(1), u32(sf.length), u32(sf.length), u16(0x40),
      u32(1), i64(0), i64(sf.length), u32(4), cab]);
    var head = cat([enc('UnityFS'), u32(8), enc('5.x.x'), enc(unityVer)]);
    var fixedLen = head.length + 8 + 4 + 4 + 4;
    var pad = (16 - (fixedLen % 16)) % 16;
    var pad2 = (16 - ((fixedLen + pad + blocksInfo.length) % 16)) % 16; // dados começam alinhados em 16 (flag 0x200)
    var total = fixedLen + pad + blocksInfo.length + pad2 + sf.length;
    return cat([head, i64(total), u32(blocksInfo.length), u32(blocksInfo.length), u32(0x240), new Uint8Array(pad), blocksInfo, new Uint8Array(pad2), sf]);
  }

  // .pack = JSON do Newtonsoft: byte[] vira base64. O jogo só lê a build da plataforma atual (Android);
  // as outras ficam null (o jogo mostra "Pack doesn't support current platform" só se a do aparelho faltar).
  function makePackJson(bundle) {
    return '{"MacBuild":null,"WindowsBuild":null,"AndroidBuild":"' + bytesToB64(bundle) + '","IOS_Build":null,"CodeAssembly":null}';
  }

  var api = { fillTemplate: fillTemplate, wrapUnityFS: wrapUnityFS, makePackJson: makePackJson, b64ToBytes: b64ToBytes, hex32: hex32, utf8: utf8 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PackGen = api;
})(typeof window !== 'undefined' ? window : this);
