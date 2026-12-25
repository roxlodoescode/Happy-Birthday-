/**
 * The director runs each scene's script, handles skip / await interactions and
 * orchestrates transitions between scenes.
 */
import { audio } from "../audio/AudioEngine";
import { SCRIPTS, type AwaitKind, type Cue, type ScriptStep } from "../data/dialogues";
import { SCENES } from "../data/scenes";
import { useStore } from "./store";

const get = useStore.getState;
const set = useStore.setState;

let running: AbortController | null = null;
let skipWait: (() => void) | null = null;
let lineGate: { key: number; done: () => void } | null = null;
let awaitGate: { kind: AwaitKind; done: () => void } | null = null;
let lineKey = 0;
let transitionToken = 0;

const readyRuns = new Set<number>();
const readyWaiters = new Map<number, () => void>();

/** Called by the 3D stage once a scene has mounted and compiled */
export function markStageReady(runId: number) {
  readyRuns.add(runId);
  readyWaiters.get(runId)?.();
}

export function whenStageReady(runId: number, timeout = 6000) {
  if (readyRuns.has(runId)) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer);
      readyWaiters.delete(runId);
      resolve();
    };
    const timer = setTimeout(done, timeout);
    readyWaiters.set(runId, done);
  });
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function fireCue(cue: Cue) {
  set((s) => ({ cues: { ...s.cues, [cue]: performance.now() / 1000 } }));
}

function gate(signal: AbortSignal, setup: (done: () => void) => (() => void) | void) {
  return new Promise<void>((resolve) => {
    if (signal.aborted) return resolve();
    let cleanup: void | (() => void);
    const done = () => {
      signal.removeEventListener("abort", done);
      cleanup?.();
      resolve();
    };
    signal.addEventListener("abort", done);
    cleanup = setup(done);
  });
}

const pause = (ms: number, signal: AbortSignal) =>
  gate(signal, (done) => {
    const timer = setTimeout(done, ms);
    skipWait = done;
    return () => {
      clearTimeout(timer);
      skipWait = null;
    };
  });

const say = (step: Extract<ScriptStep, { do: "say" }>, signal: AbortSignal) =>
  gate(signal, (done) => {
    const key = ++lineKey;
    lineGate = { key, done };
    set({ line: { key, text: step.text, style: step.style, persist: !!step.persist } });
    return () => {
      lineGate = null;
    };
  });

const waitFor = (kind: AwaitKind, timeout: number | undefined, signal: AbortSignal) =>
  gate(signal, (done) => {
    awaitGate = { kind, done };
    set({ waiting: kind });
    const timer = timeout ? setTimeout(done, timeout) : undefined;
    return () => {
      clearTimeout(timer);
      awaitGate = null;
      set({ waiting: null });
    };
  });

export function finishLine(key: number) {
  if (lineGate?.key === key) lineGate.done();
}

export function resolveAwait(kind: AwaitKind) {
  if (awaitGate?.kind === kind) awaitGate.done();
}

/** Keyboard "skip" while no line is on screen: jump over the current pause */
export function skipPause() {
  if (!get().line) skipWait?.();
}

export async function playScript(index: number) {
  running?.abort();
  const ctrl = new AbortController();
  running = ctrl;
  const { signal } = ctrl;
  for (const step of SCRIPTS[SCENES[index].id]) {
    if (signal.aborted) return;
    switch (step.do) {
      case "wait":
        await pause(step.ms, signal);
        break;
      case "cue":
        fireCue(step.cue);
        if (step.sfx) void audio.sfx(step.sfx);
        break;
      case "say":
        if (step.cue) fireCue(step.cue);
        if (step.sfx) void audio.sfx(step.sfx);
        await say(step, signal);
        if (!signal.aborted && !step.persist) set({ line: null });
        break;
      case "await":
        await waitFor(step.for, step.timeout, signal);
        if (!signal.aborted) set({ line: null });
        break;
    }
  }
  if (!signal.aborted && index < SCENES.length - 1) void goTo(index + 1);
}

export async function goTo(index: number) {
  const token = ++transitionToken;
  running?.abort();
  const current = get().curtain;
  const closing = current?.phase === "closing";
  const kind = closing ? current.kind : SCENES[index].transition;
  const key = closing ? current.key : token;
  set({ line: null, waiting: null, curtain: { key, kind, phase: "closing", to: index } });
  if (!closing) void audio.sfx("whoosh");
  void audio.playScene(SCENES[index].id);
  await sleep(1050);
  if (token !== transitionToken) return;
  const runId = get().runId + 1;
  set({ scene: index, runId, cues: {} });
  await whenStageReady(runId);
  await sleep(150);
  if (token !== transitionToken) return;
  set({ curtain: { key, kind, phase: "opening", to: index } });
  void playScript(index);
  await sleep(1150);
  if (token !== transitionToken) return;
  set({ curtain: null });
}

function unlockSound() {
  audio.unlock();
  set({ soundOn: true });
}

/** First user gesture: unlock audio and begin the journey */
export function enterExperience() {
  unlockSound();
  set({ entered: true });
  void audio.playScene("entrance");
  resolveAwait("enter");
}

export function jumpTo(index: number) {
  unlockSound();
  void goTo(index);
}

export function replay() {
  unlockSound();
  void goTo(0);
}
