// Ember Isles — sounds, synthesised with WebAudio. No audio files: every
// effect is a short oscillator or noise burst, so the game stays self-contained.
export function createAudio() {
  let ctx = null;
  const audio = {
    enabled: false,
    unlock() {
      if (ctx) { audio.enabled = true; return; }
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        audio.enabled = true;
      } catch { ctx = null; }
    },
    tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
      if (!audio.enabled || !ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t); osc.stop(t + dur + 0.02);
    },
    noise(dur, vol = 0.1) {
      if (!audio.enabled || !ctx) return;
      const t = ctx.currentTime;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.buffer = buf;
      src.connect(gain).connect(ctx.destination);
      src.start(t);
    },
    chop() { audio.noise(0.09, 0.16); audio.tone(180, 0.08, 'square', 0.06, 90); },
    pickup() { audio.tone(620, 0.09, 'sine', 0.1, 940); },
    craft() { audio.tone(320, 0.1, 'triangle', 0.1); setTimeout(() => audio.tone(480, 0.12, 'triangle', 0.1), 90); },
    eat() { audio.tone(300, 0.08, 'sine', 0.09, 420); },
    hurt() { audio.tone(160, 0.18, 'sawtooth', 0.12, 70); },
    wolf() { audio.tone(220, 0.35, 'sawtooth', 0.07, 110); },
    fire() { audio.noise(0.25, 0.05); },
    dawn() { audio.tone(392, 0.25, 'sine', 0.08); setTimeout(() => audio.tone(523, 0.3, 'sine', 0.08), 160); },
  };
  return audio;
}
