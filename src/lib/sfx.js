let audioCtx = null;

function getCtx() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playBeep(freq = 520, duration = 0.045, type = 'square', volume = 0.03) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // ignore audio restrictions
  }
}

export function playSwitch() {
  playBeep(660, 0.035, 'triangle', 0.035);
}

export function playWarp() {
  playBeep(320, 0.05, 'sawtooth', 0.025);
  setTimeout(() => playBeep(520, 0.05, 'triangle', 0.025), 55);
  setTimeout(() => playBeep(780, 0.08, 'sine', 0.025), 110);
}
