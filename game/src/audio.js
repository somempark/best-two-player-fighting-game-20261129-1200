// Synthesized sound effects on WebAudio: no audio files, no network, just
// oscillators and filtered noise. The context is created on the first user
// gesture (browsers block audio before one), and every call is guarded so
// the game still runs where audio is unavailable. Safe to import in Node:
// nothing runs at import time.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx || typeof window === 'undefined') return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const c = ensure();
    if (!c || muted) return;
    try {
      if (c.state === 'suspended') void c.resume();
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), c.currentTime + dur);
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      osc.connect(gain).connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + dur);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  function noise(dur, vol, freq) {
    const c = ensure();
    if (!c || muted) return;
    try {
      if (c.state === 'suspended') void c.resume();
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = freq;
      const gain = c.createGain();
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      src.connect(filter).connect(gain).connect(c.destination);
      src.start();
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  return {
    // Call from a key/click handler so the browser allows audio afterwards.
    unlock() {
      ensure();
    },
    sfx(name) {
      if (muted) return;
      switch (name) {
        case 'jab':
          noise(0.07, 0.25, 1800);
          tone(180, 0.07, 'square', 0.12, 90);
          break;
        case 'kick':
          noise(0.1, 0.3, 1200);
          tone(120, 0.12, 'square', 0.18, 55);
          break;
        case 'block':
          tone(520, 0.06, 'triangle', 0.16, 340);
          noise(0.05, 0.12, 3200);
          break;
        case 'special':
          tone(220, 0.35, 'sawtooth', 0.14, 880);
          noise(0.3, 0.12, 2400);
          break;
        case 'ko':
          tone(90, 0.5, 'sine', 0.35, 35);
          noise(0.4, 0.3, 700);
          break;
        case 'round':
          tone(660, 0.12, 'sine', 0.2);
          tone(880, 0.18, 'sine', 0.2);
          break;
        case 'jump':
          noise(0.08, 0.08, 2600);
          break;
        case 'select':
          tone(520, 0.07, 'sine', 0.15, 780);
          break;
        default:
          break;
      }
    },
    setMuted(value) {
      muted = Boolean(value);
    },
    isMuted() {
      return muted;
    },
  };
}
