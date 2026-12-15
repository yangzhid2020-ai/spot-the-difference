// Synthesized sound effects with WebAudio — no audio files. A soft paper
// shuffle for menus, a bright ding on a find (rising with the combo), a low
// buzz on a miss, a stamp thump and an arpeggio when a case closes.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, gain = 0.08, delay = 0, lowpass = 1200) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  click() { noise(0.05, 0.05, 0, 2400); tone(620, 0.06, 'triangle', 0.06); },
  paper() { noise(0.22, 0.07, 0, 900); },
  find(combo = 0) {
    const base = 880 * Math.pow(2, Math.min(combo, 8) / 12);
    tone(base, 0.28, 'sine', 0.18);
    tone(base * 1.5, 0.34, 'sine', 0.12, null, 0.05);
    noise(0.06, 0.04, 0, 4000);
  },
  miss() { tone(160, 0.22, 'sawtooth', 0.07, 110); },
  hint() { tone(523, 0.16, 'triangle', 0.12); tone(784, 0.22, 'triangle', 0.12, null, 0.12); },
  stamp() { noise(0.12, 0.22, 0, 500); tone(90, 0.18, 'sine', 0.22, 55); },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, 'triangle', 0.14, null, i * 0.11));
    sfx.stamp();
  },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.34, 'triangle', 0.12, null, i * 0.16)); },
  tick() { tone(1150, 0.05, 'square', 0.035); },
};
