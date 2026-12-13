'use strict';

const Sfx = {
  ctx: null,
  muted: false,
  musicOn: true,
  timer: null,
  step: 0,

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
        this.ctx = null;
      }
      if (this.ctx) this.startMusic();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  tone(freq, dur, type, vol, slide) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol || 0.06, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.05);
  },

  hit() { this.tone(200, 0.1, 'square', 0.08, -120); this.tone(90, 0.15, 'sawtooth', 0.05, -40); },
  slash() { this.tone(520, 0.08, 'square', 0.045, -260); },
  spin() { this.tone(300, 0.25, 'sawtooth', 0.07, 300); },
  hurt() { this.tone(160, 0.25, 'sawtooth', 0.09, -100); },
  pick() { this.tone(660, 0.08, 'square', 0.05, 300); this.tone(990, 0.1, 'square', 0.04, 200); },
  coin() { this.tone(880, 0.07, 'square', 0.05, 400); this.tone(1320, 0.09, 'square', 0.04, 200); },
  level() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.18, 'square', 0.06), i * 110)); },
  quest() { [392, 523, 659].forEach((f, i) => setTimeout(() => this.tone(f, 0.2, 'triangle', 0.07), i * 130)); },
  menu() { this.tone(440, 0.05, 'square', 0.04, 0); },
  potion() { this.tone(300, 0.15, 'sine', 0.07, 200); this.tone(500, 0.2, 'sine', 0.05, 150); },
  die() { [300, 250, 200, 150, 100].forEach((f, i) => setTimeout(() => this.tone(f, 0.25, 'sawtooth', 0.07, -30), i * 160)); },
  boss() { this.tone(60, 0.8, 'sawtooth', 0.1, 20); },
  buy() { this.tone(700, 0.08, 'square', 0.05, 150); },
  err() { this.tone(140, 0.2, 'square', 0.06, -40); },

  MELODY: [220, 0, 262, 330, 294, 0, 262, 220, 196, 0, 220, 262, 330, 294, 262, 220],
  BASS: [110, 0, 0, 110, 0, 0, 98, 0, 87, 0, 0, 87, 0, 98, 0, 0],

  startMusic() {
    if (this.timer) return;
    this.timer = setInterval(() => {
      if (!this.musicOn || this.muted || !this.ctx) return;
      const i = this.step % 16;
      const m = this.MELODY[i];
      if (m) this.tone(m, 0.18, 'triangle', 0.035);
      const b = this.BASS[i];
      if (b) this.tone(b, 0.3, 'triangle', 0.05);
      this.step++;
    }, 210);
  },

  toggleMusic() {
    this.musicOn = !this.musicOn;
    return this.musicOn;
  }
};
