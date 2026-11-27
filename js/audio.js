/**
 * Subtle procedural Web Audio ambience (gentle sunset breeze + soft river hush +
 * warm harmonic chimes when inspecting landmarks). Strictly opt-in: nothing
 * plays until the visitor clicks the sound button.
 */
export class Soundscape {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.master = null;
    this.nodes = [];
  }

  toggle() {
    if (!this.enabled) {
      this.start();
    } else {
      this.stop();
    }
    return this.enabled;
  }

  start() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!this.ctx) {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.0001;
        this.master.connect(this.ctx.destination);
        this._buildAmbience();
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
      this.master.gain.exponentialRampToValueAtTime(0.18, now + 1.2);
      this.enabled = true;
      this.chime(523.25);
    } catch {
      this.enabled = false;
    }
  }

  stop() {
    if (!this.ctx || !this.master) {
      this.enabled = false;
      return;
    }
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
    this.master.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    this.enabled = false;
  }

  _buildAmbience() {
    const ctx = this.ctx;
    // Soft filtered pink-ish noise for gentle river & warm evening breeze
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      data[i] = (b0 + b1 + b2) * 0.45;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    filter.Q.value = 0.7;

    // Gentle LFO breathing the breeze filter
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.11;
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const breezeGain = ctx.createGain();
    breezeGain.gain.value = 0.35;
    noise.connect(filter);
    filter.connect(breezeGain);
    breezeGain.connect(this.master);
    noise.start();
    lfo.start();

    // Ultra-soft warm sunset fifth drone (C3 + G3 + D4, barely audible shimmer)
    const freqs = [130.81, 196.0, 293.66];
    for (const f of freqs) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = f;
      g.gain.value = 0.035;
      osc.connect(g);
      g.connect(this.master);
      osc.start();
      this.nodes.push(osc, g);
    }
    this.nodes.push(noise, filter, lfo, lfoGain, breezeGain);
  }

  chime(freq = 587.33) {
    if (!this.enabled || !this.ctx || !this.master) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc2.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 1.5, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.18, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
      osc.connect(g);
      osc2.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc2.start(now);
      osc.stop(now + 1.15);
      osc2.stop(now + 1.15);
    } catch {
      // Ignore audio edge cases
    }
  }
}
