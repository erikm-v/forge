// Synthesizes the app's sound effects into assets/sfx/*.wav (16-bit mono PCM).
// Run: node scripts/gen-sfx.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 22050;
const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'sfx');
mkdirSync(OUT_DIR, { recursive: true });

let seed = 1337;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const noise = () => rnd() * 2 - 1;

function buf(sec) {
  return new Float32Array(Math.ceil(sec * SR));
}

/** Additive tone with exponential decay. */
function tone(out, start, dur, freq, { vol = 0.5, type = 'sine', attack = 0.005, decay = 6, slide = 0 } = {}) {
  const s0 = Math.floor(start * SR);
  const n = Math.floor(dur * SR);
  let ph = 0;
  for (let i = 0; i < n && s0 + i < out.length; i++) {
    const t = i / SR;
    const f = freq * Math.pow(2, (slide * t) / dur);
    ph += (2 * Math.PI * f) / SR;
    let v;
    if (type === 'sine') v = Math.sin(ph);
    else if (type === 'square') v = Math.sign(Math.sin(ph)) * 0.6;
    else if (type === 'saw') v = ((ph / Math.PI) % 2) - 1;
    else if (type === 'tri') v = (2 / Math.PI) * Math.asin(Math.sin(ph));
    else v = Math.sin(ph) + 0.3 * Math.sin(ph * 2) + 0.15 * Math.sin(ph * 3);
    const env = Math.min(1, t / attack) * Math.exp(-decay * t);
    out[s0 + i] += v * env * vol;
  }
}

/** Filtered noise burst (one-pole low/high pass). */
function burst(out, start, dur, { vol = 0.5, lp = 0.3, hp = 0, decay = 10, attack = 0.002 } = {}) {
  const s0 = Math.floor(start * SR);
  const n = Math.floor(dur * SR);
  let l = 0;
  let h = 0;
  let prev = 0;
  for (let i = 0; i < n && s0 + i < out.length; i++) {
    const t = i / SR;
    const x = noise();
    l += lp * (x - l);
    let y = l;
    if (hp > 0) {
      h = hp * (h + y - prev);
      prev = y;
      y = h;
    }
    const env = Math.min(1, t / attack) * Math.exp(-decay * t);
    out[s0 + i] += y * env * vol;
  }
}

function write(name, data, { normalize = 0.85, fade = true } = {}) {
  let peak = 0;
  for (const v of data) peak = Math.max(peak, Math.abs(v));
  const g = peak > 0 ? normalize / peak : 1;
  const n = data.length;
  const pcm = Buffer.alloc(44 + n * 2);
  pcm.write('RIFF', 0);
  pcm.writeUInt32LE(36 + n * 2, 4);
  pcm.write('WAVE', 8);
  pcm.write('fmt ', 12);
  pcm.writeUInt32LE(16, 16);
  pcm.writeUInt16LE(1, 20);
  pcm.writeUInt16LE(1, 22);
  pcm.writeUInt32LE(SR, 24);
  pcm.writeUInt32LE(SR * 2, 28);
  pcm.writeUInt16LE(2, 32);
  pcm.writeUInt16LE(16, 34);
  pcm.write('data', 36);
  pcm.writeUInt32LE(n * 2, 40);
  const fadeN = fade ? Math.min(200, n) : 0;
  for (let i = 0; i < n; i++) {
    let v = data[i] * g;
    if (i > n - fadeN) v *= (n - i) / fadeN;
    pcm.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(v * 32767))), 44 + i * 2);
  }
  writeFileSync(join(OUT_DIR, `${name}.wav`), pcm);
  console.log('wrote', name, (n / SR).toFixed(2) + 's');
}

/** Seamless loop: crossfade tail into head. */
function makeLoop(data, xf = 0.08) {
  const k = Math.floor(xf * SR);
  const n = data.length - k;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = data[i];
  for (let i = 0; i < k; i++) {
    const a = i / k;
    out[i] = data[i] * a + data[n + i] * (1 - a);
  }
  return out;
}

// ---------- UI ----------
{
  const b = buf(0.5);
  tone(b, 0, 0.18, 784, { vol: 0.5, type: 'bell', decay: 14 });
  tone(b, 0.09, 0.4, 1175, { vol: 0.55, type: 'bell', decay: 8 });
  write('correct', b);
}
{
  const b = buf(0.42);
  tone(b, 0, 0.18, 220, { vol: 0.5, type: 'square', decay: 8 });
  tone(b, 0.15, 0.27, 165, { vol: 0.5, type: 'square', decay: 7, slide: -0.3 });
  write('wrong', b, { normalize: 0.6 });
}
{
  const b = buf(0.06);
  tone(b, 0, 0.06, 1400, { vol: 0.5, decay: 70 });
  burst(b, 0, 0.02, { vol: 0.3, lp: 0.8, decay: 200 });
  write('tap', b, { normalize: 0.45 });
}
{
  const b = buf(0.1);
  tone(b, 0, 0.1, 500, { vol: 0.5, decay: 35, slide: 1 });
  write('pickup', b, { normalize: 0.45 });
}
{
  const b = buf(0.16);
  tone(b, 0, 0.16, 120, { vol: 0.6, decay: 30, slide: -0.5 });
  burst(b, 0, 0.06, { vol: 0.4, lp: 0.15, decay: 60 });
  write('drop', b, { normalize: 0.6 });
}
{
  const b = buf(1.3);
  [523, 659, 784, 1047].forEach((f, i) => tone(b, i * 0.1, 0.9, f, { vol: 0.4, type: 'bell', decay: 4 }));
  tone(b, 0.42, 0.85, 1319, { vol: 0.3, type: 'bell', decay: 3.5 });
  write('win', b);
}
{
  const b = buf(0.9);
  [392, 330, 262].forEach((f, i) => tone(b, i * 0.16, 0.5, f, { vol: 0.45, type: 'tri', decay: 5 }));
  tone(b, 0.48, 0.42, 196, { vol: 0.45, type: 'tri', decay: 4, slide: -0.2 });
  write('fail', b, { normalize: 0.7 });
}
{
  const b = buf(0.35);
  tone(b, 0, 0.35, 880, { vol: 0.4, decay: 10 });
  tone(b, 0, 0.35, 1320, { vol: 0.2, decay: 12 });
  write('step', b, { normalize: 0.55 });
}

