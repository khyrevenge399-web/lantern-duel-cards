// Synthesised WebAudio: card flips, plucked notes, clash thuds and a slow
// lantern-festival music loop. No audio files, nothing fetched.

let ctx = null;
let muted = false;
let musicTimer = null;
let step = 0;

const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
const MELODY = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 7, 5, 4, 2, -1];

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, { type = 'sine', dur = 0.35, gain = 0.12, delay = 0, slide = 0 } = {}) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noise({ dur = 0.18, gain = 0.08, delay = 0, freq = 1800 } = {}) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  unlock() { ensure(); },
  get muted() { return muted; },
  toggleMute() {
    muted = !muted;
    if (muted) this.stopMusic();
    return muted;
  },
  select() { tone(660, { type: 'triangle', dur: 0.12, gain: 0.05 }); },
  flip() { noise({ dur: 0.16, gain: 0.1, freq: 2400 }); tone(520, { type: 'triangle', dur: 0.14, gain: 0.04, delay: 0.03 }); },
  clash(win) {
    noise({ dur: 0.28, gain: 0.16, freq: 500 });
    tone(win ? 392 : 196, { type: 'triangle', dur: 0.4, gain: 0.14, slide: win ? 196 : -60 });
    if (win) [523.25, 659.25, 783.99].forEach((f, i) => tone(f, { dur: 0.4, gain: 0.08, delay: 0.08 + i * 0.07 }));
  },
  hurt() { tone(140, { type: 'sawtooth', dur: 0.3, gain: 0.07, slide: -50 }); },
  heal() { [440, 554.37, 659.25].forEach((f, i) => tone(f, { dur: 0.35, gain: 0.06, delay: i * 0.06 })); },
  shield() { tone(880, { type: 'triangle', dur: 0.3, gain: 0.06 }); tone(1174.66, { dur: 0.3, gain: 0.04, delay: 0.05 }); },
  peek() { tone(1046.5, { dur: 0.25, gain: 0.05 }); tone(1567.98, { dur: 0.3, gain: 0.04, delay: 0.07 }); },
  win() { [261.63, 329.63, 392, 523.25, 659.25, 783.99].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.7, gain: 0.1, delay: i * 0.11 })); },
  lose() { [392, 329.63, 261.63, 196].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.7, gain: 0.09, delay: i * 0.16 })); },
  startMusic() {
    if (muted || musicTimer || !ensure()) return;
    musicTimer = setInterval(() => {
      if (muted) return;
      const note = MELODY[step % MELODY.length];
      if (note >= 0) tone(SCALE[note], { type: 'triangle', dur: 1.1, gain: 0.028 });
      if (step % 4 === 0) tone(130.81, { dur: 1.6, gain: 0.035 });
      step++;
    }, 620);
  },
  stopMusic() {
    if (musicTimer) clearInterval(musicTimer);
    musicTimer = null;
  },
};
