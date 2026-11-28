/* Soft synthesised sounds (WebAudio). Nothing is recorded or loaded from anywhere. */
(function () {
  'use strict';
  const KK = (window.KK = window.KK || {});
  let ctx = null, master = null, noiseBuf = null, lastAt = 0, purr = null;
  const S = (KK.Sound = { enabled: true, volume: 0.5 });

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      ctx = new AC(); master = ctx.createGain(); master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    master.gain.value = Math.pow(S.volume, 1.6) * 0.9;
    return true;
  }
  function noise(freq, q, dur, gain, when) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.playbackRate.value = 0.9 + Math.random() * 0.2;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq * (0.92 + Math.random() * 0.16); f.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(gain, when + 0.0015); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    src.connect(f); f.connect(g); g.connect(master); src.start(when, Math.random() * 0.2, dur + 0.02);
  }
  function thump(freq, dur, gain, when) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(freq * (0.94 + Math.random() * 0.12), when); o.frequency.exponentialRampToValueAtTime(freq * 0.55, when + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, when); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g); g.connect(master); o.start(when); o.stop(when + dur + 0.02);
  }
  S.play = function (kind, arg) {
    if (!S.enabled || S.volume <= 0 || !ensure()) return;
    const t = ctx.currentTime;
    if (kind !== 'purr' && t - lastAt < 0.018) return; lastAt = t;
    switch (kind) {
      case 'key': {
        const big = arg === 57 || arg === 28 || arg === 14, mod = KK.isModifier && KK.isModifier(arg);
        noise(big ? 1900 : 3000, 1.1, 0.03, mod ? 0.18 : 0.42, t);
        thump(big ? 105 : 160, 0.07, mod ? 0.25 : 0.55, t);
        break;
      }
      case 'click': noise(4200, 2, 0.012, 0.5, t); thump(220, 0.03, 0.25, t); break;
      case 'clickUp': noise(3600, 2, 0.009, 0.25, t); break;
      case 'scroll': noise(2200, 3, 0.012, 0.22, t); break;
      case 'purr': {
        if (purr && t < purr.until) { purr.until = t + 1.3; break; }
        const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
        const am = ctx.createGain(); am.gain.value = 0.5;
        const lfo = ctx.createOscillator(); lfo.frequency.value = 24; const lg = ctx.createGain(); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain);
        const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.25); g.gain.setValueAtTime(0.5, t + 1.0); g.gain.linearRampToValueAtTime(0, t + 1.5);
        src.connect(lp); lp.connect(am); am.connect(g); g.connect(master); src.start(t); lfo.start(t); src.stop(t + 1.6); lfo.stop(t + 1.6);
        purr = { until: t + 1.3 }; break;
      }
    }
  };
})();
