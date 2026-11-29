// Ember Clash — synthesized sound effects with plain WebAudio.
// No audio files, no network: every sound is an oscillator or filtered
// noise burst built at run time. Silent until the first user gesture.
export class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  _noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t);
  }

  hit() {
    this._noise(0.12, 0.9, 1800);
    this._tone(160, 0.1, 'square', 0.5, 60);
  }

  block() {
    this._tone(320, 0.07, 'triangle', 0.5, 220);
    this._noise(0.05, 0.3, 4000);
  }

  jump() {
    this._tone(280, 0.14, 'sine', 0.35, 620);
  }

  special() {
    this._tone(520, 0.28, 'sawtooth', 0.4, 140);
    this._noise(0.25, 0.4, 2400);
  }

  ko() {
    this._tone(90, 0.7, 'sawtooth', 0.7, 30);
    this._noise(0.5, 0.8, 900);
  }

  round() {
    this._tone(660, 0.09, 'square', 0.4);
    setTimeout(() => this._tone(880, 0.16, 'square', 0.45), 110);
  }

  select() {
    this._tone(740, 0.07, 'triangle', 0.4, 990);
  }
}
