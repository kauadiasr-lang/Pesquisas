/* Orbitforge — áudio procedural (WebAudio): motor, vento, estágio, explosão, pouso, conquista. Sem arquivos de som. */
(function (root) {
  'use strict';
  let vol = 0.7, ctx = null, master, eng, engLp, rumble, wind, windBp, noiseBuf, muted = false;
  try { muted = localStorage.getItem('orbitforge.snd') === '0'; const sv = parseFloat(localStorage.getItem('orbitforge.vol')); if (sv >= 0 && sv <= 1) vol = sv; } catch (e) { }
  const last = { eng: 0, rumble: 0, wind: 0, lp: 0 };
  function mkNoise(c) {
    const len = c.sampleRate * 2, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); let l = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; }
    return b;
  }
  function loopNoise(c, out) { const s = c.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.connect(out); s.start(); return s; }
  let hiss = null, hissHp = null;
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (root.AudioContext || root.webkitAudioContext)(); } catch (e) { ctx = null; return; }
    noiseBuf = mkNoise(ctx);
    master = ctx.createGain(); master.gain.value = muted ? 0 : vol; master.connect(ctx.destination);
    engLp = ctx.createBiquadFilter(); engLp.type = 'lowpass'; engLp.frequency.value = 200; eng = ctx.createGain(); eng.gain.value = 0; engLp.connect(eng); eng.connect(master); loopNoise(ctx, engLp);
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 41; rumble = ctx.createGain(); rumble.gain.value = 0; const rl = ctx.createBiquadFilter(); rl.type = 'lowpass'; rl.frequency.value = 120; o.connect(rl); rl.connect(rumble); rumble.connect(master); o.start();
    hissHp = ctx.createBiquadFilter(); hissHp.type = 'highpass'; hissHp.frequency.value = 3200; hiss = ctx.createGain(); hiss.gain.value = 0; hissHp.connect(hiss); hiss.connect(master); loopNoise(ctx, hissHp);
    windBp = ctx.createBiquadFilter(); windBp.type = 'bandpass'; windBp.frequency.value = 900; windBp.Q.value = 0.6; wind = ctx.createGain(); wind.gain.value = 0; windBp.connect(wind); wind.connect(master); loopNoise(ctx, windBp);
  }
  const tgt = (p, v) => { if (ctx && Number.isFinite(v)) p.setTargetAtTime(v, ctx.currentTime, 0.08); };
  /** s: {thr (0..1), air (0..1), q (Pa), active (bool)} */
  function update(s) {
    if (!ctx) return; const on = s && s.active;
    const t = on ? (+s.thr || 0) : 0, air = (s && +s.air) || 0;
    last.eng = t * (0.12 + 0.3 * (0.35 + 0.65 * air)); last.rumble = t * 0.16; last.lp = 140 + t * 520 + air * 160;
    last.wind = on ? Math.min(0.22, (s.q || 0) / 120000) : 0;
    tgt(hiss.gain, on ? Math.min(1, +s.rcs || 0) * 0.09 : 0);
    tgt(eng.gain, last.eng); tgt(rumble.gain, last.rumble); tgt(engLp.frequency, last.lp); tgt(wind.gain, last.wind); tgt(windBp.frequency, 500 + Math.min(2500, (s && s.q || 0) / 40));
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
    if (n === 'stage') { burst(2200, 400, 'bandpass', 0.18, 0.5, 2); thump(90, 40, 0.25, 0.7); }
    else if (n === 'boom') { burst(2400, 60, 'lowpass', 1.8, 1.0, 0.5); thump(70, 25, 1.1, 0.9); }
    else if (n === 'land') { thump(110, 45, 0.3, 0.6); burst(800, 150, 'lowpass', 0.25, 0.3); }
    else if (n === 'chime') chime();
    else if (n === 'click') burst(3000, 1500, 'bandpass', 0.05, 0.15, 3);
  }
  function setMuted(m) { muted = !!m; try { localStorage.setItem('orbitforge.snd', muted ? '0' : '1'); } catch (e) { } if (ctx) master.gain.setTargetAtTime(muted ? 0 : vol, ctx.currentTime, 0.05); }
  function setVolume(x) { vol = Math.max(0, Math.min(1, x)); try { localStorage.setItem('orbitforge.vol', String(vol)); } catch (e) { } if (ctx && !muted) master.gain.setTargetAtTime(vol, ctx.currentTime, 0.05); }
  root.OFAudio = { setVolume, getVolume: () => vol, init, update, sfx, setMuted, isMuted: () => muted, debug: () => Object.assign({ ctx: !!ctx, state: ctx && ctx.state, muted: muted }, last) };
  // Segundo plano (Home/trocar de app): silencia de vez; ao voltar, retoma o contexto.
  function suspend() { try { if (ctx && ctx.state === 'running') ctx.suspend(); } catch (e) { } }
  function resume() { try { if (ctx && ctx.state === 'suspended') ctx.resume(); } catch (e) { } }
  root.OFAudio.suspend = suspend; root.OFAudio.resume = resume;
  if (root.document) root.document.addEventListener('visibilitychange', () => { root.document.hidden ? suspend() : resume(); });
  if (root.document) { const g = () => init(); ['pointerdown', 'keydown', 'touchstart'].forEach(e => root.document.addEventListener(e, g, { passive: true })); }
})(typeof window !== 'undefined' ? window : this);
