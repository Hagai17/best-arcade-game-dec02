// Synthesised sound: every effect is built from WebAudio oscillators, so the
// game ships no audio files and needs no network. Created lazily on the first
// user gesture (browsers block audio before one).

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  // A short tone with a pitch slide and a decay envelope.
  blip(freqFrom, freqTo, seconds, type, volume) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freqFrom, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t + seconds);
    gain.gain.setValueAtTime(volume || 0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  }

  // A filtered noise burst (whoosh / thud).
  noise(seconds, filterFreq, volume) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume || 0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t);
  }

  // Pickup: pitch climbs with the combo multiplier, so a hot streak sounds hot.
  pickup(multiplier) {
    const base = 520 + Math.min(multiplier, 8) * 55;
    this.blip(base, base * 1.6, 0.12, 'sine', 0.22);
    this.blip(base * 2, base * 2.4, 0.07, 'triangle', 0.08);
  }

  sunspore() {
    this.blip(660, 1320, 0.25, 'sine', 0.25);
    this.blip(990, 1980, 0.3, 'triangle', 0.12);
  }

  graze() {
    this.blip(1400, 900, 0.08, 'square', 0.06);
  }

  dash() {
    this.noise(0.18, 2400, 0.22);
  }

  hit() {
    this.noise(0.3, 420, 0.4);
    this.blip(220, 55, 0.35, 'sawtooth', 0.25);
  }

  powerup() {
    this.blip(392, 392, 0.1, 'triangle', 0.2);
    this.blip(523, 523, 0.1, 'triangle', 0.2);
    this.blip(659, 659, 0.18, 'triangle', 0.2);
  }

  waveClear() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => {
      setTimeout(() => this.blip(n, n, 0.22, 'triangle', 0.2), i * 95);
    });
  }

  gameOver() {
    const notes = [392, 330, 262, 196];
    notes.forEach((n, i) => {
      setTimeout(() => this.blip(n, n * 0.92, 0.32, 'sawtooth', 0.14), i * 170);
    });
  }

  // A soft two-note night pulse while the title screen is up.
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    const scale = [262, 330, 392, 494, 392, 330];
    this.musicTimer = setInterval(() => {
      if (this.muted) return;
      const n = scale[this.musicStep % scale.length];
      this.musicStep++;
      this.blip(n, n, 0.5, 'sine', 0.05);
    }, 620);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
