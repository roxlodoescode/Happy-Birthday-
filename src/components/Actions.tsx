/** The few meaningful interactions: enter, make a wish, replay */
import { enterExperience, replay, resolveAwait } from "../state/director";
import { useCue, useStore } from "../state/store";

export function EnterButton() {
  const waiting = useStore((s) => s.waiting);
  const entered = useStore((s) => s.entered);
  const scene = useStore((s) => s.scene);
  if (waiting !== "enter" || scene !== 0) return null;
  return (
    <div className="rise-in pointer-events-auto flex flex-col items-center gap-3">
      <button
        type="button"
        autoFocus
        onClick={enterExperience}
        className="enter-btn group relative overflow-hidden rounded-full bg-gradient-to-b from-[#ffe7a8] via-[#ffd166] to-[#e8a22d] px-8 py-4 font-display text-base font-bold tracking-[0.2em] text-[#3b1d07] uppercase sm:px-11 sm:py-5 sm:text-lg short:px-6 short:py-3 short:text-sm"
      >
        <span className="relative z-10">{entered ? "Begin again ✦" : "Enter the experience"}</span>
        <span className="shimmer absolute inset-0" />
      </button>
      <p className="text-xs font-bold tracking-[0.18em] text-white/70 uppercase [text-shadow:0_1px_8px_#000] short:hidden">♪ Best with sound on</p>
    </div>
  );
}

export function WishButton() {
  const waiting = useStore((s) => s.waiting);
  if (waiting !== "wish") return null;
  return (
    <div className="rise-in pointer-events-auto flex flex-col items-center gap-3 short:gap-1.5">
      <p className="font-serif text-xl text-cream italic [text-shadow:0_2px_14px_#1a0535] sm:text-2xl short:text-base">Close your eyes & make a wish...</p>
      <button
        type="button"
        autoFocus
        onClick={() => resolveAwait("wish")}
        className="enter-btn relative overflow-hidden rounded-full bg-white px-8 py-4 font-display text-base font-bold tracking-wide text-[#c2185b] sm:text-lg short:px-6 short:py-2.5 short:text-sm"
      >
        <span className="relative z-10">🎂 Blow out the candles</span>
        <span className="shimmer absolute inset-0" />
      </button>
      <p className="text-xs font-bold tracking-[0.18em] text-white/70 uppercase short:hidden">or tap the cake</p>
    </div>
  );
}

export function ReplayPrompt() {
  const scene = useStore((s) => s.scene);
  const end = useCue("end");
  if (scene !== 5 || !end) return null;
  return (
    <button
      type="button"
      onClick={replay}
      className="rise-in pointer-events-auto rounded-full border border-gold/50 bg-[#0d1238]/55 px-5 py-2.5 font-display text-xs font-bold tracking-[0.2em] text-gold uppercase backdrop-blur-md transition hover:bg-gold hover:text-[#2b1600]"
    >
      ↻ Replay the magic
    </button>
  );
}
