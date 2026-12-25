import { useEffect, useState, type CSSProperties } from "react";
import { PERSONAL_MESSAGE as message } from "../data/messages";
import { resolveAwait } from "../state/director";
import { useCue, useStore } from "../state/store";

const delay = (s: number): CSSProperties => ({ animationDelay: `${s}s` });

/** Text that blooms in word by word */
function Words({ text, start, step = 0.07 }: { text: string; start: number; step?: number }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span key={i}>
          <span className="word-in" style={delay(start + i * step)}>
            {w}
          </span>{" "}
        </span>
      ))}
    </>
  );
}

function Card() {
  const waiting = useStore((s) => s.waiting);
  let t = 1.1;
  const paragraphs = message.paragraphs.map((p) => {
    const start = t;
    t += p.split(" ").length * 0.085 + 0.55;
    return { p, start };
  });
  const closingAt = t;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setReady(true), (closingAt + 1.2) * 1000);
    return () => clearTimeout(id);
  }, [closingAt]);
  const leaving = waiting !== "continue";

  return (
    <aside
      className={`pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-all duration-700 side:inset-y-0 side:right-0 side:left-auto side:w-[44%] side:items-center side:justify-start side:pb-0 short:pt-14 ${
        leaving ? "translate-y-6 opacity-0" : "opacity-100"
      }`}
    >
      <article className="card-in pointer-events-auto relative flex max-h-[57dvh] w-full max-w-[34rem] flex-col rounded-[28px] bg-gradient-to-br from-[#ffd166] via-white/70 to-[#ff8fab] p-[1.5px] shadow-[0_30px_80px_-20px_rgba(40,10,70,0.75)] side:mr-8 side:max-h-[82dvh] short:mr-2 short:max-h-[calc(100dvh-4.25rem)]">
        <div className="paper relative overflow-y-auto rounded-[27px] px-6 py-6 text-[#3f2140] select-text sm:px-9 sm:py-8 short:px-5 short:py-4">
          <p className="word-in font-display text-[11px] font-bold tracking-[0.32em] text-[#c2185b] uppercase sm:text-xs" style={delay(0.2)}>
            {message.heading}
          </p>
          <div className="my-3 h-px w-full bg-gradient-to-r from-[#c2185b]/40 via-[#ffb703]/50 to-transparent sm:my-4" />
          <h2 className="font-serif text-2xl font-semibold text-[#5b1a4a] sm:text-[2rem] short:text-xl">
            <Words text={message.greeting} start={0.55} step={0.12} />
          </h2>
          <div className="font-serif mt-3 space-y-3 text-[15px] leading-relaxed sm:mt-5 sm:space-y-4 sm:text-lg short:mt-2 short:space-y-2 short:text-[13px] short:leading-normal">
            {paragraphs.map(({ p, start }) => (
              <p key={p}>
                <Words text={p} start={start} />
              </p>
            ))}
          </div>
          <p className="font-serif mt-4 text-base text-[#c2185b] italic sm:mt-6 sm:text-xl short:mt-2 short:text-sm">
            <Words text={message.closing} start={closingAt} step={0.12} />
          </p>
          {message.signature && (
            <p className="word-in font-serif mt-2 text-right text-sm text-[#7b4b7a] italic sm:text-base" style={delay(closingAt + 0.9)}>
              {message.signature}
            </p>
          )}
          <div className={`mt-4 flex justify-center transition-all duration-700 sm:mt-6 ${ready ? "opacity-100" : "translate-y-2 opacity-0"}`}>
            <button
              type="button"
              onClick={() => resolveAwait("continue")}
              tabIndex={ready ? 0 : -1}
              className="rounded-full bg-gradient-to-r from-[#e0218a] to-[#f77f00] px-6 py-3 font-display text-sm font-bold tracking-wide text-white shadow-lg transition hover:scale-[1.03] active:scale-95 sm:text-base"
            >
              Continue the celebration →
            </button>
          </div>
        </div>
      </article>
    </aside>
  );
}

export function MessageCard() {
  const scene = useStore((s) => s.scene);
  const runId = useStore((s) => s.runId);
  const card = useCue("card");
  if (scene !== 4 || !card) return null;
  return <Card key={runId} />;
}
