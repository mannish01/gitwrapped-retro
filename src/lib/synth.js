/**
 * Procedural Web Audio retro soundtrack engine.
 * Zero external MP3 files — generates ambient theme-aware synth loops live.
 */

const PROFILES = {
  cyber: {
    bpm: 118,
    wave: 'sawtooth',
    filterFreq: 720,
    notes: [110, 110, 130.81, 110, 146.83, 110, 164.81, 130.81],
    bassWave: 'square',
    bassFreq: 55,
  },
  vapor: {
    bpm: 84,
    wave: 'triangle',
    filterFreq: 950,
    notes: [220, 261.63, 329.63, 392.0, 329.63, 261.63, 246.94, 293.66],
    bassWave: 'sine',
    bassFreq: 110,
  },
  lofi: {
    bpm: 76,
    wave: 'sine',
    filterFreq: 680,
    notes: [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 349.23],
    bassWave: 'triangle',
    bassFreq: 130.81,
  },
  chiptune: {
    bpm: 110,
    wave: 'square',
    filterFreq: 1100,
    notes: [293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 329.63],
    bassWave: 'triangle',
    bassFreq: 73.42,
  },
};

function getProfileForTheme(themeId) {
  if (['matrix', 'cyberpunk', 'amber_crt', 'terminal_blue'].includes(themeId)) return PROFILES.cyber;
  if (['vaporwave', 'synthwave_84', 'dracula', 'rose_pine'].includes(themeId)) return PROFILES.vapor;
  if (['paper', 'retro_9009', 'cherry_blossom', 'everforest', 'nord'].includes(themeId)) return PROFILES.lofi;
  return PROFILES.chiptune;
}

class RetroSynthEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.timer = null;
    this.step = 0;
    this.playing = false;
    this.themeId = 'serika_dark';
  }

  ensureCtx() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.08;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playStep() {
    const ctx = this.ensureCtx();
    if (!ctx || !this.master) return;

    const p = getProfileForTheme(this.themeId);
    const now = ctx.currentTime;
    const freq = p.notes[this.step % p.notes.length];

    // Lead arp note through lowpass filter
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = p.wave;
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(p.filterFreq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.36);

    // Bass pulse on beats 0 and 4
    if (this.step % 4 === 0) {
      const bass = ctx.createOscillator();
      const bGain = ctx.createGain();
      bass.type = p.bassWave;
      const transpose = this.step % 8 === 0 ? 1 : 0.75;
      bass.frequency.setValueAtTime(p.bassFreq * transpose, now);

      bGain.gain.setValueAtTime(0.001, now);
      bGain.gain.linearRampToValueAtTime(0.32, now + 0.04);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);

      bass.connect(bGain);
      bGain.connect(this.master);
      bass.start(now);
      bass.stop(now + 0.8);
    }

    this.step += 1;
  }

  start(themeId = 'serika_dark') {
    this.themeId = themeId;
    if (this.playing) return;
    this.ensureCtx();
    this.playing = true;
    const intervalMs = Math.round((60 / getProfileForTheme(themeId).bpm / 2) * 1000);
    this.playStep();
    this.timer = setInterval(() => this.playStep(), intervalMs);
  }

  setTheme(themeId) {
    this.themeId = themeId;
    if (this.playing) {
      this.stop();
      this.start(themeId);
    }
  }

  stop() {
    this.playing = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  toggle(themeId) {
    if (this.playing) {
      this.stop();
      return false;
    }
    this.start(themeId);
    return true;
  }
}

export const retroSynth = new RetroSynthEngine();
