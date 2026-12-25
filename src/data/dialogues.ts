/**
 * ✏️  EDIT ME — every line the narrator says, plus the timing of each scene.
 *
 *  say    → show a dialogue line (auto-advances after reading time)
 *  wait   → pause (ms)
 *  cue    → trigger a moment in the 3D world (see `Cue`)
 *  await  → wait for the viewer (button / tap), with an optional timeout
 */
import type { SceneId } from "./scenes";

export type BubbleStyle = "storybook" | "pop" | "cozy" | "party" | "cinema";

export type Cue =
  | "sleigh"
  | "sparkle"
  | "journey"
  | "happy"
  | "bro"
  | "two"
  | "burst"
  | "title"
  | "santa"
  | "birthday"
  | "celebrate"
  | "wish"
  | "blow"
  | "card"
  | "titles"
  | "grand"
  | "end";

export type SfxName =
  | "whoosh"
  | "bells"
  | "chime"
  | "sparkle"
  | "pop"
  | "confetti"
  | "firework"
  | "horn"
  | "blow"
  | "tada";

export type AwaitKind = "enter" | "wish" | "continue";

export type ScriptStep =
  | { do: "wait"; ms: number }
  | { do: "cue"; cue: Cue; sfx?: SfxName }
  | { do: "say"; text: string; style: BubbleStyle; cue?: Cue; sfx?: SfxName; persist?: boolean }
  | { do: "await"; for: AwaitKind; timeout?: number };

export const SCRIPTS: Record<SceneId, ScriptStep[]> = {
  entrance: [
    { do: "wait", ms: 1500 },
    { do: "say", style: "storybook", text: "Ho ho ho! Something magical is happening today! 🎅", sfx: "chime" },
    { do: "say", style: "storybook", text: "Wait a minute... today isn't just Christmas!", cue: "sleigh" },
    {
      do: "say",
      style: "storybook",
      text: "Someone VERY special is celebrating a birthday today!",
      cue: "sparkle",
      persist: true,
    },
    { do: "await", for: "enter" },
    { do: "cue", cue: "journey", sfx: "bells" },
    { do: "wait", ms: 6200 },
  ],
  reveal: [
    { do: "wait", ms: 2600 },
    { do: "cue", cue: "happy", sfx: "chime" },
    { do: "wait", ms: 1600 },
    { do: "cue", cue: "bro", sfx: "confetti" },
    { do: "wait", ms: 3000 },
    { do: "say", style: "pop", text: "Well, well, well!" },
    { do: "say", style: "pop", text: "Looks like someone has TWO reasons to celebrate today!", cue: "two", sfx: "sparkle" },
    { do: "say", style: "pop", text: "Double the celebrations. Double the happiness!" },
    { do: "cue", cue: "burst", sfx: "confetti" },
    { do: "wait", ms: 2800 },
  ],
  wonderland: [
    { do: "wait", ms: 3200 },
    { do: "cue", cue: "title", sfx: "bells" },
    { do: "wait", ms: 2400 },
    { do: "say", style: "cozy", text: "May your Christmas be filled with happiness, laughter and beautiful memories." },
    { do: "say", style: "cozy", text: "Hope Santa brought something special this year!", cue: "santa", sfx: "sparkle" },
    { do: "say", style: "cozy", text: "Enjoy every little moment of this magical day!" },
    { do: "wait", ms: 2200 },
  ],
  carnival: [
    { do: "wait", ms: 2400 },
    { do: "say", style: "party", text: "OKAY BRO... ENOUGH CHRISTMAS FOR A MOMENT!", sfx: "pop" },
    { do: "cue", cue: "birthday", sfx: "horn" },
    { do: "say", style: "party", text: "IT'S YOUR BIRTHDAY! 🎂" },
    { do: "cue", cue: "celebrate", sfx: "confetti" },
    { do: "say", style: "party", text: "LET'S CELEBRATE!" },
    { do: "wait", ms: 900 },
    { do: "cue", cue: "wish", sfx: "chime" },
    { do: "await", for: "wish", timeout: 14000 },
    { do: "cue", cue: "blow", sfx: "blow" },
    { do: "wait", ms: 1100 },
    { do: "say", style: "party", text: "Make a wish, Bro... it's already on its way! ✨", sfx: "tada" },
    { do: "wait", ms: 2200 },
  ],
  message: [
    { do: "wait", ms: 2600 },
    { do: "cue", cue: "card", sfx: "chime" },
    { do: "await", for: "continue", timeout: 48000 },
  ],
  finale: [
    { do: "wait", ms: 1800 },
    { do: "cue", cue: "titles", sfx: "bells" },
    { do: "wait", ms: 5200 },
    { do: "say", style: "cinema", text: "Two celebrations. One extraordinary person." },
    { do: "say", style: "cinema", text: "Wishing you an amazing year ahead!" },
    { do: "cue", cue: "grand", sfx: "tada" },
    { do: "wait", ms: 6000 },
    { do: "cue", cue: "end" },
  ],
};
