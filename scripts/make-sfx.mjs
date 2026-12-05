// Generates the bundled sound effects (assets/sfx/*.wav): small synthesized tones, no third-party audio. The pets'
// sounds are soft and short; each baby pet's laugh is voiced from src/engine/content/laughs.ts.
import { writeFileSync, mkdirSync } from 'node:fs';
import { LAUGHS, laughLength } from '../src/engine/content/laughs.ts';

const RATE = 22050;
const out = new URL('../assets/sfx/', import.meta.url);
mkdirSync(out, { recursive: true });

function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((s, i) => data.writeInt16LE(Math.max(-1, Math.min(1, s)) * 32767 | 0, i * 2));
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(RATE, 24);
  h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

const tri = (p) => 2 * Math.abs(2 * (p - Math.floor(p + 0.5))) - 1;
function tone(buf, start, dur, f0, f1, vol, shape = 'sine') {
  const n = Math.floor(dur * RATE), s0 = Math.floor(start * RATE);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n, f = f0 + (f1 - f0) * t;
    phase += f / RATE;
    const env = Math.min(1, i / (0.01 * RATE)) * Math.pow(1 - t, 1.6);
    const v = shape === 'tri' ? tri(phase) : Math.sin(2 * Math.PI * phase);
    buf[s0 + i] = (buf[s0 + i] ?? 0) + v * env * vol;
  }
}
const make = (len, fn) => { const b = new Array(Math.floor(len * RATE)).fill(0); fn(b); return b; };

// seeded noise, so the files come out the same every run
let seed = 7;
const rand = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed / 0x7fffffff) * 2 - 1; };
/** A puff of soft noise (a crack, a crunch, a breath, a snort), low-passed at `cutoff` Hz. */
function hiss(buf, start, dur, vol, cutoff) {
  const n = Math.floor(dur * RATE), s0 = Math.floor(start * RATE), a = Math.exp((-2 * Math.PI * cutoff) / RATE);
  let y = 0;
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    y = a * y + (1 - a) * rand();
    buf[s0 + i] += y * vol * Math.min(1, i / (0.003 * RATE)) * Math.pow(1 - i / n, 2);
  }
}
/** A small bell: a few partials ringing out over `dur`. */
function bell(buf, start, dur, f, vol) {
  const n = Math.floor(dur * RATE), s0 = Math.floor(start * RATE);
  const parts = [[1, 1, 1], [2.01, 0.28, 1.8], [3.02, 0.1, 2.6]].filter(([k]) => f * k < RATE / 2);
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const t = i / RATE;
    let v = 0;
    for (const [k, a, d] of parts) v += a * Math.sin(2 * Math.PI * f * k * t) * Math.exp((-t * d * 4.5) / dur);
    buf[s0 + i] += v * vol * Math.min(1, i / (0.004 * RATE)) * Math.min(1, (n - i) / (0.02 * RATE));
  }
}
/** A sine that swells in and out while it glides from `f0` to `f1`. */
function glide(buf, start, dur, f0, f1, vol) {
  const n = Math.floor(dur * RATE), s0 = Math.floor(start * RATE);
  let phase = 0;
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    phase += (f0 + (f1 - f0) * (i / n)) / RATE;
    buf[s0 + i] += Math.sin(2 * Math.PI * phase) * Math.sin((Math.PI * i) / n) * vol;
  }
}

