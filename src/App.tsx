import { useEffect, useState } from "react";
import { audio } from "./audio/AudioEngine";
import { EnterButton, ReplayPrompt, WishButton } from "./components/Actions";
import { DialogueSystem } from "./components/DialogueSystem";
import { ErrorBoundary, Fallback } from "./components/Fallback";
import { LoadingScreen } from "./components/LoadingScreen";
import { MessageCard } from "./components/MessageCard";
import { MusicControls } from "./components/MusicControls";
import { SceneNav } from "./components/SceneNav";
import { SceneTransition } from "./components/SceneTransition";
import { GREETINGS } from "./data/messages";
import { MUSIC } from "./data/music";
import { SCENES } from "./data/scenes";
import { goTo, playScript, whenStageReady } from "./state/director";
import { urlParam, useStore } from "./state/store";
import { Experience } from "./three/Experience";
import { cn } from "./utils/cn";

function hasWebGL2() {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

const CRITICAL_AUDIO = [
  "music:entrance",
  "amb:wind",
  "sfx:bells",
  "sfx:chime",
  "sfx:whoosh",
  "sfx:sparkle",
  "sfx:pop",
  "sfx:confetti",
  "music:reveal",
];
const LATER_AUDIO = [
  "music:wonderland",
  "amb:fire",
  "sfx:horn",
  "sfx:blow",
  "sfx:tada",
  "music:carnival",
  "music:message",
  "sfx:firework",
  "music:finale",
];

/** Skip synthesising tracks that are replaced by custom files */
const needed = (keys: string[]) =>
  keys.filter((k) => !(k.startsWith("music:") && MUSIC[k.slice(6) as keyof typeof MUSIC]?.src));

/** Prepare everything needed for the first two scenes, reporting real progress */
async function boot(report: (p: number) => void) {
  const part = { fonts: 0, audio: 0, stage: 0 };
  const update = () => report(part.fonts * 12 + part.audio * 58 + part.stage * 30);
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const fonts = Promise.race([
    Promise.all(
      ["500 16px Fredoka", "700 32px Fredoka", "400 16px Nunito", "700 16px Nunito", "400 16px Fraunces", "italic 400 16px Fraunces"].map((f) =>
        document.fonts.load(f),
      ),
    ),
    sleep(6000),
  ])
    .catch(() => undefined)
    .then(() => {
      part.fonts = 1;
      update();
    });

  const critical = needed(CRITICAL_AUDIO);
  const sounds = Promise.race([
    audio.prepare(critical, (done, total) => {
      part.audio = done / total;
      update();
    }),
    sleep(30000),
  ]).then(() => {
    part.audio = 1;
    update();
  });

  const stage = whenStageReady(0, 25000).then(() => {
    part.stage = 1;
    update();
  });

  await Promise.all([fonts, sounds, stage]);
}

function Experiential({ onContextLost }: { onContextLost: () => void }) {
  const [progress, setProgress] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const reduced = useStore((s) => s.reducedMotion);
  const entered = useStore((s) => s.entered);
  const scene = useStore((s) => s.scene);

  useEffect(() => {
    let cancelled = false;
    void boot((p) => !cancelled && setProgress((v) => Math.max(v, p))).then(() => {
      if (cancelled) return;
      setProgress(100);
      setLoaded(true);
      // let the loading screen fade before the story starts
      setTimeout(() => {
        if (cancelled) return;
        useStore.setState({ phase: "experience" });
        const jump = Number(urlParam("scene"));
        if (jump >= 1 && jump <= SCENES.length) {
          useStore.setState({ entered: true });
          if (jump === 1) void playScript(0);
          else void goTo(jump - 1);
        } else void playScript(0);
        void audio.prepare(needed(LATER_AUDIO));
      }, 700);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className={cn("fixed inset-0 overflow-hidden bg-night", reduced && "reduce-motion")}>
      <h1 className="sr-only">
        {GREETINGS.birthday} {GREETINGS.christmas}
      </h1>
      <div className="absolute inset-0">
        <Experience onContextLost={onContextLost} />
      </div>

      <div className="pointer-events-none absolute inset-0 z-10">
        <div className="absolute inset-x-0 top-0 flex flex-col-reverse items-end gap-2 p-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:flex-row sm:items-start sm:justify-between sm:p-5 short:p-2">
          <div className="self-center sm:self-start">
            <SceneNav />
          </div>
          <MusicControls />
        </div>

        {!entered && loaded && scene === 0 && (
          <p className="title-in absolute inset-x-0 top-[13%] px-4 text-center font-display text-[11px] font-bold tracking-[0.42em] text-gold uppercase [text-shadow:0_2px_14px_#000] sm:top-8 sm:text-sm short:inset-x-auto short:top-6 short:left-2 short:text-left short:text-[10px]">
            A Christmas × Birthday Adventure
          </p>
        )}

        <MessageCard />

        <div className={cn(
            "absolute inset-x-0 bottom-0 flex flex-col items-center gap-4 px-3 pb-[max(1.1rem,env(safe-area-inset-bottom))] short:gap-2 short:pb-2",
            scene === 5 ? "sm:pb-4" : "sm:pb-8",
          )}>
          <DialogueSystem />
          <EnterButton />
          <WishButton />
          <ReplayPrompt />
        </div>
      </div>

      <SceneTransition />
      <LoadingScreen progress={progress} done={loaded} />
    </div>
  );
}

export default function App() {
  const [supported] = useState(hasWebGL2);
  const [lost, setLost] = useState(false);
  if (!supported || lost) return <Fallback />;
  return (
    <ErrorBoundary>
      <Experiential onContextLost={() => setLost(true)} />
    </ErrorBoundary>
  );
}
