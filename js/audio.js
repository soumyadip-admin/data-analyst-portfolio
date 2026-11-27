/**
 * Studio Ghibli / Makoto Shinkai-inspired procedural anime soundscape & SFX.
 *
 * Synthesizes a warm felt piano melody, lush twilight string pad, occasional
 * glass wind chimes (furin), gentle river breeze, and crisp interactive anime
 * harp/sparkle UI effects using pure Web Audio API (zero external MP3 links).
 */
export class AnimeAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicBus = null;
    this.sfxBus = null;
    this.delayNode = null;
    this.enabled = false;
    this.loopTimer = null;
    this.chimeTimer = null;
    this.stepIndex = 0;

    // Warm nostalgic anime chord progression (in Hz):
    // Fmaj7 -> G6 -> Em7 -> Am9 -> Dm9 -> G13 -> Cmaj9 -> Am7
    this.progression = [
      { bass: 174.61, pad: [261.63, 329.63, 440.00], melody: [523.25, 659.25, 587.33, 440.00] },
      { bass: 196.00, pad: [293.66, 392.00, 493.88], melody: [587.33, 659.25, 783.99, 659.25] },
      { bass: 164.81, pad: [246.94, 329.63, 392.00], melody: [493.88, 587.33, 659.25, 493.88] },
      { bass: 220.00, pad: [261.63, 329.63, 493.88], melody: [523.25, 587.33, 659.25, 783.99] },
      { bass: 146.83, pad: [261.63, 329.63, 349.23], melody: [659.25, 587.33, 523.25, 440.00] },
      { bass: 196.00, pad: [246.94, 329.63, 392.00], melody: [587.33, 523.25, 493.88, 587.33] },
      { bass: 130.81, pad: [246.94, 293.66, 392.00], melody: [523.25, 659.25, 783.99, 987.77] },
      { bass: 220.00, pad: [261.63, 329.63, 392.00], melody: [880.00, 783.99, 659.25, 523.25] },
    ];
  }

  _ensureContext() {
    if (this.ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();

    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0001;
    this.master.connect(this.ctx.destination);

    // Lush stereo-like dreamy delay tail for anime piano & bells
    this.delayNode = this.ctx.createDelay(1.0);
    this.delayNode.delayTime.value = 0.36;
    const fb = this.ctx.createGain();
    fb.gain.value = 0.34;
    const wetFilter = this.ctx.createBiquadFilter();
    wetFilter.type = "lowpass";
    wetFilter.frequency.value = 2200;
    const wetGain = this.ctx.createGain();
    wetGain.gain.value = 0.32;

    this.delayNode.connect(wetFilter);
    wetFilter.connect(fb);
    fb.connect(this.delayNode);
    wetFilter.connect(wetGain);
    wetGain.connect(this.master);

    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = 0.62;
    this.musicBus.connect(this.master);
    this.musicBus.connect(this.delayNode);

    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = 0.72;
    this.sfxBus.connect(this.master);
    this.sfxBus.connect(this.delayNode);

    this._startRiverBreeze();
    return true;
  }

  start() {
    try {
      if (!this._ensureContext()) return false;
      if (this.ctx.state === "suspended") this.ctx.resume();

      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
      this.master.gain.exponentialRampToValueAtTime(0.32, now + 1.1);

      this.enabled = true;
      if (!this.loopTimer) {
        this._scheduleBar();
        this.loopTimer = setInterval(() => {
          if (this.enabled) this._scheduleBar();
        }, 3600);
      }
      if (!this.chimeTimer) {
        this.chimeTimer = setInterval(() => {
          if (this.enabled && Math.random() > 0.45) this._playWindChime();
        }, 5200);
      }
      return true;
    } catch {
      this.enabled = false;
      return false;
    }
  }

  stop() {
    this.enabled = false;
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
    this.master.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
  }

  toggle() {
    if (this.enabled) {
      this.stop();
    } else {
      this.start();
      this.playChime();
    }
    return this.enabled;
  }

  _startRiverBreeze() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.996 * b0 + w * 0.025;
      b1 = 0.985 * b1 + w * 0.028;
      b2 = 0.945 * b2 + w * 0.04;
      data[i] = (b0 + b1 + b2) * 0.38;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 380;
    filter.Q.value = 0.65;

    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.frequency.value = 0.09;
    lfoG.gain.value = 160;
    lfo.connect(lfoG);
    lfoG.connect(filter.frequency);

    const g = ctx.createGain();
    g.gain.value = 0.14;
    noise.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    noise.start();
    lfo.start();
  }

  /** Warm felt anime piano note (fundamental + soft harmonic overtone + gentle decay). */
  _playPianoNote(freq, startTime, duration = 2.2, velocity = 0.18) {
    const ctx = this.ctx;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = "triangle";
    osc2.type = "sine";
    osc1.frequency.setValueAtTime(freq, startTime);
    osc2.frequency.setValueAtTime(freq * 2, startTime);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(freq * 4.5, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.4), startTime + duration);

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    g2.gain.value = 0.24;

    g1.gain.setValueAtTime(0.0001, startTime);
    g1.gain.linearRampToValueAtTime(velocity, startTime + 0.018);
    g1.gain.exponentialRampToValueAtTime(velocity * 0.35, startTime + 0.45);
    g1.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(g1);
    g1.connect(this.musicBus);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration + 0.08);
    osc2.stop(startTime + duration + 0.08);
  }

  /** Airy warm twilight string pad swell under each bar. */
  _playPadChord(freqs, startTime, duration = 3.8) {
    const ctx = this.ctx;
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f * (1 + (idx - 1) * 0.0015), startTime);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(0.042, startTime + 1.1);
      g.gain.linearRampToValueAtTime(0.032, startTime + duration - 0.9);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(g);
      g.connect(this.musicBus);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.1);
    });
  }

  _scheduleBar() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime + 0.06;
    const bar = this.progression[this.stepIndex % this.progression.length];
    this.stepIndex++;

    // Warm string pad & gentle bass root
    this._playPadChord(bar.pad, now, 3.9);
    this._playPianoNote(bar.bass, now, 3.2, 0.16);
    this._playPianoNote(bar.bass * 1.5, now + 0.9, 2.4, 0.10);

    // Expressive Ghibli-style floating felt piano arpeggio
    const timings = [0.0, 0.9, 1.8, 2.7];
    bar.melody.forEach((note, i) => {
      if (i === 2 && Math.random() < 0.25) return; // gentle human breathing space
      const jitter = (Math.random() - 0.5) * 0.03;
      this._playPianoNote(note, now + timings[i] + jitter, 2.1, i === 0 ? 0.17 : 0.13);
    });
  }

  /** Delicate Japanese glass wind chime (furin) floating on the sakura breeze. */
  _playWindChime() {
    if (!this.ctx || !this.enabled) return;
    const notes = [1046.5, 1174.66, 1318.5, 1567.98, 1760.0];
    const now = this.ctx.currentTime;
    const count = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < count; i++) {
      const f = notes[Math.floor(Math.random() * notes.length)];
      const t = now + i * (0.14 + Math.random() * 0.16);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.055, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.45);
      osc.connect(g);
      g.connect(this.musicBus);
      osc.start(t);
      osc.stop(t + 1.5);
    }
  }

  /* ----------------------------------------------------------- Interactive SFX */

  playChime(freq = 783.99) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    [1, 1.5].forEach((mult, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq * mult, now + idx * 0.06);
      g.gain.setValueAtTime(0.0001, now + idx * 0.06);
      g.gain.linearRampToValueAtTime(0.14, now + idx * 0.06 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 0.9);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.95);
    });
  }

  playOpen() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const arp = [523.25, 659.25, 783.99, 1046.5];
    arp.forEach((f, i) => {
      const t = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.8);
    });
  }

  playStep() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.24);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.10, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.6);
  }
}
