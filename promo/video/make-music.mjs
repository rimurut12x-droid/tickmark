// Original upbeat music bed, synthesized from scratch (no samples, no third-party audio).
// 112 bpm, Am - F - C - G, plucked arpeggio, soft kick/hat, warm pad. Usage: node make-music.mjs <seconds>
import { writeFileSync } from 'node:fs';

const SR = 44100, BPM = 112, BEAT = 60 / BPM, LEN = Number(process.argv[2] || 180);
const N = Math.floor(SR * LEN);
const L = new Float32Array(N), R = new Float32Array(N);
const midi = (m) => 440 * 2 ** ((m - 69) / 12);
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function add(t0, dur, fn, pan = 0) {
  const s0 = Math.floor(t0 * SR), s1 = Math.min(N, Math.floor((t0 + dur) * SR));
  for (let i = s0; i < s1; i++) {
    const v = fn((i - s0) / SR);
    L[i] += v * (1 - pan);
    R[i] += v * (1 + pan);
  }
}
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));
const chords = [[45, [57, 60, 64]], [41, [57, 60, 65]], [48, [55, 60, 64]], [43, [55, 59, 62]]];
const arp = [0, 1, 2, 1, 2, 0, 1, 2];
const bars = Math.ceil(LEN / (BEAT * 4));

for (let b = 0; b < bars; b++) {
  const [root, triad] = chords[b % 4];
  const t = b * BEAT * 4;
  const intro = b < 2;
  const outro = t > LEN - BEAT * 8;
  // pad
  for (const n of triad) {
    add(t, BEAT * 4.2, (x) => 0.028 * Math.min(1, x / 0.6) * Math.exp(-x / 5) *
      (Math.sin(2 * Math.PI * midi(n) * x) + 0.4 * Math.sin(2 * Math.PI * midi(n) * 1.003 * x)), (n % 3) * 0.25 - 0.25);
  }
  for (let e = 0; e < 8; e++) {
    const te = t + (e * BEAT) / 2;
    // plucked arpeggio, an octave up
    const n = triad[arp[e]] + 12;
    add(te, BEAT, (x) => 0.05 * env(x, 0.003, 0.16) *
      (Math.sin(2 * Math.PI * midi(n) * x) + 0.25 * Math.sin(6 * Math.PI * midi(n) * x)), e % 2 ? 0.3 : -0.3);
    if (intro) continue;
    // bass on eighths
    add(te, BEAT / 2, (x) => 0.08 * env(x, 0.004, 0.2) * Math.tanh(2 * Math.sin(2 * Math.PI * midi(root - 12 + (e === 7 ? 7 : 0)) * x)));
    // hats
    add(te + BEAT / 4, 0.05, (x) => 0.018 * env(x, 0.001, 0.015) * (rnd() * 2 - 1), 0.35);
    // kick on beats, clap on 2 and 4
    if (e % 2 === 0 && !outro) {
      add(te, 0.25, (x) => 0.22 * env(x, 0.002, 0.09) * Math.sin(2 * Math.PI * (48 + 90 * Math.exp(-x * 30)) * x));
    }
    if ((e === 2 || e === 6) && !outro) {
      add(te, 0.15, (x) => 0.045 * env(x, 0.002, 0.05) * (rnd() * 2 - 1));
    }
  }
}

// fade in/out + normalize to -3 dBFS
let peak = 0;
for (let i = 0; i < N; i++) {
  const g = Math.min(1, i / (SR * 1.5), (N - i) / (SR * 3));
  L[i] *= g; R[i] *= g;
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const norm = 0.7 / peak;
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * norm)) * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * norm)) * 32767), 46 + i * 4);
}
writeFileSync('public/music.wav', buf);
console.log(`music.wav ${LEN}s`);
