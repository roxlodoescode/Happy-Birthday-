/**
 * Scene soundtracks. Original arrangements; "Jingle Bells", "Joy to the World"
 * and "Happy Birthday to You" are public-domain melodies.
 */
import {
  Mix,
  type Note,
  type Rendered,
  bass,
  brass,
  brush,
  celesta,
  clap,
  cymbal,
  epiano,
  finishLoop,
  glock,
  harp,
  hat,
  kick,
  marimba,
  musicbox,
  pad,
  piano,
  reverb,
  shaker,
  sleigh,
  snare,
  strings,
  synth,
  timpani,
  vibes,
} from "./dsp";

const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const acc = (a: string) => (a === "#" ? 1 : a === "b" ? -1 : 0);
export const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function midi(name: string) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) return 60;
  return 12 * (Number(m[3]) + 1) + SEMI[m[1]] + acc(m[2]);
}

interface Ev {
  beat: number;
  dur: number;
  m: number | null;
}

/** "E5:1 r:2 G5:0.5" → events */
function parse(seq: string): Ev[] {
  let beat = 0;
  return seq
    .trim()
    .split(/\s+/)
    .map((tok) => {
      const [n, d] = tok.split(":");
      const dur = d ? Number(d) : 1;
      const ev = { beat, dur, m: n === "r" ? null : midi(n) };
      beat += dur;
      return ev;
    });
}

