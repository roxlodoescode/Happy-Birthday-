import { useState, type ReactNode } from "react";
import { audio } from "../audio/AudioEngine";
import { replay } from "../state/director";
import { useStore } from "../state/store";
import { cn } from "../utils/cn";

const Icon = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);

export function setVolume(v: number) {
  const safeVolume = Math.max(0.25, Math.min(1, v));
  useStore.setState({ volume: safeVolume, muted: false, soundOn: true });
  audio.setMuted(false);
  audio.setVolume(safeVolume);
}

function RoundButton({ label, onClick, children, active }: { label: string; onClick: () => void; children: ReactNode; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "flex h-10 w-10 items-center justify-center rounded-full text-white/90 transition hover:bg-white/15 active:scale-90",
        active && "bg-white/20 text-gold",
      )}
    >
      {children}
    </button>
  );
}

function Slider({ value, className }: { value: number; className?: string }) {
  return (
    <input
      type="range"
      min={0.25}
      max={1}
      step={0.01}
      value={value}
      onChange={(e) => setVolume(Number(e.target.value))}
      aria-label="Volume"
      className={cn("volume", className)}
      style={{ backgroundSize: `${value * 100}% 100%` }}
    />
  );
}

export function MusicControls() {
  const volume = useStore((s) => s.volume);
  const reduced = useStore((s) => s.reducedMotion);
  const [open, setOpen] = useState(false);

  return (
    <div className="pointer-events-auto relative">
      <div className="glass flex items-center gap-0.5 rounded-full p-1">
        <span className="flex h-10 w-10 items-center justify-center text-white/90" aria-label="Music is always on" title="Music is on">
          <Icon><path d="M11 5 6 9H2v6h4l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" /></Icon>
        </span>
        <Slider value={volume} className="mx-1 hidden w-24 md:block" />
        <RoundButton label="Replay experience" onClick={replay}>
          <Icon>
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </Icon>
        </RoundButton>
        <RoundButton label="Settings" onClick={() => setOpen((o) => !o)} active={open}>
          <Icon>
            <path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h12M20 18h0" />
            <circle cx="16" cy="6" r="2" />
            <circle cx="8" cy="12" r="2" />
            <circle cx="18" cy="18" r="2" />
          </Icon>
        </RoundButton>
      </div>
      {open && (
        <div className="glass rise-in absolute top-full right-0 mt-2 w-60 rounded-2xl p-4 text-sm font-bold text-white/90">
          <label className="mb-1 block text-[11px] tracking-[0.2em] text-white/60 uppercase">Volume</label>
          <Slider value={volume} className="w-full" />
          <button
            type="button"
            role="switch"
            aria-checked={reduced}
            onClick={() => useStore.setState({ reducedMotion: !reduced })}
            className="mt-3 flex w-full items-center justify-between gap-3 rounded-xl py-2 text-left"
          >
            <span>Reduced motion</span>
            <span className={cn("relative h-6 w-11 rounded-full transition", reduced ? "bg-emerald-400" : "bg-white/20")}>
              <span className={cn("absolute top-1 h-4 w-4 rounded-full bg-white transition-all", reduced ? "left-6" : "left-1")} />
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
