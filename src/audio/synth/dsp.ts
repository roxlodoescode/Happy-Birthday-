/**
 * Tiny offline synthesiser. Everything is rendered into Float32 buffers
 * (inside a Web Worker), so there are no audio files to download.
 */
export const SR = 32000;
const TAU = Math.PI * 2;
const SIZE = 4096;
const MASK = SIZE - 1;

function table(harmonics: number[]) {
  const t = new Float32Array(SIZE);
  let peak = 0;
  for (let i = 0; i < SIZE; i++) {
    let v = 0;
    for (let h = 0; h < harmonics.length; h++) v += harmonics[h] * Math.sin((TAU * (h + 1) * i) / SIZE);
    t[i] = v;
    peak = Math.max(peak, Math.abs(v));
  }
  for (let i = 0; i < SIZE; i++) t[i] /= peak || 1;
  return t;
}

const SINE = table([1]);
const SOFT_SAW = table([1, 0.5, 0.3, 0.18, 0.1, 0.06]);
const BRIGHT_SAW = table(Array.from({ length: 14 }, (_, i) => 1 / (i + 1)));
const SOFT_SQUARE = table([1, 0, 0.33, 0, 0.2, 0, 0.12, 0, 0.08]);
const BASS = table([1, 0.4, 0.14, 0.05]);

let seed = 7;
export function noise() {
  seed = (seed * 16807) % 2147483647;
  return seed / 1073741823.5 - 1;
}

export class Mix {
  readonly length: number;
  readonly L: Float32Array;
  readonly R: Float32Array;
  readonly S: Float32Array;
  constructor(seconds: number) {
    this.length = Math.ceil(seconds * SR);
    this.L = new Float32Array(this.length);
    this.R = new Float32Array(this.length);
    this.S = new Float32Array(this.length);
  }
}

export interface Note {
  t: number;
  dur: number;
  f: number;
  gain: number;
  pan?: number;
  rev?: number;
}

function write(mix: Mix, n: Note, seconds: number, sample: (i: number, t: number) => number) {
  const start = Math.max(0, Math.floor(n.t * SR));
  const end = Math.min(mix.length, start + Math.floor(seconds * SR));
  const a = (((n.pan ?? 0) + 1) * Math.PI) / 4;
  const gl = Math.cos(a) * n.gain;
  const gr = Math.sin(a) * n.gain;
  const gs = (n.rev ?? 0.2) * n.gain;
  const fadeFrom = end - 200;
  for (let s = start, i = 0; s < end; s++, i++) {
    let v = sample(i, i / SR);
    if (s > fadeFrom) v *= (end - s) / 200;
    mix.L[s] += v * gl;
    mix.R[s] += v * gr;
    mix.S[s] += v * gs;
  }
}

