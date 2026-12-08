/** Procedural SFX via Web Audio API */

export class AudioBus {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.master = null;
  }

  async unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.42;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') await this.ctx.resume();
  }

  setEnabled(on) {
    this.enabled = on;
    if (this.master) this.master.gain.value = on ? 0.42 : 0;
  }

  _t() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  _osc(type, freq, dur, gain = 0.2, slideTo = null) {
    if (!this.enabled || !this.ctx) return;
    const t = this._t();
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo != null) {
      o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    }
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  _noise(dur, gain = 0.15, filterFreq = 1800) {
    if (!this.enabled || !this.ctx) return;
    const t = this._t();
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + dur);
  }

  flap() {
    this._osc('triangle', 520, 0.08, 0.1, 280);
    this._noise(0.05, 0.05, 2200);
  }

  score() {
    this._osc('square', 660, 0.07, 0.07, 880);
    this._osc('triangle', 880, 0.12, 0.06, 1320);
  }

  hit() {
    this._noise(0.16, 0.22, 900);
    this._osc('sawtooth', 180, 0.18, 0.12, 60);
  }

  gameOver() {
    this._osc('triangle', 320, 0.2, 0.1, 140);
    this._osc('sine', 220, 0.35, 0.08, 90);
    this._noise(0.25, 0.1, 600);
  }

  record() {
    this._osc('square', 523, 0.1, 0.08);
    setTimeout(() => this._osc('square', 659, 0.1, 0.08), 90);
    setTimeout(() => this._osc('square', 784, 0.18, 0.1), 180);
  }
}
