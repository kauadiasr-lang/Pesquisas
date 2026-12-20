/* Orbitforge — áudio procedural (WebAudio): motor, vento, estágio, explosão, pouso, conquista. Sem arquivos de som. */
(function (root) {
  'use strict';
  let vol = 0.7, ctx = null, master, eng, engLp, rumble, wind, windBp, noiseBuf, muted = false;
  try { muted = localStorage.getItem('orbitforge.snd') === '0'; const sv = parseFloat(localStorage.getItem('orbitforge.vol')); if (sv >= 0 && sv <= 1) vol = sv; } catch (e) { }
  const last = { eng: 0, rumble: 0, wind: 0, lp: 0 };
  /* ── amostras gravadas (sfx-data.js). Enquanto não decodificam, vale o som procedural; depois, só as gravações. ── */
  const S = { buf: {}, ready: false, loops: {}, rec: {}, voices: 0 };
  function loadSamples() {
    const src = root.OF_SFX; if (!src || S.loading) return; S.loading = true; let n = Object.keys(src).length;
    for (const k of Object.keys(src)) {
      try {
        const bin = atob(src[k]), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        const done = b => { if (b) S.buf[k] = b; if (--n === 0) startLoops(); };
        const p = ctx.decodeAudioData(u.buffer, done, () => done(null)); if (p && p.catch) p.catch(() => { });
      } catch (e) { if (--n === 0) startLoops(); }
    }
  }
  function mkLoop(name) { if (!S.buf[name]) return null; const s = ctx.createBufferSource(); s.buffer = S.buf[name]; s.loop = true; const g = ctx.createGain(); g.gain.value = 0; s.connect(g); g.connect(master); s.start(); return { s, g }; }
  function startLoops() { S.loops.engine = mkLoop('engine'); S.loops.wind = mkLoop('wind'); S.loops.hiss = mkLoop('hiss'); S.loops.plasma = mkLoop('plasma'); S.ready = !!S.buf.engine; }
  /** toca uma gravação: sorteia entre variantes, pitch com jitter, limite de vozes e intervalo mínimo por som */
  function play(names, vol, jit) {
    if (!ctx || !S.ready) return false; const name = Array.isArray(names) ? names[Math.floor(Math.random() * names.length)] : names, b = S.buf[name]; if (!b) return false;
    const t = ctx.currentTime; if (S.rec[name] && t - S.rec[name] < 0.05) return true; if (S.voices >= 14) return true; S.rec[name] = t;
    const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = 1 + (Math.random() - 0.5) * 2 * (jit == null ? 0.06 : jit); const g = ctx.createGain(); g.gain.value = vol == null ? 1 : vol; s.connect(g); g.connect(master);
    last.played = name; S.voices++; s.onended = () => { S.voices--; }; s.start(t); return true;
  }
  function mkNoise(c) {
    const len = c.sampleRate * 2, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); let l = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; }
    return b;
  }
  function loopNoise(c, out) { const s = c.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.connect(out); s.start(); return s; }
  let hiss = null, hissHp = null, plasmaG = null, plasmaLp = null;
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (root.AudioContext || root.webkitAudioContext)(); } catch (e) { ctx = null; return; }
    noiseBuf = mkNoise(ctx);
    master = ctx.createGain(); master.gain.value = muted ? 0 : vol; master.connect(ctx.destination);
    engLp = ctx.createBiquadFilter(); engLp.type = 'lowpass'; engLp.frequency.value = 200; eng = ctx.createGain(); eng.gain.value = 0; engLp.connect(eng); eng.connect(master); loopNoise(ctx, engLp);
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 41; rumble = ctx.createGain(); rumble.gain.value = 0; const rl = ctx.createBiquadFilter(); rl.type = 'lowpass'; rl.frequency.value = 120; o.connect(rl); rl.connect(rumble); rumble.connect(master); o.start();
    hissHp = ctx.createBiquadFilter(); hissHp.type = 'highpass'; hissHp.frequency.value = 3200; hiss = ctx.createGain(); hiss.gain.value = 0; hissHp.connect(hiss); hiss.connect(master); loopNoise(ctx, hissHp);
    plasmaLp = ctx.createBiquadFilter(); plasmaLp.type = 'lowpass'; plasmaLp.frequency.value = 400; plasmaG = ctx.createGain(); plasmaG.gain.value = 0; plasmaLp.connect(plasmaG); plasmaG.connect(master); loopNoise(ctx, plasmaLp);
    setTimeout(loadSamples, 0);
    windBp = ctx.createBiquadFilter(); windBp.type = 'bandpass'; windBp.frequency.value = 900; windBp.Q.value = 0.6; wind = ctx.createGain(); wind.gain.value = 0; windBp.connect(wind); wind.connect(master); loopNoise(ctx, windBp);
  }
  const tgt = (p, v) => { if (ctx && Number.isFinite(v)) p.setTargetAtTime(v, ctx.currentTime, 0.08); };
  /** s: {thr (0..1), air (0..1), q (Pa), active (bool), heat (0..1: capa de plasma da reentrada)} */
  function update(s) {
    if (!ctx) return; const on = s && s.active;
    const t = on ? (+s.thr || 0) : 0, air = (s && +s.air) || 0;
    last.eng = t * (0.12 + 0.3 * (0.35 + 0.65 * air)); last.rumble = t * 0.16; last.lp = 140 + t * 520 + air * 160;
    last.wind = on ? Math.min(0.22, (s.q || 0) / 120000) : 0; last.heat = on ? Math.max(0, Math.min(1, +s.heat || 0)) : 0;
    tgt(plasmaG.gain, last.heat * 0.16); tgt(plasmaLp.frequency, 300 + last.heat * 900);
    tgt(hiss.gain, on ? Math.min(1, +s.rcs || 0) * 0.09 : 0);
    sampleUpdate(s, on, t, air);
    tgt(eng.gain, last.eng); tgt(rumble.gain, last.rumble); tgt(engLp.frequency, last.lp); tgt(wind.gain, last.wind); tgt(windBp.frequency, 500 + Math.min(2500, (s && s.q || 0) / 40));
  }
  function sampleUpdate(s, on, t, air) {
    const L = S.loops; if (!S.ready) return;
    for (const g of [eng, rumble, wind, hiss, plasmaG]) if (g) tgt(g.gain, 0);
    if (L.plasma) { tgt(L.plasma.g.gain, last.heat * 0.75); tgt(L.plasma.s.playbackRate, 0.8 + 0.35 * last.heat); } // rugido do plasma cresce com o brilho da reentrada
    if (L.engine) { tgt(L.engine.g.gain, t * (0.35 + 0.35 * (0.3 + 0.7 * air))); tgt(L.engine.s.playbackRate, 0.75 + 0.45 * t); }
    if (L.wind) tgt(L.wind.g.gain, on ? Math.min(0.6, (s.q || 0) / 60000) : 0);
    if (L.hiss) tgt(L.hiss.g.gain, on ? Math.min(1, +s.rcs || 0) * 0.35 : 0);
  }
  function burst(freqFrom, freqTo, type, dur, vol, q) {
    if (!ctx) return; const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q || 0.8;
    f.frequency.setValueAtTime(freqFrom, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t + dur); const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  function thump(f0, f1, dur, vol) {
    if (!ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function chime() {
    if (!ctx) return; const t = ctx.currentTime;
    [[659, 0], [880, 0.14], [1318, 0.3]].forEach(([f, d]) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.18, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.7); o.connect(g); g.connect(master); o.start(t + d); o.stop(t + d + 0.8); });
  }
  function sfx(n) {
    if (!ctx) return; last.sfx = n;
    if (S.ready) {
      if (n === 'stage') { play(['clank', 'lock'], 0.8); play('ignite', 0.5, 0.1); return; }
      if (n === 'boom') { play(['boom', 'boom2'], 1, 0.08); return; }
      if (n === 'land') { play('thud', 0.8); return; }
      if (n === 'chime') { play('ok', 0.7); return; }
      if (n === 'click') { play(['click', 'click2'], 0.6); return; }
      if (n === 'deny') { const t = Date.now(); if (t - (sfx.denyT || 0) < 1500) return; sfx.denyT = t; play('click2', 0.35); return; } // recusa: só um toque discreto (o som de erro antigo incomodava), no máximo 1 a cada 1,5 s
      if (n === 'coin') { play('coin', 0.7); return; }
      if (n === 'alarm') { play('alarm', 0.6, 0.02); return; }
      if (n === 'dock') { play(['dock', 'lock'], 0.8); return; }
      if (n === 'chute') { play(['chute', 'chute2'], 0.85, 0.08); return; } // paraquedas abrindo (tecido estalando)
      if (n === 'legs') { play(['legs', 'legs2'], 0.6, 0.05); return; } // pernas: atuador hidráulico
      if (n === 'solar') { play(['solar', 'solar2'], 0.5, 0.06); return; } // painéis: servo
      if (n === 'fairing') { play('lock', 0.35); play('fairing', 0.9, 0.05); return; } // carenagem: estouro dos parafusos e as conchas se soltando
      if (n === 'snap') { play(['snap', 'snap2'], 0.55, 0.08); return; } // peça encaixando no construtor
      if (n === 'sample') { play(['snap', 'snap2'], 0.45, 0.12); return; } // caminhada: pá raspando o chão (gravações reaproveitadas)
      if (n === 'flag') { play('clank', 0.6, 0.05); play('snap', 0.4, 0.08); return; } // haste da bandeira cravada
      if (n === 'photo') { play('click', 0.8); play('click2', 0.5, 0.05); return; } // obturador
      if (n === 'leak') { play('hiss', 0.6, 0.06); return; } // ar vazando do traje
      if (n === 'repair') { play('lock', 0.55, 0.06); return; } // remendo travando
      if (n === 'box') { play('thud', 0.6); play('clank', 0.35, 0.06); return; } // caixa de O₂ no chão
      if (n === 'faint') { play('thud', 0.45, 0.05); return; } // astronauta caindo
    }
    if (n === 'chute') { burst(1800, 300, 'bandpass', 0.35, 0.4, 0.7); return; } if (n === 'legs' || n === 'solar') { burst(900, 500, 'bandpass', 0.6, 0.12, 4); return; } if (n === 'fairing') { burst(3000, 300, 'bandpass', 0.2, 0.6, 1.5); thump(140, 60, 0.15, 0.4); return; } if (n === 'snap') { burst(4000, 2500, 'bandpass', 0.04, 0.18, 4); return; }
    if (n === 'deny') { burst(1400, 600, 'bandpass', 0.04, 0.08, 2); return; } if (n === 'coin') { chime(); return; } if (n === 'dock') { thump(120, 60, 0.15, 0.5); return; } if (n === 'alarm') { chime(); return; }
    if (n === 'stage') { burst(2200, 400, 'bandpass', 0.18, 0.5, 2); thump(90, 40, 0.25, 0.7); }
    else if (n === 'boom') { burst(2400, 60, 'lowpass', 1.8, 1.0, 0.5); thump(70, 25, 1.1, 0.9); }
    else if (n === 'land') { thump(110, 45, 0.3, 0.6); burst(800, 150, 'lowpass', 0.25, 0.3); }
    else if (n === 'chime') chime();
    else if (n === 'click') burst(3000, 1500, 'bandpass', 0.05, 0.15, 3);
  }
  function setMuted(m) { muted = !!m; try { localStorage.setItem('orbitforge.snd', muted ? '0' : '1'); } catch (e) { } if (ctx) master.gain.setTargetAtTime(muted ? 0 : vol, ctx.currentTime, 0.05); }
  function setVolume(x) { vol = Math.max(0, Math.min(1, x)); try { localStorage.setItem('orbitforge.vol', String(vol)); } catch (e) { } if (ctx && !muted) master.gain.setTargetAtTime(vol, ctx.currentTime, 0.05); }
  root.OFAudio = { setVolume, getVolume: () => vol, init, update, sfx, setMuted, isMuted: () => muted, debug: () => Object.assign({ bufs: Object.keys(S.buf).sort(), plasmaLoop: !!S.loops.plasma, samples: S.ready, voices: S.voices, ctx: !!ctx, state: ctx && ctx.state, muted: muted }, last) };
  // Segundo plano (Home/trocar de app): silencia de vez; ao voltar, retoma o contexto.
  function suspend() { try { if (ctx && ctx.state === 'running') ctx.suspend(); } catch (e) { } }
  function resume() { try { if (ctx && ctx.state === 'suspended') ctx.resume(); } catch (e) { } }
  root.OFAudio.suspend = suspend; root.OFAudio.resume = resume;
  if (root.document) root.document.addEventListener('visibilitychange', () => { root.document.hidden ? suspend() : resume(); });
  if (root.document) { const g = () => init(); ['pointerdown', 'keydown', 'touchstart'].forEach(e => root.document.addEventListener(e, g, { passive: true })); }
})(typeof window !== 'undefined' ? window : this);
