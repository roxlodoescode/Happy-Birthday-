import {
  Mix,
  SR,
  type Rendered,
  biquad,
  brass,
  celesta,
  clap,
  cymbal,
  finishShot,
  glock,
  musicbox,
  noise,
  reverb,
  sleigh,
} from "./dsp";
import { hz } from "./compositions";

const TAU = Math.PI * 2;

function add(mix: Mix, start: number, seconds: number, fn: (t: number) => number, pan = 0, rev = 0.3) {
  const s0 = Math.floor(start * SR);
  const n = Math.min(mix.length - s0, Math.floor(seconds * SR));
  const a = ((pan + 1) * Math.PI) / 4;
  for (let i = 0; i < n; i++) {
    const v = fn(i / SR);
    mix.L[s0 + i] += v * Math.cos(a);
    mix.R[s0 + i] += v * Math.sin(a);
    mix.S[s0 + i] += v * rev;
  }
}

function whoosh(): Rendered {
  const m = new Mix(1.8);
  let low = 0,
    band = 0;
  add(m, 0, 1.3, (t) => {
    const f = 300 + 3200 * Math.pow(Math.sin((t / 1.3) * Math.PI * 0.7), 2);
    const k = 2 * Math.sin((Math.PI * f) / SR);
    const input = noise();
    low += k * band;
    const high = input - low - 0.45 * band;
    band += k * high;
    return band * Math.pow(Math.sin((t / 1.3) * Math.PI), 2) * 0.6;
  });
  [84, 88, 91, 96, 100].forEach((n, i) => glock(m, { t: 0.35 + i * 0.09, dur: 0.2, f: hz(n), gain: 0.12, pan: i * 0.2 - 0.4, rev: 0.7 }));
  reverb(m, 1, 0.84);
  return finishShot(m, 0.8);
}

function bells(): Rendered {
  const m = new Mix(2.2);
  for (let i = 0; i < 10; i++) sleigh(m, 0.02 + i * 0.13, 0.5 - i * 0.025, i % 2 ? 0.4 : -0.4);
  [84, 91, 88].forEach((n, i) => celesta(m, { t: 0.1 + i * 0.22, dur: 0.6, f: hz(n), gain: 0.2, rev: 0.7 }));
  reverb(m, 0.9, 0.83);
  return finishShot(m, 0.8);
}

function chime(): Rendered {
  const m = new Mix(2);
  [79, 84, 88, 91, 96].forEach((n, i) => celesta(m, { t: i * 0.085, dur: 0.8, f: hz(n), gain: 0.3, pan: i * 0.18 - 0.36, rev: 0.6 }));
  reverb(m, 1, 0.85);
  return finishShot(m, 0.75);
}

function sparkle(): Rendered {
  const m = new Mix(1.6);
  for (let i = 0; i < 16; i++) {
    const n = 96 + [0, 2, 4, 7, 9, 12, 14][Math.floor(Math.abs(noise()) * 7)];
    musicbox(m, { t: i * 0.045, dur: 0.2, f: hz(n), gain: 0.2 * (1 - i / 22), pan: noise() * 0.8, rev: 0.6 });
  }
  reverb(m, 1, 0.82);
  return finishShot(m, 0.6);
}

function popAt(m: Mix, t0: number, gain: number, pan = 0) {
  const bp = biquad("bp", 1100 + Math.abs(noise()) * 900, 0.9);
  let ph = 0;
  add(
    m,
    t0,
    0.18,
    (t) => {
      ph += (180 + 700 * Math.exp(-t * 60)) / SR;
      return (bp(noise()) * Math.exp(-t * 55) * 2 + Math.sin(TAU * ph) * Math.exp(-t * 35)) * gain;
    },
    pan,
    0.25,
  );
}

function pop(): Rendered {
  const m = new Mix(0.6);
  popAt(m, 0, 1);
  reverb(m, 0.6, 0.7);
  return finishShot(m, 0.8);
}

function confetti(): Rendered {
  const m = new Mix(2.2);
  popAt(m, 0, 1, -0.5);
  popAt(m, 0.11, 0.9, 0.5);
  popAt(m, 0.24, 0.7, 0);
  const hp = biquad("hp", 3500);
  add(m, 0.05, 1.2, (t) => hp(noise()) * Math.exp(-t * 4) * 0.22 * (Math.abs(noise()) > 0.6 ? 1 : 0.2), 0, 0.3);
  [91, 96, 100, 103].forEach((n, i) => glock(m, { t: 0.15 + i * 0.08, dur: 0.3, f: hz(n), gain: 0.14, rev: 0.6 }));
  reverb(m, 0.8, 0.8);
  return finishShot(m, 0.85);
}

function firework(): Rendered {
  const m = new Mix(3.2);
  let ph = 0;
  add(m, 0, 0.75, (t) => {
    ph += (500 + 1500 * (t / 0.75)) / SR;
    return Math.sin(TAU * ph + Math.sin(t * 60) * 0.6) * 0.07 * Math.sin((t / 0.75) * Math.PI);
  });
  const lp = biquad("lp", 900);
  let ph2 = 0;
  add(m, 0.75, 1.4, (t) => {
    ph2 += (40 + 60 * Math.exp(-t * 8)) / SR;
    return lp(noise()) * Math.exp(-t * 4) * 1.5 + Math.sin(TAU * ph2) * Math.exp(-t * 5) * 0.8;
  });
  const hp = biquad("hp", 2500);
  for (let i = 0; i < 130; i++) {
    const at = 0.95 + Math.pow(Math.abs(noise()), 1.3) * 1.5;
    const g = 0.5 * Math.exp(-(at - 0.95) * 1.7) * Math.abs(noise());
    add(m, at, 0.012, (t) => hp(noise()) * Math.exp(-t * 500) * g * 2, noise() * 0.9, 0.3);
  }
  reverb(m, 1.2, 0.86, 0.35);
  return finishShot(m, 0.85);
}