// a little voice for the laughs: harmonics of the pitch, loudest where the vowel's formants are
const FORMANTS = {
  a: [[850, 120, 1], [1350, 170, 0.5], [2900, 260, 0.2]],
  e: [[520, 100, 1], [2150, 180, 0.45], [3000, 260, 0.25]],
  i: [[330, 80, 1], [2700, 200, 0.4], [3400, 280, 0.25]],
  o: [[560, 110, 1], [950, 140, 0.55], [2700, 260, 0.12]],
  u: [[380, 90, 1], [870, 140, 0.35], [2600, 260, 0.08]],
};
/** One "ha": a breathy start, then the vowel at a pitch sliding from `f0` to `f1`, fading out. */
function voice(buf, start, dur, f0, f1, vowel, vol) {
  const n = Math.floor(dur * RATE), s0 = Math.floor(start * RATE);
  let phase = 0;
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const t = i / n;
    const f = (f0 + (f1 - f0) * t) * (1 + 0.012 * Math.sin((2 * Math.PI * 7 * i) / RATE));
    phase += f / RATE;
    let v = 0, norm = 0;
    for (let k = 1; k * f < 5500; k++) {
      let a = 0.12 / k;
      for (const [F, bw, w] of FORMANTS[vowel]) a += w * Math.exp(-((k * f - F) ** 2) / (2 * bw * bw));
      v += a * Math.sin(2 * Math.PI * k * phase);
      norm += a;
    }
    buf[s0 + i] += (v / norm) * vol * Math.min(1, i / (0.012 * RATE)) * Math.pow(1 - t, 1.2);
  }
  hiss(buf, start, 0.035, vol * 0.9, 3000);
}
const laugh = (l) => make(laughLength(l), (b) => {
  if (l.yay) { for (const [at, dur, f0, f1] of l.has) yay(b, at, dur, f0, f1, 0.34); } else for (const [at, dur, f0, f1, v] of l.has) voice(b, at, dur, f0, f1, v, 0.34);
  if (l.snort) hiss(b, l.snort, 0.12, 0.6, 700);
  if (l.sparkle) (l.yay ? [0.1, 0.25, 0.4, 0.55, 0.7] : l.has.map(([at]) => at)).forEach((at, i) => bell(b, at + 0.03, 0.3, [2637, 3136, 3520, 2794, 4186][i % 5], l.yay ? 0.035 : 0.03));
});

/** A sung "yaaay!": the vowel glides y (i) → a → ay (e, i) while the pitch rises from `f0` to `f1` and falls back a little. */
function yay(buf, start, dur, f0, f1, vol) {
  const n = Math.floor(dur * RATE), s0 = Math.floor(start * RATE);
  // [time 0-1, formants] stops; the formants in between are mixed
  const path = [[0, FORMANTS.i], [0.12, FORMANTS.a], [0.62, FORMANTS.a], [0.82, FORMANTS.e], [1, FORMANTS.i]];
  const at = (t) => {
    const j = Math.max(0, path.findIndex(([pt], k) => k > 0 && t <= pt) - 1);
    const [t0, A] = path[j], [t1, B] = path[j + 1] ?? path[j];
    const u = t1 > t0 ? (t - t0) / (t1 - t0) : 0;
    return A.map(([F, bw, w], k) => [F + (B[k][0] - F) * u, bw + (B[k][1] - bw) * u, w + (B[k][2] - w) * u]);
  };
  let phase = 0;
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const t = i / n;
    const rise = t < 0.55 ? Math.sin((t / 0.55) * Math.PI / 2) : 1 - 0.25 * ((t - 0.55) / 0.45);
    const f = (f0 + (f1 - f0) * rise) * (1 + 0.02 * Math.sin((2 * Math.PI * 6 * i) / RATE));
    phase += f / RATE;
    const fm = at(t);
    let v = 0, norm = 0;
    for (let k = 1; k * f < 5500; k++) {
      let a = 0.12 / k;
      for (const [F, bw, w] of fm) a += w * Math.exp(-((k * f - F) ** 2) / (2 * bw * bw));
      v += a * Math.sin(2 * Math.PI * k * phase);
      norm += a;
    }
    buf[s0 + i] += (v / norm) * vol * Math.min(1, i / (0.03 * RATE)) * Math.min(1, (1 - t) / 0.25);
  }
}

