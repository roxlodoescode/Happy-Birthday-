import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { lazy, Suspense, useEffect, useState } from "react";
import { HalfFloatType, WebGLRenderTarget } from "three";
import { markStageReady } from "../state/director";
import { useStore } from "../state/store";
import { CameraRig } from "./CameraRig";

const SCENE_VIEWS = [
  lazy(() => import("../scenes/ChristmasEntrance")),
  lazy(() => import("../scenes/BirthdayReveal")),
  lazy(() => import("../scenes/ChristmasWonderland")),
  lazy(() => import("../scenes/BirthdayCarnival")),
  lazy(() => import("../scenes/PersonalMessage")),
  lazy(() => import("../scenes/GrandFinale")),
];

/** bloom intensity · threshold · vignette darkness for each scene */
const LOOK: [number, number, number][] = [
  [0.85, 0.9, 0.6],
  [0.55, 1.02, 0.38],
  [0.6, 0.98, 0.55],
  [0.65, 1.0, 0.45],
  [0.6, 1.0, 0.42],
  [0.95, 0.9, 0.55],
];

/** Pre-compiles the new scene's shaders, then tells the director it may reveal */
function StageReady({ runId }: { runId: number }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    let alive = true;
    const finish = () => requestAnimationFrame(() => requestAnimationFrame(() => alive && markStageReady(runId)));
    const timer = setTimeout(() => {
      try {
        const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
        gl.setRenderTarget(target);
        const compiling = gl.compileAsync(scene, camera);
        gl.setRenderTarget(null);
        void compiling.then(finish, finish).finally(() => target.dispose());
      } catch {
        gl.setRenderTarget(null);
        finish();
      }
    }, 50);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [runId, gl, scene, camera]);
  return null;
}

function Effects({ index }: { index: number }) {
  const high = useStore((s) => s.quality === "high");
  const [bloom, threshold, vignette] = LOOK[index];
  return (
    <EffectComposer multisampling={high ? 4 : 0} enableNormalPass={false}>
      <Bloom mipmapBlur intensity={bloom} luminanceThreshold={threshold} luminanceSmoothing={0.2} radius={0.68} levels={high ? 8 : 6} />
      <Vignette offset={0.24} darkness={vignette} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
    </EffectComposer>
  );
}

export function Experience({ onContextLost }: { onContextLost: () => void }) {
  const scene = useStore((s) => s.scene);
  const runId = useStore((s) => s.runId);
  const quality = useStore((s) => s.quality);
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio || 1, quality === "high" ? 1.75 : 1.4));
  const View = SCENE_VIEWS[scene];

  return (
    <Canvas
      shadows="percentage"
      dpr={dpr}
      camera={{ fov: 42, near: 0.2, far: 800, position: [0, 19, 52] }}
      gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          onContextLost();
        });
      }}
    >
      <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(0.85, d - 0.35))} />
      <CameraRig />
      <Suspense fallback={null}>
        <View key={runId} />
        <StageReady key={`ready-${runId}`} runId={runId} />
      </Suspense>
      <Effects index={scene} />
    </Canvas>
  );
}