export function biquad(type: "lp" | "hp" | "bp", freq: number, q = 0.707) {
  const w = (TAU * Math.min(freq, SR * 0.45)) / SR;
  const cos = Math.cos(w);
  const alpha = Math.sin(w) / (2 * q);
  let b0: number, b1: number, b2: number;
  if (type === "lp") [b0, b1, b2] = [(1 - cos) / 2, 1 - cos, (1 - cos) / 2];
  else if (type === "hp") [b0, b1, b2] = [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2];
  else [b0, b1, b2] = [alpha, 0, -alpha];
  const a0 = 1 + alpha;
  const a1 = (-2 * cos) / a0;
  const a2 = (1 - alpha) / a0;
  b0 /= a0;
  b1 /= a0;
  b2 /= a0;
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  return (x: number) => {
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
}

/** Additive struck-bar instrument (celesta / glockenspiel / marimba / music box) */
function struck(partials: [number, number, number][], length: number) {
  return (mix: Mix, n: Note) => {
    const ps = partials
      .filter(([ratio]) => n.f * ratio < SR * 0.45)
      .map(([ratio, amp, decay]) => ({
        inc: (n.f * ratio * SIZE) / SR,
        ph: 0,
        env: amp,
        k: Math.exp(-decay / SR),
      }));
    write(mix, n, length, (_, t) => {
      let v = 0;
      for (const p of ps) {
        v += SINE[p.ph & MASK] * p.env;
        p.env *= p.k;
        p.ph += p.inc;
      }
      return t < 0.003 ? v * (t / 0.003) : v;
    });
  };
}

export const celesta = struck(
  [
    [1, 1, 2.6],
    [2, 0.18, 4],
    [3, 0.14, 6],
    [6.02, 0.05, 12],
  ],
  1.8,
);
export const glock = struck(
  [
    [1, 1, 2.4],
    [2.756, 0.3, 7],
    [5.404, 0.12, 14],
  ],
  1.6,
);
export const marimba = struck(
  [
    [1, 1, 6],
    [3.93, 0.28, 22],
    [9.6, 0.06, 45],
  ],
  0.9,
);
export const musicbox = struck(
  [
    [1, 1, 3.2],
    [3.01, 0.16, 7],
    [5.02, 0.06, 12],
  ],
  1.4,
);
export const vibes = struck(
  [
    [1, 1, 1.6],
    [4, 0.22, 5],
    [10, 0.04, 16],
  ],
  2.2,
);

export function piano(mix: Mix, n: Note) {
  const tau = Math.min(3.2, Math.max(0.6, 2.4 - Math.log2(n.f / 220) * 0.55));
  const amps = [1, 0.46, 0.24, 0.13, 0.08, 0.045];
  const ps = amps
    .map((amp, h) => {
      const f = n.f * (h + 1) * Math.sqrt(1 + 0.00045 * (h + 1) * (h + 1));
      return {
        f,
        a: (f * 0.99965 * SIZE) / SR,
        b: (f * 1.00035 * SIZE) / SR,
        pa: 0,
        pb: h * 311,
        env: amp,
        k: Math.exp(-(1 + h * 0.65) / (tau * SR)),
      };
    })
    .filter((p) => p.f < SR * 0.45);
  const len = Math.min(n.dur + 0.6, tau * 3);
  write(mix, n, len, (_, t) => {
    let v = 0;
    for (const p of ps) {
      v += (SINE[p.pa & MASK] + SINE[p.pb & MASK]) * p.env;
      p.env *= p.k;
      p.pa += p.a;
      p.pb += p.b;
    }
    if (t < 0.005) v *= t / 0.005;
    if (t > n.dur) v *= Math.exp(-(t - n.dur) * 8);
    return v * 0.5;
  });
}

export function epiano(mix: Mix, n: Note) {
  const inc = n.f / SR;
  let pc = 0;
  let index = 1.3;
  let env = 1;
  const ik = Math.exp(-3.5 / SR);
  const ek = Math.exp(-1.5 / SR);
  write(mix, n, n.dur + 0.35, (_, t) => {
    const mod = SINE[(pc * SIZE) & MASK] * (index + 0.12);
    const v = SINE[((pc + mod / TAU) * SIZE) & MASK] * env;
    pc += inc;
    index *= ik;
    env *= ek;
    let a = t < 0.006 ? t / 0.006 : 1;
    if (t > n.dur) a *= Math.max(0, 1 - (t - n.dur) / 0.35);
    return v * a;
  });
}

function ensemble(tbl: Float32Array, attack: number, release: number, vibDepth: number) {
  return (mix: Mix, n: Note) => {
    const incs = [0.9952, 1, 1.0049].map((d) => (n.f * d * SIZE) / SR);
    const phs = [0, 1371, 2749];
    write(mix, n, n.dur + release, (i, t) => {
      const vib = 1 + vibDepth * SINE[(t * 5.3 * SIZE) & MASK];
      let v = 0;
      for (let k = 0; k < 3; k++) {
        v += tbl[phs[k] & MASK];
        phs[k] += incs[k] * vib;
      }
      let e = i < attack * SR ? t / attack : 1;
      if (t > n.dur) e *= Math.max(0, 1 - (t - n.dur) / release);
      return (v / 3) * e;
    });
  };
}

export const pad = ensemble(SOFT_SAW, 0.45, 0.9, 0.0015);
export const strings = ensemble(BRIGHT_SAW, 0.14, 0.4, 0.004);

export function brass(mix: Mix, n: Note) {
  const a = (n.f * 0.997 * SIZE) / SR;
  const b = (n.f * 1.003 * SIZE) / SR;
  let pa = 0,
    pb = 900,
    l1 = 0,
    l2 = 0,
    k = 0.2;
  write(mix, n, n.dur + 0.16, (i, t) => {
    if (i % 32 === 0) {
      const cut = 600 + 3000 * Math.min(1, t / 0.08) * (0.65 + 0.35 * Math.exp(-t * 3));
      k = 1 - Math.exp((-TAU * cut) / SR);
    }
    const saw = (BRIGHT_SAW[pa & MASK] + BRIGHT_SAW[pb & MASK]) * 0.5;
    pa += a;
    pb += b;
    l1 += k * (saw - l1);
    l2 += k * (l1 - l2);
    let e = t < 0.045 ? t / 0.045 : 1;
    if (t > n.dur) e *= Math.max(0, 1 - (t - n.dur) / 0.16);
    return l2 * e * 1.5;
  });
}

export function synth(mix: Mix, n: Note) {
  const a = (n.f * SIZE) / SR;
  const b = (n.f * 1.006 * SIZE) / SR;
  let pa = 0,
    pb = 0,
    l = 0,
    k = 0.5,
    env = 1;
  const ek = Math.exp(-5 / SR);
  write(mix, n, n.dur + 0.12, (i, t) => {
    if (i % 32 === 0) k = 1 - Math.exp((-TAU * (900 + 5200 * Math.exp(-t * 9))) / SR);
    const s = SOFT_SQUARE[pa & MASK] * 0.6 + BRIGHT_SAW[pb & MASK] * 0.4;
    pa += a;
    pb += b;
    l += k * (s - l);
    env *= ek;
    let e = t < 0.004 ? t / 0.004 : 1;
    if (t > n.dur) e *= Math.max(0, 1 - (t - n.dur) / 0.12);
    return l * (0.45 + 0.55 * env) * e;
  });
}

export function bass(mix: Mix, n: Note) {
  const inc = (n.f * SIZE) / SR;
  let ph = 0;
  write(mix, n, n.dur + 0.08, (_, t) => {
    const v = BASS[ph & MASK];
    ph += inc;
    let e = t < 0.008 ? t / 0.008 : 0.65 + 0.35 * Math.exp(-(t - 0.008) * 7);
    if (t > n.dur) e *= Math.max(0, 1 - (t - n.dur) / 0.08);
    return Math.tanh(v * 1.4) * e;
  });
}

/** Karplus–Strong plucked harp */
export function harp(mix: Mix, n: Note) {
  const period = Math.max(2, Math.round(SR / n.f));
  const buf = new Float32Array(period);
  let prev = 0;
  for (let i = 0; i < period; i++) {
    prev = prev * 0.45 + noise() * 0.55;
    buf[i] = prev;
  }
  let idx = 0;
  write(mix, n, 1.8, () => {
    const v = buf[idx];
    const next = idx + 1 === period ? 0 : idx + 1;
    buf[idx] = (v + buf[next]) * 0.4975;
    idx = next;
    return v;
  });
}

// ─── Percussion ────────────────────────────────────────────────────────────

export function kick(mix: Mix, t0: number, gain: number) {
  let ph = 0;
  write(mix, { t: t0, dur: 0, f: 0, gain, rev: 0.04 }, 0.4, (_, t) => {
    ph += (45 + 120 * Math.exp(-t * 28)) / SR;
    return SINE[(ph * SIZE) & MASK] * Math.exp(-t * 9) + (t < 0.004 ? noise() * 0.3 : 0);
  });
}

export function snare(mix: Mix, t0: number, gain: number) {
  const bp = biquad("bp", 2100, 0.7);
  write(mix, { t: t0, dur: 0, f: 0, gain, rev: 0.25 }, 0.25, (_, t) => {
    return bp(noise()) * Math.exp(-t * 22) * 1.8 + Math.sin(TAU * 188 * t) * Math.exp(-t * 30) * 0.45;
  });
}

export function clap(mix: Mix, t0: number, gain: number, pan = 0) {
  const bp = biquad("bp", 1350, 1.1);
  write(mix, { t: t0, dur: 0, f: 0, gain, rev: 0.3, pan }, 0.3, (_, t) => {
    const env = t < 0.033 ? Math.exp(-(t % 0.011) * 260) : Math.exp(-(t - 0.033) * 24);
    return bp(noise()) * env * 2.4;
  });
}

export function hat(mix: Mix, t0: number, gain: number, open = false, pan = 0.25) {
  const hp = biquad("hp", 7400, 0.8);
  const decay = open ? 13 : 70;
  write(mix, { t: t0, dur: 0, f: 0, gain, rev: 0.08, pan }, open ? 0.3 : 0.07, (_, t) => hp(noise()) * Math.exp(-t * decay));
}

export function shaker(mix: Mix, t0: number, gain: number, pan = -0.3) {
  const hp = biquad("hp", 5200, 0.9);
  write(mix, { t: t0, dur: 0, f: 0, gain, rev: 0.1, pan }, 0.12, (_, t) => {
    const env = t < 0.018 ? t / 0.018 : Math.exp(-(t - 0.018) * 42);
    return hp(noise()) * env;
  });
}

export function brush(mix: Mix, t0: number, gain: number) {
  const bp = biquad("bp", 2800, 0.5);
  write(mix, { t: t0, dur: 0, f: 0, gain, rev: 0.25 }, 0.28, (_, t) => {
    const env = t < 0.04 ? t / 0.04 : Math.exp(-(t - 0.04) * 16);
    return bp(noise()) * env;
  });
}

export function sleigh(mix: Mix, t0: number, gain: number, pan = 0.2) {
  const hp = biquad("hp", 6000, 0.8);
  const freqs = [2489, 3136, 3951, 4978].map((f) => f * (1 + noise() * 0.02));
  write(mix, { t: t0, dur: 0, f: 0, gain, rev: 0.3, pan }, 0.22, (_, t) => {
    let env = Math.exp(-t * 26);
    if (t > 0.018) env += Math.exp(-(t - 0.018) * 30) * 0.7;
    if (t > 0.043) env += Math.exp(-(t - 0.043) * 30) * 0.5;
    let v = 0;
    for (let k = 0; k < freqs.length; k++) v += Math.sin(TAU * freqs[k] * t + k);
    return (v * 0.13 + hp(noise()) * 0.45) * env;
  });
}

export function timpani(mix: Mix, t0: number, f: number, gain: number) {
  let p1 = 0,
    p2 = 0;
  const lp = biquad("lp", 420, 0.7);
  write(mix, { t: t0, dur: 0, f, gain, rev: 0.4 }, 1.4, (_, t) => {
    const fr = f * (1 + 0.14 * Math.exp(-t * 18));
    p1 += fr / SR;
    p2 += (fr * 1.5) / SR;
    const tone = SINE[(p1 * SIZE) & MASK] + SINE[(p2 * SIZE) & MASK] * 0.35;
    return tone * Math.exp(-t * 3.2) + lp(noise()) * Math.exp(-t * 28) * 1.2;
  });
}

export function cymbal(mix: Mix, t0: number, gain: number) {
  const hp = biquad("hp", 4800, 0.6);
  write(mix, { t: t0, dur: 0, f: 0, gain, rev: 0.45, pan: -0.15 }, 2.4, (_, t) => {
    const metal = Math.sin(TAU * 3417 * t) * Math.sin(TAU * 5273 * t) * 0.35;
    const env = t < 0.012 ? t / 0.012 : Math.exp(-(t - 0.012) * 2);
    return (hp(noise()) * 0.8 + metal) * env;
  });
}

// ─── Master ────────────────────────────────────────────────────────────────

/** Freeverb-style stereo reverb fed by the send buffer */
export function reverb(mix: Mix, wet = 1, room = 0.83, damp = 0.3) {
  const scale = SR / 44100;
  const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
  const allpasses = [556, 441, 341, 225];
  [mix.L, mix.R].forEach((out, ch) => {
    const offset = ch * 23;
    const acc = new Float32Array(mix.length);
    for (const c of combs) {
      const size = Math.round((c + offset) * scale);
      const buf = new Float32Array(size);
      let idx = 0;
      let store = 0;
      for (let i = 0; i < mix.length; i++) {
        const y = buf[idx];
        store = y * (1 - damp) + store * damp;
        buf[idx] = mix.S[i] * 0.03 + store * room;
        if (++idx === size) idx = 0;
        acc[i] += y;
      }
    }
    for (const a of allpasses) {
      const size = Math.round((a + offset) * scale);
      const buf = new Float32Array(size);
      let idx = 0;
      for (let i = 0; i < mix.length; i++) {
        const delayed = buf[idx];
        const input = acc[i];
        buf[idx] = input + delayed * 0.5;
        acc[i] = delayed - input;
        if (++idx === size) idx = 0;
      }
    }
    for (let i = 0; i < mix.length; i++) out[i] += acc[i] * wet;
  });
}

export interface Rendered {
  left: Float32Array;
  right: Float32Array;
  sampleRate: number;
}

/** Fold the reverb tail back onto the start so the loop is seamless, then level it. */
export function finishLoop(mix: Mix, loopSeconds: number, targetRms = 0.13): Rendered {
  const loop = Math.min(mix.length, Math.round(loopSeconds * SR));
  for (let i = loop; i < mix.length; i++) {
    mix.L[(i - loop) % loop] += mix.L[i];
    mix.R[(i - loop) % loop] += mix.R[i];
  }
  const left = mix.L.slice(0, loop);
  const right = mix.R.slice(0, loop);
  let sum = 0;
  for (let i = 0; i < loop; i++) sum += left[i] * left[i] + right[i] * right[i];
  const g = targetRms / (Math.sqrt(sum / (2 * loop)) || 1);
  for (let i = 0; i < loop; i++) {
    left[i] = Math.tanh(left[i] * g);
    right[i] = Math.tanh(right[i] * g);
  }
  return { left, right, sampleRate: SR };
}

/** One-shot sound effect: peak-normalise and fade the tail */
export function finishShot(mix: Mix, peak = 0.85): Rendered {
  let max = 0;
  for (let i = 0; i < mix.length; i++) max = Math.max(max, Math.abs(mix.L[i]), Math.abs(mix.R[i]));
  const g = peak / (max || 1);
  const fade = Math.min(mix.length, SR * 0.08);
  for (let i = 0; i < mix.length; i++) {
    const f = i > mix.length - fade ? (mix.length - i) / fade : 1;
    mix.L[i] *= g * f;
    mix.R[i] *= g * f;
  }
  return { left: mix.L, right: mix.R, sampleRate: SR };
}
