// Tiny WebAudio synth: no assets, just oscillators shaped into court sounds
// — a pluck for cards, a soft pop for planted spores, a chime cascade for a
// bloom chain. Created lazily on first user gesture; mutable from the HUD.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, dur = 0.12, type = 'sine', gain = 0.06, when = 0, slideTo = null) {
  if (muted) return;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch { /* audio is decoration; never break the game for it */ }
}

export const sfx = {
  card() { tone(520, 0.09, 'triangle', 0.05, 0, 760); },
  plant() { tone(300, 0.1, 'sine', 0.07, 0, 180); tone(900, 0.06, 'sine', 0.03, 0.03); },
  hit() { tone(160, 0.12, 'square', 0.045, 0, 70); },
  block() { tone(240, 0.1, 'triangle', 0.06); tone(360, 0.1, 'triangle', 0.04, 0.04); },
  bloom(step = 0) { tone(660 + step * 110, 0.16, 'sine', 0.07); tone(990 + step * 110, 0.2, 'sine', 0.045, 0.05); },
  detonate() { tone(120, 0.35, 'sawtooth', 0.07, 0, 40); tone(880, 0.25, 'sine', 0.05, 0.02, 1320); },
  hurt() { tone(220, 0.16, 'sawtooth', 0.05, 0, 110); },
  reward() { [523, 659, 784].forEach((f, i) => tone(f, 0.18, 'triangle', 0.06, i * 0.09)); },
  mutate() { [392, 587, 880, 1174].forEach((f, i) => tone(f, 0.22, 'sine', 0.06, i * 0.08)); },
  victory() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.3, 'triangle', 0.07, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, 'sine', 0.07, i * 0.16)); },
};
