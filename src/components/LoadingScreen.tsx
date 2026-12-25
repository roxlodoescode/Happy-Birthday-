import { useEffect, useMemo, useState } from "react";
import { rng } from "../three/utils";

export function Ornament({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 170" className={className} aria-hidden>
      <defs>
        <radialGradient id="ball" cx="38%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#ffb3c1" />
          <stop offset="35%" stopColor="#ff4d6d" />
          <stop offset="100%" stopColor="#7a0c25" />
        </radialGradient>
        <linearGradient id="gold" x1="0" x2="1">
          <stop offset="0%" stopColor="#b8841f" />
          <stop offset="45%" stopColor="#ffe29a" />
          <stop offset="100%" stopColor="#c8962c" />
        </linearGradient>
        <clipPath id="ballClip">
          <circle cx="60" cy="110" r="50" />
        </clipPath>
      </defs>
      <path d="M60 0 V46" stroke="#e9d8a6" strokeWidth="1.5" />
      <circle cx="60" cy="47" r="7" fill="none" stroke="url(#gold)" strokeWidth="3" />
      <rect x="46" y="51" width="28" height="14" rx="3" fill="url(#gold)" />
      <circle cx="60" cy="110" r="50" fill="url(#ball)" />
      <g clipPath="url(#ballClip)" fill="none">
        <path d="M0 98 Q60 118 120 98" stroke="url(#gold)" strokeWidth="5" />
        <path d="M0 128 Q60 148 120 128" stroke="url(#gold)" strokeWidth="5" />
        <path d="M6 113 l10 -8 10 11 10 -10 10 11 10 -10 10 11 10 -11 10 11 10 -12 12 10" stroke="#fff3d6" strokeWidth="2.5" />
      </g>
      <ellipse cx="41" cy="88" rx="11" ry="17" fill="#fff" opacity="0.45" transform="rotate(35 41 88)" />
    </svg>
  );
}

export function CssSnow({ count = 40 }: { count?: number }) {
  const flakes = useMemo(() => {
    const r = rng(count);
    return Array.from({ length: count }, () => ({
      left: r() * 100,
      size: 2 + r() * 5,
      delay: -r() * 12,
      duration: 7 + r() * 9,
      opacity: 0.35 + r() * 0.6,
    }));
  }, [count]);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {flakes.map((f, i) => (
        <span
          key={i}
          className="css-flake"
          style={{ left: `${f.left}%`, width: f.size, height: f.size, animationDelay: `${f.delay}s`, animationDuration: `${f.duration}s`, opacity: f.opacity }}
        />
      ))}
    </div>
  );
}

export function LoadingScreen({ progress, done }: { progress: number; done: boolean }) {
  const [shown, setShown] = useState(0);
  const [gone, setGone] = useState(false);

  // glide the number towards the real progress (never past it)
  useEffect(() => {
    const id = setInterval(() => setShown((s) => (s < progress ? Math.min(progress, s + Math.max(0.6, (progress - s) * 0.14)) : s)), 30);
    return () => clearInterval(id);
  }, [progress]);

  const finished = done && shown >= 99.5;
  useEffect(() => {
    if (!finished) return;
    const id = setTimeout(() => setGone(true), 1300);
    return () => clearTimeout(id);
  }, [finished]);

  if (gone) return null;
  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_35%,#2b2a6b_0%,#121644_45%,#060820_100%)] px-6 transition-all duration-1000 ${
        finished ? "pointer-events-none scale-105 opacity-0" : "opacity-100"
      }`}
      role="status"
      aria-live="polite"
    >
      <CssSnow count={46} />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-[radial-gradient(60%_100%_at_20%_100%,#dfe7ff_0%,#dfe7ff_40%,transparent_41%),radial-gradient(55%_80%_at_75%_100%,#c9d5ff_0%,#c9d5ff_45%,transparent_46%)] opacity-25" />
      <div className="ornament-swing relative">
        <div className="absolute inset-0 top-12 rounded-full bg-rose/40 blur-3xl" />
        <Ornament className="relative h-44 w-32 drop-shadow-2xl" />
      </div>
      <p className="font-serif mt-8 text-center text-xl italic text-cream sm:text-2xl">Preparing a little surprise...</p>
      <div className="mt-6 h-1.5 w-64 overflow-hidden rounded-full bg-white/10 sm:w-80">
        <div
          className="h-full rounded-full bg-gradient-to-r from-rose via-gold to-emerald-300 shadow-[0_0_14px_#ffd166]"
          style={{ width: `${shown}%` }}
        />
      </div>
      <p className="font-display mt-3 text-sm tracking-[0.35em] text-gold/80">{Math.floor(shown)}%</p>
    </div>
  );
}
