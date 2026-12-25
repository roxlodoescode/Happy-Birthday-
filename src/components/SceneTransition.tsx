/** Full-screen, themed "curtains" that cover the scene swap */
import { useMemo, type CSSProperties } from "react";
import type { TransitionKind } from "../data/scenes";
import { useStore } from "../state/store";
import { rng } from "../three/utils";
import { Ornament } from "./LoadingScreen";

const BALLOONS = ["#ff4d6d", "#ffb703", "#3a86ff", "#8338ec", "#06d6a0", "#ff70a6", "#fb5607"];

const TITLES = [
  "The Magical Village",
  "Something to celebrate...",
  "The Christmas Wonderland",
  "The Birthday Carnival",
  "A quiet moment",
  "The Grand Finale",
];

function Particles({ kind, seed }: { kind: TransitionKind; seed: number }) {
  const items = useMemo(() => {
    const r = rng(seed * 13 + 7);
    const count = kind === "balloons" ? 46 : kind === "clouds" ? 26 : 60;
    return Array.from({ length: count }, (_, i) => ({
      i,
      x: kind === "balloons" ? ((i * 37) % 100) + r() * 6 - 3 : r() * 100,
      y: r() * 100,
      s: r(),
      d: r() * 0.35,
    }));
  }, [kind, seed]);

  return (
    <>
      {items.map((p) => {
        if (kind === "balloons") {
          return (
            <span
              key={p.i}
              className="curtain-balloon"
              style={
                {
                  left: `${p.x - 8}%`,
                  width: `${11 + p.s * 9}vmax`,
                  "--c": BALLOONS[p.i % BALLOONS.length],
                  "--rest": `${-8 + p.y * 1.02}vh`,
                  animationDelay: `${p.d}s`,
                } as CSSProperties
              }
            />
          );
        }
        if (kind === "clouds") {
          const fromX = p.x < 50 ? -60 : 60;
          return (
            <span
              key={p.i}
              className="curtain-cloud"
              style={
                {
                  left: `${p.x}%`,
                  top: `${p.y}%`,
                  width: `${22 + p.s * 26}vmax`,
                  "--dx": `${fromX}vw`,
                  animationDelay: `${p.d * 0.5}s`,
                } as CSSProperties
              }
            />
          );
        }
        const size = kind === "snow" ? 5 + p.s * 18 : kind === "stars" ? 2 + p.s * 4 : 4 + p.s * 8;
        return (
          <span
            key={p.i}
            className={`curtain-dot curtain-dot-${kind}`}
            style={{ left: `${p.x}%`, top: `${p.y}%`, width: size, height: size, animationDelay: `${p.d}s` }}
          />
        );
      })}
    </>
  );
}

export function SceneTransition() {
  const curtain = useStore((s) => s.curtain);
  if (!curtain) return null;
  const { key, kind, phase, to } = curtain;
  return (
    <div key={key} className={`curtain curtain-${kind} ${phase}`} aria-hidden>
      <div className="veil" />
      <div className="curtain-particles">
        <Particles kind={kind} seed={key} />
      </div>
      {kind === "stars" && <span className="shooting-star" />}
      <div className="curtain-title">
        {kind === "ornament" && <Ornament className="ornament-swing mx-auto mb-3 h-28 w-20" />}
        <p className="font-display text-[11px] font-bold tracking-[0.4em] uppercase opacity-80">Chapter {to + 1}</p>
        <p className="font-serif mt-2 text-2xl font-semibold italic sm:text-4xl">{TITLES[to]}</p>
      </div>
    </div>
  );
}