// ---------- mechanical ----------
{
  const b = buf(0.07);
  burst(b, 0, 0.05, { vol: 0.7, lp: 0.9, hp: 0.6, decay: 120 });
  tone(b, 0, 0.05, 2400, { vol: 0.3, decay: 100 });
  write('ratchet', b, { normalize: 0.55 });
}
{
  const b = buf(0.12);
  burst(b, 0, 0.1, { vol: 0.8, lp: 0.6, decay: 60 });
  tone(b, 0, 0.1, 650, { vol: 0.4, type: 'square', decay: 50 });
  write('crank', b, { normalize: 0.55 });
}
{
  const b = buf(0.3);
  tone(b, 0, 0.3, 310, { vol: 0.5, type: 'bell', decay: 14 });
  tone(b, 0, 0.3, 470, { vol: 0.35, type: 'bell', decay: 16 });
  burst(b, 0, 0.05, { vol: 0.5, lp: 0.5, decay: 80 });
  write('clunk', b, { normalize: 0.7 });
}
{
  const b = buf(0.4);
  burst(b, 0, 0.12, { vol: 0.8, lp: 0.25, decay: 30 });
  tone(b, 0, 0.35, 70, { vol: 0.7, decay: 12 });
  write('thud', b, { normalize: 0.8 });
}
{
  const b = buf(0.14);
  burst(b, 0, 0.02, { vol: 0.9, lp: 0.95, hp: 0.5, decay: 300 });
  tone(b, 0.005, 0.12, 1800, { vol: 0.4, type: 'bell', decay: 40 });
  write('snap', b, { normalize: 0.65 });
}
{
  const b = buf(0.5);
  for (let i = 0; i < 9; i++) burst(b, i * 0.035 + rnd() * 0.02, 0.05, { vol: 0.9 - i * 0.07, lp: 0.95, hp: 0.4, decay: 90 });
  tone(b, 0, 0.3, 3200, { vol: 0.15, type: 'square', decay: 20 });
  write('spark', b, { normalize: 0.75 });
}
{
  const b = buf(0.35);
  burst(b, 0, 0.35, { vol: 0.8, lp: 0.12, decay: 8, attack: 0.08 });
  write('whoosh', b, { normalize: 0.55 });
}
{
  // rope creak / tighten
  const b = buf(0.35);
  for (let i = 0; i < 14; i++) tone(b, i * 0.022, 0.03, 180 + rnd() * 120, { vol: 0.4, type: 'saw', decay: 80 });
  burst(b, 0, 0.3, { vol: 0.15, lp: 0.2, decay: 8 });
  write('creak', b, { normalize: 0.5 });
}
{
  const b = buf(0.12);
  tone(b, 0, 0.12, 1760, { vol: 0.5, type: 'square', decay: 4 });
  write('beep', b, { normalize: 0.35 });
}

// ---------- loops ----------
{
  // sizzle: crackly high noise
  const b = buf(1.6);
  burst(b, 0, 1.6, { vol: 0.35, lp: 0.9, hp: 0.85, decay: 0, attack: 0.001 });
  for (let i = 0; i < 70; i++) burst(b, rnd() * 1.55, 0.02, { vol: 0.5 + rnd() * 0.5, lp: 0.95, hp: 0.6, decay: 250 });
  write('sizzle', makeLoop(b), { normalize: 0.5, fade: false });
}
{
  // flare: low roar
  const b = buf(1.4);
  burst(b, 0, 1.4, { vol: 0.9, lp: 0.05, decay: 0, attack: 0.001 });
  burst(b, 0, 1.4, { vol: 0.3, lp: 0.3, hp: 0.5, decay: 0, attack: 0.001 });
  write('flare', makeLoop(b), { normalize: 0.6, fade: false });
}
{
  // drill motor
  const b = buf(1.0);
  tone(b, 0, 1.0, 180, { vol: 0.4, type: 'saw', decay: 0, attack: 0.001 });
  tone(b, 0, 1.0, 362, { vol: 0.25, type: 'square', decay: 0, attack: 0.001 });
  burst(b, 0, 1.0, { vol: 0.2, lp: 0.5, decay: 0, attack: 0.001 });
  write('motor', makeLoop(b, 0.05), { normalize: 0.45, fade: false });
}
{
  // starter motor crank (engine turning over)
  const b = buf(1.2);
  for (let i = 0; i < 12; i++) {
    tone(b, i * 0.1, 0.1, 110, { vol: 0.6, type: 'saw', decay: 18 });
    burst(b, i * 0.1, 0.06, { vol: 0.4, lp: 0.3, decay: 40 });
  }
  write('starter', makeLoop(b, 0.05), { normalize: 0.6, fade: false });
}
{
  // engine idle
  const b = buf(1.0);
  for (let i = 0; i < 25; i++) {
    tone(b, i * 0.04, 0.05, 55, { vol: 0.7, type: 'saw', decay: 30 });
    burst(b, i * 0.04, 0.03, { vol: 0.3, lp: 0.15, decay: 60 });
  }
  write('idle', makeLoop(b, 0.04), { normalize: 0.6, fade: false });
}