function horn(): Rendered {
  const m = new Mix(1.3);
  let ph = 0,
    ph2 = 0;
  const bp = biquad("bp", 1100, 0.8);
  add(m, 0, 0.9, (t) => {
    const bend = 1 - 0.12 * Math.exp(-t * 18);
    const vib = 1 + 0.025 * Math.sin(TAU * 26 * t);
    ph += (370 * bend * vib) / SR;
    ph2 += (466 * bend * vib) / SR;
    const saw = (ph % 1) * 2 - 1 + ((ph2 % 1) * 2 - 1);
    const env = t < 0.04 ? t / 0.04 : t > 0.75 ? Math.max(0, (0.9 - t) / 0.15) : 1;
    return (bp(saw) * 0.8 + saw * 0.1 + noise() * 0.03) * env * 0.5;
  });
  reverb(m, 0.5, 0.75);
  return finishShot(m, 0.7);
}

function blow(): Rendered {
  const m = new Mix(1.6);
  const bp = biquad("bp", 900, 0.6);
  add(m, 0, 0.9, (t) => bp(noise()) * Math.pow(Math.sin((t / 0.9) * Math.PI), 1.5));
  [96, 100, 103].forEach((n, i) => celesta(m, { t: 0.75 + i * 0.1, dur: 0.4, f: hz(n), gain: 0.12, rev: 0.7 }));
  reverb(m, 0.7, 0.8);
  return finishShot(m, 0.8);
}

function tada(): Rendered {
  const m = new Mix(2.6);
  [60, 64, 67].forEach((n) => brass(m, { t: 0, dur: 0.14, f: hz(n), gain: 0.2, rev: 0.4 }));
  [65, 69, 72, 77].forEach((n) => brass(m, { t: 0.2, dur: 1.1, f: hz(n), gain: 0.18, rev: 0.45 }));
  cymbal(m, 0.2, 0.3);
  clap(m, 0.2, 0.3);
  [84, 89, 93, 96].forEach((n, i) => glock(m, { t: 0.25 + i * 0.09, dur: 0.4, f: hz(n), gain: 0.14, rev: 0.6 }));
  reverb(m, 0.8, 0.83);
  return finishShot(m, 0.85);
}

export const SFX: Record<string, () => Rendered> = {
  whoosh,
  bells,
  chime,
  sparkle,
  pop,
  confetti,
  firework,
  horn,
  blow,
  tada,
};

// ─── Ambience loops ─────────────────────────────────────────────────────────

/** Render `len + fade` seconds, then cross-fade the ends for a seamless loop */
function loopify(len: number, fade: number, gen: () => (t: number) => [number, number]): Rendered {
  const n = Math.floor(len * SR);
  const f = Math.floor(fade * SR);
  const L = new Float32Array(n + f);
  const R = new Float32Array(n + f);
  const fn = gen();
  for (let i = 0; i < n + f; i++) {
    const [l, r] = fn(i / SR);
    L[i] = l;
    R[i] = r;
  }
  const left = L.slice(0, n);
  const right = R.slice(0, n);
  for (let i = 0; i < f; i++) {
    const a = Math.sin((i / f) * (Math.PI / 2));
    const b = Math.cos((i / f) * (Math.PI / 2));
    left[i] = L[i] * a + L[n + i] * b;
    right[i] = R[i] * a + R[n + i] * b;
  }
  return { left, right, sampleRate: SR };
}

function wind() {
  return loopify(9, 1.2, () => {
    let a = 0,
      b = 0,
      c = 0,
      d = 0;
    return (t) => {
      const k = 0.035 + 0.022 * Math.sin((TAU * t) / 9) + 0.012 * Math.sin((TAU * 2 * t) / 9 + 2);
      a += k * (noise() - a);
      b += k * (a - b);
      c += k * (noise() - c);
      d += k * (c - d);
      const g = 0.55 + 0.25 * Math.sin((TAU * t) / 4.5);
      return [b * g * 1.3, d * g * 1.3];
    };
  });
}

function fire() {
  return loopify(7, 0.8, () => {
    let rumble = 0,
      crack = 0,
      pan = 0,
      amp = 0;
    const hp = biquad("hp", 1800);
    return () => {
      rumble += 0.012 * (noise() - rumble);
      if (Math.abs(noise()) > 0.99975) {
        amp = 0.25 + Math.abs(noise()) * 0.6;
        crack = 1;
        pan = noise() * 0.6;
      }
      crack *= 0.992;
      const c = hp(noise()) * crack * amp;
      const base = rumble * 1.4;
      return [base + c * (1 - pan) * 0.5, base + c * (1 + pan) * 0.5];
    };
  });
}

export const AMBIENCE: Record<string, () => Rendered> = { wind, fire };
