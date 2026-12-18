// Synthesized table sounds. No audio files: short WebAudio tones for a
// card snap, a hit, a guard, a mend and the win flourish.

let context = null;
let muted = false;

function ensureContext() {
  if (!context) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return null;
    context = new Factory();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(freq, start, length, type, gainPeak) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const at = ctx.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(gainPeak, at + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length + 0.05);
}

export function playSound(name) {
  if (muted) return;
  if (name === 'snap') { tone(720, 0, 0.09, 'triangle', 0.16); tone(1180, 0.03, 0.08, 'sine', 0.1); }
  if (name === 'deal') tone(440, 0, 0.07, 'triangle', 0.08);
  if (name === 'hit') { tone(150, 0, 0.22, 'sawtooth', 0.18); tone(90, 0.02, 0.26, 'square', 0.1); }
  if (name === 'guard') tone(320, 0, 0.18, 'sine', 0.16);
  if (name === 'mend') { tone(523, 0, 0.16, 'sine', 0.12); tone(784, 0.1, 0.2, 'sine', 0.12); }
  if (name === 'counter') { tone(880, 0, 0.12, 'triangle', 0.16); tone(1318, 0.08, 0.18, 'triangle', 0.16); }
  if (name === 'win') [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.13, 0.34, 'triangle', 0.16));
  if (name === 'loss') [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.17, 0.36, 'sine', 0.14));
  if (name === 'denied') tone(180, 0, 0.14, 'square', 0.08);
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