const KINDS: Record<string, number[]> = {
  "": [0, 4, 7],
  m: [0, 3, 7],
  "7": [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  sus4: [0, 5, 7],
};

interface Ch {
  beat: number;
  dur: number;
  root: number;
  bass: number;
  iv: number[];
}

/** "C:4 G/B:4 Am7:2" → chord spans */
function chords(seq: string, transpose = 0): Ch[] {
  let beat = 0;
  return seq
    .trim()
    .split(/\s+/)
    .map((tok) => {
      const [name, d] = tok.split(":");
      const [main, slash] = name.split("/");
      const m = /^([A-G])([#b]?)(.*)$/.exec(main)!;
      const root = (SEMI[m[1]] + acc(m[2]) + transpose + 12) % 12;
      const bassPc = slash ? (SEMI[slash[0]] + acc(slash[1] ?? "") + transpose + 12) % 12 : root;
      const dur = Number(d ?? 4);
      const ch = { beat, dur, root, bass: bassPc, iv: KINDS[m[3]] ?? KINDS[""] };
      beat += dur;
      return ch;
    });
}

/** Voice a chord within the octave above `low` */
function voicing(c: Ch, low: number) {
  return c.iv.map((i) => low + ((((c.root + i - low) % 12) + 12) % 12)).sort((a, b) => a - b);
}

const note = (pc: number, octave: number) => 12 * (octave + 1) + pc;

type Inst = (mix: Mix, n: Note) => void;

function song(bpm: number, beats: number, tail = 3) {
  const spb = 60 / bpm;
  const loop = beats * spb;
  const mix = new Mix(loop + tail);
  const play = (inst: Inst, beat: number, dur: number, m: number, gain: number, pan = 0, rev = 0.25) => {
    const wrapped = ((beat % beats) + beats) % beats;
    inst(mix, { t: wrapped * spb + 0.01, dur: dur * spb, f: hz(m), gain, pan, rev });
  };
  const line = (
    inst: Inst,
    events: Ev[],
    opts: { at?: number; gain: number; pan?: number; rev?: number; transpose?: number; legato?: number },
  ) => {
    for (const e of events) {
      if (e.m === null) continue;
      play(inst, (opts.at ?? 0) + e.beat, e.dur * (opts.legato ?? 0.95), e.m + (opts.transpose ?? 0), opts.gain, opts.pan, opts.rev);
    }
  };
  const t = (beat: number) => (((beat % beats) + beats) % beats) * spb + 0.01;
  return { mix, spb, loop, play, line, t, beats };
}

// ─── Scene 1 · "Snowlight Waltz" ────────────────────────────────────────────
function entrance(): Rendered {
  const s = song(84, 36);
  const melody = parse(
    "F#5 A5 D6 C#6:2 B5 B5 D6 G5 A5:3 F#5 A5 D6 E6:2 C#6 D6 B5 G5 A5:3 D6 C#6 B5 B5:2 G5 G5 F#5:0.5 G5:0.5 A5 D5:3",
  );
  s.line(celesta, melody, { gain: 0.34, pan: 0.18, rev: 0.55 });
  s.line(glock, melody, { gain: 0.05, pan: -0.25, rev: 0.7, transpose: 12 });
  const prog = chords("D:3 Bm:3 G:3 A:3 D:3 F#m:3 G:3 A:3 Bm:3 G:3 Em7:2 A7:1 D:3");
  for (const c of prog) {
    const v = voicing(c, 50);
    for (const m of v) s.play(pad, c.beat, c.dur, m, 0.075, (m % 3) * 0.3 - 0.3, 0.5);
    s.play(strings, c.beat, c.dur, note(c.root, 5), 0.018, 0.3, 0.6);
    s.play(bass, c.beat, c.dur * 0.85, note(c.bass, 2), 0.17, 0, 0.1);
    const a = voicing(c, 62);
    const pattern = [a[0], a[1], a[2], a[0] + 12, a[2], a[1]];
    for (let i = 0; i < c.dur * 2; i++) s.play(harp, c.beat + i * 0.5, 0.5, pattern[i % 6], 0.13, -0.35 + (i % 6) * 0.08, 0.45);
  }
  for (let bar = 0; bar < 12; bar++) {
    sleigh(s.mix, s.t(bar * 3 + 1), 0.05, 0.4);
    sleigh(s.mix, s.t(bar * 3 + 2), 0.035, -0.4);
    if (bar % 4 === 3) [86, 90, 93, 98].forEach((m, i) => s.play(musicbox, bar * 3 + 1.5 + i * 0.25, 0.25, m, 0.07, 0.5, 0.8));
  }
  reverb(s.mix, 1.1, 0.86, 0.25);
  return finishLoop(s.mix, s.loop, 0.12);
}

// ─── Scene 2 · "Confetti Pop" ───────────────────────────────────────────────
function reveal(): Rendered {
  const s = song(124, 64, 2.4);
  const phrase = parse(
    "E5:0.5 G5:0.5 C6 B5:0.5 G5:0.5 E5 D5:0.5 G5:0.5 B5 A5:0.5 G5:0.5 D5 C5:0.5 E5:0.5 A5 G5:0.5 E5:0.5 C5 F5:0.5 A5:0.5 C6:0.5 A5:0.5 G5 r " +
      "G5 E5:0.5 G5:0.5 C6 G5 B5:0.5 A5:0.5 G5 D6 B5 C6:0.5 B5:0.5 A5 E5:0.5 A5:0.5 C6 A5:0.5 G5:0.5 F5:0.5 A5:0.5 G5:2",
  );
  s.line(synth, phrase, { gain: 0.15, pan: 0.1, rev: 0.25 });
  s.line(synth, phrase, { at: 32, gain: 0.14, pan: 0.1, rev: 0.25 });
  s.line(glock, phrase, { at: 32, gain: 0.1, pan: -0.3, rev: 0.4, transpose: 12 });
  s.line(celesta, phrase, { gain: 0.11, pan: -0.2, rev: 0.3 });
  const prog = chords("C:4 G:4 Am:4 F:4 C:4 G:4 Am:4 F:2 G:2 C:4 G:4 Am:4 F:4 C:4 G:4 Am:4 F:2 G:2");
  for (const c of prog) {
    const v = voicing(c, 60);
    for (let b = 0; b < c.dur; b++) {
      for (const m of v) s.play(synth, c.beat + b + 0.5, 0.18, m, 0.045, m % 2 ? -0.4 : 0.4, 0.2);
      s.play(bass, c.beat + b, 0.4, note(c.bass, 2), 0.26, 0, 0.05);
      s.play(bass, c.beat + b + 0.5, 0.36, note(c.bass, 3), 0.17, 0, 0.05);
    }
    for (const m of voicing(c, 55)) s.play(pad, c.beat, c.dur, m, 0.035, 0, 0.4);
  }
  for (let b = 0; b < 64; b++) {
    kick(s.mix, s.t(b), 0.5);
    if (b % 2 === 1) clap(s.mix, s.t(b), 0.2);
    hat(s.mix, s.t(b + 0.5), 0.12, b % 8 === 7);
    shaker(s.mix, s.t(b + 0.25), 0.05);
    shaker(s.mix, s.t(b + 0.75), 0.06);
    if (b % 4 === 0) sleigh(s.mix, s.t(b), 0.05);
  }
  for (let i = 0; i < 8; i++) snare(s.mix, s.t(62 + i * 0.25), 0.08 + i * 0.022);
  cymbal(s.mix, s.t(0), 0.16);
  cymbal(s.mix, s.t(32), 0.14);
  reverb(s.mix, 0.7, 0.78, 0.35);
  return finishLoop(s.mix, s.loop, 0.14);
}

// ─── Scene 3 · "Jingle by the Fire" (cozy swing) ────────────────────────────
function wonderland(): Rendered {
  const s = song(94, 64);
  const swing = (beat: number) => (Math.abs((beat % 1) - 0.5) < 0.01 ? beat + 0.16 : beat);
  const melody = parse(
    "E5 E5 E5:2 E5 E5 E5:2 E5 G5 C5:1.5 D5:0.5 E5:4 F5 F5 F5:1.5 F5:0.5 F5 E5 E5 E5:0.5 E5:0.5 E5 D5 D5 E5 D5:2 G5:2 " +
      "E5 E5 E5:2 E5 E5 E5:2 E5 G5 C5:1.5 D5:0.5 E5:4 F5 F5 F5 F5 F5 E5 E5 E5:0.5 E5:0.5 G5 G5 F5 D5 C5:4",
  );
  for (const e of melody) {
    if (e.m === null) continue;
    s.play(vibes, swing(e.beat), e.dur * 0.9, e.m - 7, 0.22, 0.2, 0.4);
    s.play(celesta, swing(e.beat), e.dur * 0.9, e.m + 5, 0.05, -0.3, 0.6);
  }
  const prog = chords(
    "Cmaj7:4 Am7:4 Dm7:2 G7:2 Cmaj7:4 Fmaj7:4 Em7:2 A7:2 D7:4 G7:4 Cmaj7:4 Am7:4 Dm7:2 G7:2 Cmaj7:2 C7:2 Fmaj7:4 Em7:2 A7:2 Dm7:2 G7:2 Cmaj7:2 G7:2",
    5,
  );
  for (const c of prog) {
    const v = voicing(c, 57);
    for (let h = 0; h < c.dur; h += 2) {
      for (const m of v) {
        s.play(epiano, c.beat + h, 0.85, m, 0.055, -0.2, 0.3);
        s.play(epiano, c.beat + h + 1.66, 0.3, m, 0.038, -0.2, 0.3);
      }
    }
    const root = note(c.bass, 2);
    const third = c.iv[1];
    const walk = c.dur === 4 ? [0, third, 7, 9] : [0, 7];
    walk.forEach((iv, i) => s.play(bass, c.beat + i, 0.8, root + iv, 0.22, 0, 0.05));
    for (const m of voicing(c, 50)) s.play(pad, c.beat, c.dur, m, 0.026, 0.2, 0.5);
  }
  for (let b = 0; b < 64; b++) {
    if (b % 2 === 1) brush(s.mix, s.t(b), 0.09);
    hat(s.mix, s.t(b), 0.025);
    hat(s.mix, s.t(b + 0.66), 0.018);
    sleigh(s.mix, s.t(b), b % 2 === 1 ? 0.028 : 0.016, 0.45);
    if (b % 4 === 0) kick(s.mix, s.t(b), 0.16);
  }
  reverb(s.mix, 0.85, 0.8, 0.4);
  return finishLoop(s.mix, s.loop, 0.12);
}

const BIRTHDAY =
  "A4 G4 C5 B4:2 G4:0.75 G4:0.25 A4 G4 D5 C5:2 G4:0.75 G4:0.25 G5 E5 C5 B4 A4 F5:0.75 F5:0.25 E5 C5 D5 C5:2 G4:0.75 G4:0.25";
const BIRTHDAY_CHORDS = "C:3 G:3 G:3 C:3 C:3 F:3 C:2 G7:1 C:3";

// ─── Scene 4 · "Happy Birthday Parade" ──────────────────────────────────────
function carnival(): Rendered {
  const s = song(126, 48, 2.4);
  const verse = parse(BIRTHDAY);
  s.line(marimba, verse, { gain: 0.36, pan: 0.15, rev: 0.25 });
  s.line(celesta, verse, { gain: 0.12, pan: -0.2, rev: 0.35, transpose: 12 });
  s.line(brass, verse, { at: 24, gain: 0.17, pan: 0.05, rev: 0.3, legato: 0.9 });
  s.line(glock, verse, { at: 24, gain: 0.1, pan: -0.3, rev: 0.4, transpose: 12 });
  s.line(marimba, verse, { at: 24, gain: 0.16, pan: 0.3, rev: 0.25 });
  const prog = [...chords(BIRTHDAY_CHORDS), ...chords(BIRTHDAY_CHORDS).map((c) => ({ ...c, beat: c.beat + 24 }))];
  for (const c of prog) {
    s.play(bass, c.beat, 0.7, note(c.bass, 2), 0.32, 0, 0.08);
    for (let b = 1; b < c.dur; b++) {
      for (const m of voicing(c, 55)) {
        s.play(epiano, c.beat + b, 0.3, m, 0.06, -0.25, 0.25);
        s.play(synth, c.beat + b, 0.14, m + 12, 0.018, 0.35, 0.25);
      }
    }
    for (const m of voicing(c, 48)) s.play(strings, c.beat, c.dur * 0.95, m, 0.02, 0, 0.45);
  }
  for (let b = 0; b < 48; b++) {
    const inBar = b % 3;
    if (inBar === 0) kick(s.mix, s.t(b), 0.46);
    else if (b >= 24) clap(s.mix, s.t(b), 0.16, inBar === 1 ? -0.2 : 0.2);
    else snare(s.mix, s.t(b), 0.07);
    shaker(s.mix, s.t(b), 0.07);
    shaker(s.mix, s.t(b + 0.5), 0.05);
    if (inBar === 0) sleigh(s.mix, s.t(b), 0.03);
  }
  for (let i = 0; i < 12; i++) snare(s.mix, s.t(45 + i * 0.25), 0.05 + i * 0.012);
  cymbal(s.mix, s.t(0), 0.18);
  cymbal(s.mix, s.t(24), 0.16);
  reverb(s.mix, 0.75, 0.8, 0.3);
  return finishLoop(s.mix, s.loop, 0.14);
}

// ─── Scene 5 · "Quiet Snowfall" (piano) ─────────────────────────────────────
function message(): Rendered {
  const s = song(66, 32, 3);
  const melody = parse(
    "E5:1.5 D5:0.5 C5:2 D5:1.5 C5:0.5 B4:2 C5 E5 A5:1.5 G5:0.5 G5:3 r A5:1.5 G5:0.5 E5 C5 G5:1.5 E5:0.5 C5:2 F5 E5 D5 A4 C5:2 B4:2",
  );
  s.line(piano, melody, { gain: 0.42, pan: 0.12, rev: 0.45, legato: 1 });
  const prog = chords("Cmaj7:4 G/B:4 Am7:4 Em/G:4 Fmaj7:4 C/E:4 Dm7:4 Gsus4:2 G:2");
  for (const c of prog) {
    const root = voicing(c, 48).find((m) => m % 12 === c.root)!;
    const third = root + c.iv[1];
    const fifth = root + 7;
    const b = note(c.bass, 2);
    const pattern = [b, fifth, root + 12, third + 12, fifth + 12, third + 12, root + 12, fifth];
    for (let i = 0; i < c.dur * 2; i++) {
      s.play(piano, c.beat + i * 0.5, c.dur - i * 0.5, pattern[i % 8], i === 0 ? 0.24 : 0.15, -0.2 + (i % 4) * 0.08, 0.35);
    }
    for (const m of voicing(c, 55)) s.play(pad, c.beat, c.dur, m, 0.03, 0, 0.6);
  }
  [0, 16].forEach((beat) => s.play(musicbox, beat + 3.5, 0.5, 91, 0.05, 0.4, 0.9));
  reverb(s.mix, 1.2, 0.87, 0.3);
  return finishLoop(s.mix, s.loop, 0.1);
}

// ─── Scene 6 · "Joy & Birthday" (orchestral) ────────────────────────────────
function finale(): Rendered {
  const s = song(100, 40, 3);
  const joy = parse(
    "D5 C#5:0.75 B4:0.25 A4:1.5 G4:0.5 F#4 E4 D4:1.5 A4:0.5 B4:1.5 B4:0.5 C#5:1.5 C#5:0.5 D5:3 A4:0.75 A4:0.25",
  );
  const birthday = parse(BIRTHDAY.replace(/G4:0.75 G4:0.25$/, "r"));
  s.line(brass, joy, { gain: 0.2, pan: 0.1, rev: 0.35 });
  s.line(strings, joy, { gain: 0.07, pan: -0.3, rev: 0.45, transpose: 12 });
  s.line(glock, joy, { gain: 0.09, pan: 0.35, rev: 0.5, transpose: 12 });
  s.line(brass, birthday, { at: 16, gain: 0.22, pan: 0.05, rev: 0.4, transpose: 2 });
  s.line(strings, birthday, { at: 16, gain: 0.08, pan: -0.3, rev: 0.45, transpose: 14 });
  s.line(celesta, birthday, { at: 16, gain: 0.1, pan: 0.3, rev: 0.5, transpose: 14 });
  const prog = [
    ...chords("D:4 D:1 A:1 D:2 G:2 A:2 D:4"),
    ...chords("D:3 A:3 A:3 D:3 D:3 G:3 D:2 A7:1 D:3").map((c) => ({ ...c, beat: c.beat + 16 })),
  ];
  for (const c of prog) {
    for (const m of voicing(c, 50)) s.play(strings, c.beat, c.dur, m, 0.04, (m % 5) * 0.2 - 0.4, 0.45);
    for (const m of voicing(c, 62)) s.play(brass, c.beat, Math.min(c.dur, 1) * 0.6, m, 0.045, -0.2, 0.35);
    s.play(bass, c.beat, c.dur * 0.9, note(c.bass, 2), 0.3, 0, 0.1);
    timpani(s.mix, s.t(c.beat), hz(note(c.bass, 2)), 0.26);
    const a = voicing(c, 62);
    for (let i = 0; i < c.dur * 2; i++) s.play(harp, c.beat + i * 0.5, 0.5, a[i % 3] + (i % 6 > 2 ? 12 : 0), 0.08, 0.4, 0.4);
  }
  for (let b = 0; b < 40; b++) {
    sleigh(s.mix, s.t(b), 0.05, 0.3);
    sleigh(s.mix, s.t(b + 0.5), 0.022, -0.3);
    const strong = b < 16 ? b % 2 === 0 : (b - 16) % 3 === 0;
    if (strong) kick(s.mix, s.t(b), 0.36);
    else clap(s.mix, s.t(b), 0.07);
  }
  for (let i = 0; i < 8; i++) {
    snare(s.mix, s.t(14 + i * 0.25), 0.05 + i * 0.016);
    snare(s.mix, s.t(38 + i * 0.25), 0.05 + i * 0.016);
  }
  cymbal(s.mix, s.t(0), 0.24);
  cymbal(s.mix, s.t(16), 0.22);
  cymbal(s.mix, s.t(28), 0.12);
  reverb(s.mix, 1, 0.86, 0.25);
  return finishLoop(s.mix, s.loop, 0.15);
}

export const TRACKS: Record<string, () => Rendered> = {
  entrance,
  reveal,
  wonderland,
  carnival,
  message,
  finale,
};
