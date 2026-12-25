import { create } from "zustand";
import type { AwaitKind, BubbleStyle, Cue } from "../data/dialogues";
import { DEFAULT_VOLUME } from "../data/music";
import type { TransitionKind } from "../data/scenes";

export interface ActiveLine {
  key: number;
  text: string;
  style: BubbleStyle;
  persist: boolean;
}

export interface CurtainState {
  key: number;
  kind: TransitionKind;
  phase: "closing" | "opening";
  /** Scene index we're travelling to */
  to: number;
}

export type Quality = "high" | "low";

interface State {
  phase: "loading" | "experience";
  /** Current scene index (0–5) */
  scene: number;
  /** Bumps every time a scene is (re)started so it remounts fresh */
  runId: number;
  curtain: CurtainState | null;
  line: ActiveLine | null;
  waiting: AwaitKind | null;
  /** cue name → time it fired (seconds, performance clock) */
  cues: Partial<Record<Cue, number>>;
  entered: boolean;
  /** True once a user gesture has switched audio on */
  soundOn: boolean;
  muted: boolean;
  volume: number;
  reducedMotion: boolean;
  quality: Quality;
}

function param(name: string) {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get(name);
}

function detectQuality(): Quality {
  const forced = param("quality");
  if (forced === "high" || forced === "low") return forced;
  if (typeof window === "undefined") return "high";
  const coarse = window.matchMedia?.("(pointer: coarse)").matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const weak = (nav.hardwareConcurrency ?? 8) <= 4 && (nav.deviceMemory ?? 8) <= 4;
  return (coarse && small) || weak ? "low" : "high";
}

export const useStore = create<State>()(() => ({
  phase: "loading",
  scene: 0,
  runId: 0,
  curtain: null,
  line: null,
  waiting: null,
  cues: {},
  entered: false,
  soundOn: false,
  muted: false,
  volume: DEFAULT_VOLUME,
  reducedMotion: typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  quality: detectQuality(),
}));

/** Timestamp at which a cue fired in the current scene (0 = not yet) */
export const useCue = (cue: Cue) => useStore((s) => s.cues[cue] ?? 0);

export const urlParam = param;