const sounds = {
  tap: make(0.06, (b) => tone(b, 0, 0.05, 1300, 1100, 0.25)),
  correct: make(0.45, (b) => { tone(b, 0, 0.16, 784, 784, 0.35, 'tri'); tone(b, 0.1, 0.32, 1175, 1175, 0.35, 'tri'); }),
  wrong: make(0.3, (b) => tone(b, 0, 0.28, 260, 190, 0.3)),
  star: make(0.5, (b) => [1568, 1760, 2093, 2349, 2637].forEach((f, i) => tone(b, i * 0.07, 0.18, f, f, 0.18, 'tri'))),
  reveal: make(0.9, (b) => { tone(b, 0, 0.45, 400, 1200, 0.2); [1047, 1319, 1568].forEach((f, i) => tone(b, 0.4 + i * 0.08, 0.4, f, f, 0.25, 'tri')); }),
  win: make(1.1, (b) => [523, 659, 784, 1047].forEach((f, i) => tone(b, i * 0.13, i === 3 ? 0.6 : 0.2, f, f, 0.3, 'tri'))),
  page: make(0.18, (b) => { for (let i = 0; i < b.length; i++) b[i] = rand() * 0.08 * Math.sin(Math.PI * i / b.length); }),
  boing: make(0.4, (b) => { tone(b, 0, 0.38, 180, 520, 0.3); tone(b, 0.02, 0.3, 360, 900, 0.12, 'tri'); }),
  twinkle: make(0.7, (b) => [2093, 2637, 3136, 2637, 3520].forEach((f, i) => tone(b, i * 0.09, 0.25, f, f, 0.12, 'tri'))),
  pop: make(0.12, (b) => tone(b, 0, 0.1, 900, 300, 0.3)),
  // the pets: soft and short
  hatch: make(0.95, (b) => {
    hiss(b, 0, 0.03, 0.3, 4500); hiss(b, 0.07, 0.03, 0.25, 4500);
    tone(b, 0.16, 0.1, 950, 1450, 0.2); tone(b, 0.29, 0.12, 1150, 1700, 0.18);
    [2093, 2637, 3136].forEach((f, i) => bell(b, 0.44 + i * 0.08, 0.45, f, 0.07));
  }),
  // a soft rise that opens into a chord about 1 s in (with the growing flash)
  grow: make(1.8, (b) => {
    glide(b, 0, 0.95, 330, 990, 0.1);
    [784, 988, 1175].forEach((f, i) => bell(b, 0.5 + i * 0.15, 0.5, f, 0.075));
    [1047, 1319, 1568].forEach((f) => bell(b, 1.0, 0.8, f, 0.075));
  }),
  // three small bites, 0.35 s apart like the eating
  munch: make(0.85, (b) => [0, 0.348, 0.696].forEach((t0) => { tone(b, t0, 0.07, 250, 170, 0.22); hiss(b, t0 + 0.01, 0.03, 0.4, 1800); })),
  gift: make(0.6, (b) => { bell(b, 0, 0.4, 1568, 0.14); bell(b, 0.09, 0.45, 2093, 0.14); bell(b, 0.18, 0.35, 3136, 0.045); }),
  grown: make(1.5, (b) => {
    [523, 659, 784].forEach((f, i) => bell(b, i * 0.12, 0.6, f, 0.12));
    bell(b, 0.38, 1.0, 1047, 0.13);
    [523, 659, 784].forEach((f) => tone(b, 0.38, 1.0, f, f, 0.04));
  }),
  egg: make(1.0, (b) => {
    glide(b, 0, 0.2, 600, 900, 0.08);
    bell(b, 0.14, 0.5, 1319, 0.12); bell(b, 0.29, 0.55, 1976, 0.12); bell(b, 0.44, 0.45, 2637, 0.06);
  }),
  // a gold coin (a perfect story game, owner 5 Dec 2026): a bright "ching" with a shimmer
  gold: make(1.1, (b) => {
    bell(b, 0, 0.7, 1976, 0.16); bell(b, 0.08, 0.8, 2637, 0.14);
    [3136, 3520, 4186, 3520, 4186].forEach((f, i) => bell(b, 0.25 + i * 0.07, 0.35, f, 0.04));
  }),
  ...Object.fromEntries(Object.entries(LAUGHS).map(([pet, l]) => ['laugh-' + pet, laugh(l)])),
};
for (const [name, s] of Object.entries(sounds)) writeFileSync(new URL(name + '.wav', out), wav(s));
console.log('sfx written:', Object.keys(sounds).join(', '));
