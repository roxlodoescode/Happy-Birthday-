import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { BubbleStyle } from "../data/dialogues";
import { finishLine } from "../state/director";
import { useStore, type ActiveLine } from "../state/store";
import { cn } from "../utils/cn";
import { Narrator } from "./Narrator";

function graphemes(text: string) {
  const Segmenter = (Intl as unknown as { Segmenter?: new () => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter;
  return Segmenter ? Array.from(new Segmenter().segment(text), (s) => s.segment) : Array.from(text);
}

const BUBBLE: Record<Exclude<BubbleStyle, "cinema">, { shell: string; inner: string; enter: string }> = {
  storybook: {
    shell: "rounded-[28px] bg-gradient-to-br from-gold/70 via-white/10 to-gold/40 p-[1.5px] shadow-[0_20px_60px_-12px_rgba(0,0,0,0.6)]",
    inner: "rounded-[27px] bg-[#111845]/80 text-cream backdrop-blur-md",
    enter: "bubble-rise",
  },
  pop: {
    shell: "rounded-[30px] bg-gradient-to-r from-[#ff4d6d] via-[#ffd166] to-[#4cc9f0] p-[3px] shadow-[0_18px_50px_-10px_rgba(90,30,130,0.55)]",
    inner: "rounded-[27px] bg-white text-[#2c1a5e]",
    enter: "bubble-pop",
  },
  cozy: {
    shell: "rounded-2xl border border-[#c9a24b]/60 bg-[#a4161a] pl-2 shadow-[0_20px_50px_-12px_rgba(40,10,0,0.7)]",
    inner: "rounded-r-[15px] bg-[#fff6e6] text-[#43210f]",
    enter: "bubble-slide",
  },
  party: {
    shell: "rounded-[30px] bg-white/90 p-[3px] shadow-[0_18px_55px_-10px_rgba(255,60,150,0.65)]",
    inner: "rounded-[27px] bg-gradient-to-r from-[#e0218a] via-[#f4436c] to-[#f77f00] text-white",
    enter: "bubble-party",
  },
};

function Line({ line }: { line: ActiveLine }) {
  const chars = useMemo(() => graphemes(line.text), [line.text]);
  const [count, setCount] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const closed = useRef(false);
  const done = count >= chars.length;

  const close = useCallback(() => {
    if (closed.current) return;
    closed.current = true;
    if (line.persist) {
      finishLine(line.key);
      return;
    }
    setLeaving(true);
    setTimeout(() => finishLine(line.key), 320);
  }, [line.key, line.persist]);

  // typewriter, with natural pauses at punctuation
  useEffect(() => {
    if (done) return;
    const prev = chars[count - 1];
    const delay = count === 0 ? 260 : /[.!?]/.test(prev) ? 190 : /[,;:]/.test(prev) ? 120 : 30;
    const id = setTimeout(() => setCount((c) => c + 1), delay);
    return () => clearTimeout(id);
  }, [count, done, chars]);

  // auto-advance after a comfortable reading time
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(close, line.persist ? 500 : 1500 + chars.length * 36);
    return () => clearTimeout(id);
  }, [done, close, chars.length, line.persist]);


  const text = (
    <p aria-hidden>
      <span>{chars.slice(0, count).join("")}</span>
      <span className="opacity-0">{chars.slice(count).join("")}</span>
    </p>
  );
  if (line.style === "cinema") {
    return (
      <div className={cn("flex w-full max-w-3xl flex-col items-center gap-4 px-2", leaving ? "bubble-out" : "caption-in")}>
        <div className="font-serif text-center text-2xl leading-snug font-medium text-cream italic [text-shadow:0_2px_24px_rgba(5,8,35,0.95),0_0_8px_rgba(5,8,35,0.9)] sm:text-4xl short:text-xl">
          {text}
        </div>
      </div>
    );
  }

  const style = BUBBLE[line.style];
  return (
    <div className={cn("flex w-full max-w-xl flex-col items-end gap-2 short:max-w-md short:gap-1", leaving ? "bubble-out" : style.enter)}>
      <div className={cn("pointer-events-auto w-full", style.shell)}>
        <div className={cn("flex items-center gap-3.5 px-4 py-3.5 sm:gap-4 sm:px-5 sm:py-4 short:gap-3 short:px-3 short:py-2", style.inner)}>
          <Narrator talking={!done} className="h-12 w-12 sm:h-14 sm:w-14 short:h-9 short:w-9" />
          <div
            className={cn(
              "flex-1 text-[15px] leading-relaxed sm:text-lg short:text-sm short:leading-snug",
              line.style === "party" ? "font-display font-bold tracking-wide" : "font-body font-bold",
            )}
          >
            {text}
          </div>
        </div>
      </div>
    </div>
  );
}

export function DialogueSystem() {
  const line = useStore((s) => s.line);

  return (
    <>
      <div className="sr-only" aria-live="polite">
        {line?.text}
      </div>
      {line && <Line key={line.key} line={line} />}
    </>
  );
}
