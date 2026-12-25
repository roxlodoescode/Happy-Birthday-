/** Scene 01 — the magical Christmas village */
import { Environment, Lightformer } from "@react-three/drei";
import { useEffect } from "react";
import { useCue, useStore } from "../state/store";
import { ChristmasTree, PineForest } from "../three/objects/ChristmasTree";
import { Gift } from "../three/objects/Gifts";
import { Snow, Sparkles } from "../three/objects/Particles";
import { SantaSleigh } from "../three/objects/Sleigh";
import { SkyDome, Stars } from "../three/objects/Sky";
import { Hills, Houses, LampPosts, Snowman } from "../three/objects/Village";
import { forestSpots, Moon, SnowGround, VILLAGE_HOUSES } from "../three/objects/world";
import { moveCamera, shot } from "../three/rig";

const HILLS: [number, number, number, number, number][] = [
  [-34, -1, -46, 22, 11],
  [30, -1, -50, 26, 13],
  [-4, -2, -66, 32, 12],
  [-56, -1, -12, 18, 9],
  [56, -1, -18, 20, 10],
  [62, -1, 18, 18, 7],
  [-62, -1, 20, 18, 7],
];

const LAMPS: [number, number, number][] = [
  [-3.6, 0, 15],
  [3.6, 0, 8.5],
  [-3.6, 0, 2],
  [3.6, 0, -3.5],
];

export default function ChristmasEntrance() {
  const journey = useCue("journey");
  const sleigh = useCue("sleigh");
  const sparkle = useCue("sparkle");
  const low = useStore((s) => s.quality === "low");

  useEffect(() => {
    shot([[0, 19, 52], [0, 3, -10]], [[0, 6.6, 22], [0, 2.8, -10]], 15, "power1.inOut");
  }, []);

  useEffect(() => {
    if (journey) moveCamera([0, 5.4, 6], [0, 7.6, -10], 6.4, "power2.inOut");
  }, [journey]);

  return (
    <group>
      <color attach="background" args={["#0a0f30"]} />
      <fog attach="fog" args={["#1b1d52", 42, 120]} />
      <SkyDome top="#070b28" middle="#2a2a72" bottom="#3a3478" aurora={0.75} glowDir={[-0.42, 0.36, -0.83]} glowColor="#cfd8ff" glow={0.8} />
      <Stars count={low ? 600 : 1300} />
      <Moon position={[-31, 23, -62]} />

      <hemisphereLight args={["#93a6ff", "#2a2150", 0.85]} />
      <directionalLight
        position={[16, 28, 18]}
        intensity={1.15}
        color="#c5d2ff"
        castShadow
        shadow-mapSize={low ? [1024, 1024] : [2048, 2048]}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
        shadow-camera-far={90}
        shadow-bias={-0.0006}
        shadow-normalBias={0.04}
      />
      <pointLight position={[0, 4.5, -5]} color="#ffb45a" intensity={90} distance={22} />
      <pointLight position={[-6.5, 2.2, 9]} color="#ff9a52" intensity={18} distance={11} />
      <pointLight position={[6.8, 2.2, 7]} color="#ff9a52" intensity={18} distance={11} />

      <Environment resolution={128} frames={1}>
        <Lightformer form="circle" intensity={3} color="#dfe6ff" position={[6, 9, -6]} scale={3} target={[0, 0, 0]} />
        <Lightformer intensity={1.2} color="#ffb067" position={[0, 2, 9]} scale={[8, 3, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={0.8} color="#7d7bff" position={[-9, 3, 0]} scale={[6, 6, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={0.6} color="#ff6fae" position={[9, 2, 0]} scale={[5, 5, 1]} target={[0, 0, 0]} />
      </Environment>

      <SnowGround />
      <Hills items={HILLS} />
      <Houses houses={VILLAGE_HOUSES} />
      <PineForest spots={forestSpots(low ? 60 : 120)} />

      <ChristmasTree position={[0, 0, -10]} scale={1.4} lights={260} ornaments={110} snowy power={sparkle ? 1.7 : 1} />
      {[
        [-3.6, -7.2, 0.9, 0.3, 0],
        [-2.2, -6, 0.65, -0.4, 1],
        [3.4, -7, 1.05, 0.6, 2],
        [2, -5.9, 0.6, 0.2, 3],
        [4.4, -8.6, 0.75, -0.3, 4],
      ].map(([x, z, s, r, c], i) => (
        <Gift key={i} position={[x, 0, z]} scale={s} rotation={r} style={c} />
      ))}

      <LampPosts spots={LAMPS} />
      <Snowman position={[5.2, 0, 11.5]} rotation={-0.45} />

      <SantaSleigh start={sleigh} center={[0, 15.5, -20]} radius={[25, 9]} scale={1.05} speed={0.34} phase={0.25} />

      <Sparkles count={low ? 40 : 90} position={[0, 4, -2]} scale={[26, 9, 26]} size={3.2} speed={0.35} color="#ffe2a8" opacity={0.8} />
      {sparkle ? <Sparkles count={70} position={[0, 7, -10]} scale={[8, 12, 8]} size={7} speed={0.9} color="#fff1b8" /> : null}

      <Snow count={2600} area={[70, 28, 70]} position={[0, 0, 0]} size={0.13} speed={1.25} />
      <Snow count={110} area={[36, 18, 30]} position={[0, 0, 12]} size={0.5} speed={0.8} opacity={0.75} flakes />
    </group>
  );
}
