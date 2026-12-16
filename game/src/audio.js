// Procedural WebAudio sound effects — no audio assets. The context is
// created lazily on the first user gesture, as browsers require.
let ctx = null;
let muted = false;

export function setMuted(v) { muted = v; }
export const isMuted = () => muted;

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, t0, dur, type = 'sine', gain = 0.16, slideTo = null) {
  const a = ac(); if (!a || muted) return;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, a.currentTime + t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime + t0 + dur);
  g.gain.setValueAtTime(0, a.currentTime + t0);
  g.gain.linearRampToValueAtTime(gain, a.currentTime + t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t0 + dur);
  osc.connect(g).connect(a.destination);
  osc.start(a.currentTime + t0);
  osc.stop(a.currentTime + t0 + dur + 0.05);
}

export const sfx = {
  click() { tone(660, 0, 0.08, 'triangle', 0.1); },
  found(streak = 1) {
    const base = 523 * Math.pow(2, Math.min(streak - 1, 7) / 12);
    tone(base, 0, 0.16, 'triangle', 0.18);
    tone(base * 1.5, 0.07, 0.22, 'triangle', 0.18);
    tone(base * 2, 0.14, 0.3, 'sine', 0.12);
  },
  wrong() { tone(180, 0, 0.22, 'sawtooth', 0.08, 120); },
  hint() { tone(880, 0, 0.14, 'sine', 0.12); tone(1174, 0.1, 0.2, 'sine', 0.12); },
  win() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.32, 'triangle', 0.16)); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.3, 'triangle', 0.14)); },
  accuse(correct) {
    if (correct) [659, 880, 1174, 1568].forEach((f, i) => tone(f, i * 0.09, 0.3, 'triangle', 0.17));
    else { tone(233, 0, 0.3, 'sawtooth', 0.09, 155); tone(155, 0.18, 0.4, 'sawtooth', 0.09, 110); }
  },
  tick() { tone(1046, 0, 0.05, 'square', 0.04); },
};
