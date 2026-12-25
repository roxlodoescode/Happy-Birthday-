/** Scene 06 — the Christmas × Birthday finale */
import { Environment, Lightformer } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { useCue, useStore } from "../state/store";
import { BalloonField, scatterBalloons } from "../three/objects/Balloons";
import { BubbleText, type TextRow } from "../three/objects/BubbleText";
import { Cake } from "../three/objects/Cake";
import { ChristmasTree, PineForest } from "../three/objects/ChristmasTree";
import { Fireworks, TextBurst } from "../three/objects/Fireworks";
import { Gift } from "../three/objects/Gifts";
import { Stars3D } from "../three/objects/Party";
import { StringLights, TwinkleLights } from "../three/objects/Lights";
import { ConfettiBurst, ConfettiRain, Snow, Sparkles } from "../three/objects/Particles";
import { SantaSleigh } from "../three/objects/Sleigh";
import { SkyDome, Stars } from "../three/objects/Sky";
import { Hills, Houses, LampPosts, Snowman } from "../three/objects/Village";
import { forestSpots, Moon, SnowGround, VILLAGE_HOUSES } from "../three/objects/world";
import { rig, shot } from "../three/rig";
import { useViewportFit } from "./shared";

const FLOATING_STARS = [
  { p: [-27, 21, -16] as [number, number, number], s: 1.3 },
  { p: [28, 24, -18] as [number, number, number], s: 1.1 },
  { p: [-32, 34, -30] as [number, number, number], s: 1.5 },
  { p: [31, 36, -32] as [number, number, number], s: 1.2 },
  { p: [-20, 9, -20] as [number, number, number], s: 0.8 },
  { p: [21, 8, -22] as [number, number, number], s: 0.9 },
];

const STAGE_LIGHTS: [number, number, number][] = Array.from({ length: 36 }, (_, i) => {
  const a = (i / 36) * Math.PI * 2;
  return [Math.cos(a) * 3.3, 0.55, Math.sin(a) * 3.3];
});

const HILLS: [number, number, number, number, number][] = [
  [-38, -1, -50, 24, 11],
  [34, -1, -54, 26, 13],
  [-2, -2, -72, 34, 12],
  [-60, -1, -16, 20, 10],
  [60, -1, -22, 22, 11],
  [66, -1, 20, 18, 8],
  [-66, -1, 24, 18, 8],
];

export default function GrandFinale() {
  const titles = useCue("titles");
  const grand = useCue("grand");
  const low = useStore((s) => s.quality === "low");
  const size = useThree((s) => s.size);
  const zoom = size.width / size.height < 0.9 ? 0.8 : 1;
  const { portrait, width } = useViewportFit(52 * zoom);
  const [born] = useState(() => performance.now() / 1000);

  useEffect(() => {
    // on phones look a little higher so the lettering gets the sky
    shot([[0, 12.5, 8], [0, 12.2, -10]], [[0, 14.4, 43], [0, portrait ? 15.4 : 11.6, -10]], 13, "power2.inOut");
    rig.zoom = zoom;
  }, []);
  useEffect(() => {
    if (grand) rig.shake = 0.6;
  }, [grand]);

  const birthdayRows = useMemo<TextRow[]>(
    () =>
      portrait
        ? [
            { text: "HAPPY", size: 4.5, y: 34.5 },
            { text: "BIRTHDAY,", size: 3.9, y: 29.7, delay: 0.3 },
            { text: "BRO!", size: 5.6, y: 24.1, delay: 0.7 },
          ]
        : [{ text: "HAPPY BIRTHDAY, BRO!", size: 3.05, y: 22.6 }],
    [portrait],
  );
  const christmasRows = useMemo<TextRow[]>(
    () =>
      portrait
        ? [
            { text: "MERRY", size: 3.1, y: 18.8 },
            { text: "CHRISTMAS!", size: 2.8, y: 15.4, delay: 0.25 },
          ]
        : [{ text: "MERRY CHRISTMAS!", size: 2.25, y: 18.15 }],
    [portrait],
  );
  // behind the lettering everywhere; in front of it only off to the sides
  const balloons = useMemo(
    () => [
      ...scatterBalloons(low ? 18 : 32, [-36, -4, -38], [36, 30, -12], 0, 55),
      ...scatterBalloons(low ? 6 : 10, [-30, -4, -2], [30, 26, 12], portrait ? 12 : 21, 91, undefined, 1000),
    ],
    [low, portrait],
  );
  const fireworkArea = useMemo(
    () => ({
      x: (portrait ? [-14, 14] : [-34, 34]) as [number, number],
      y: (portrait ? [28, 50] : [19, 35]) as [number, number],
      z: [-46, -24] as [number, number],
    }),
    [portrait],
  );

  return (
    <group>
      <color attach="background" args={["#060a22"]} />
      <fog attach="fog" args={["#171a48", 55, 150]} />
      <SkyDome top="#04071c" middle="#1f2363" bottom="#35326f" aurora={0.9} glowDir={[-0.4, 0.5, -0.76]} glowColor="#cbd6ff" glow={0.65} />
      <Stars count={low ? 800 : 1600} />
      <Moon position={[-36, 34, -70]} />

      <hemisphereLight args={["#93a6ff", "#2b2152", 0.9]} />
      <directionalLight
        position={[-18, 30, 22]}
        intensity={1.1}
        color="#c9d5ff"
        castShadow
        shadow-mapSize={low ? [1024, 1024] : [2048, 2048]}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-camera-far={100}
        shadow-bias={-0.0006}
        shadow-normalBias={0.04}
      />
      <pointLight position={[0, 5, -3]} color="#ffb45a" intensity={110} distance={26} />
      <pointLight position={[0, 8, 9]} color="#ffd7a0" intensity={45} distance={18} />
      <pointLight position={[-9, 3, 9]} color="#ff6fae" intensity={25} distance={14} />
      <pointLight position={[9, 3, 9]} color="#58c8ff" intensity={25} distance={14} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="circle" intensity={2.6} color="#e2e9ff" position={[-6, 9, 4]} scale={3} target={[0, 0, 0]} />
        <Lightformer intensity={1.4} color="#ffb067" position={[0, 2, 9]} scale={[9, 3, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={1} color="#ff6fae" position={[-9, 3, 0]} scale={[5, 6, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={1} color="#58c8ff" position={[9, 3, 0]} scale={[5, 6, 1]} target={[0, 0, 0]} />
      </Environment>

      <Stars3D items={FLOATING_STARS} />
      <SnowGround path={false} />
      <Hills items={HILLS} />
      <Houses houses={VILLAGE_HOUSES} />
      <PineForest spots={forestSpots(low ? 60 : 130, 31)} />
      <LampPosts
        spots={[
          [-6, 0, 12],
          [6, 0, 12],
          [-6.5, 0, -4],
          [6.5, 0, -4],
        ]}
      />
      <Snowman position={[7.4, 0, 6]} rotation={-0.6} />
      <Snowman position={[-8, 0, 4]} rotation={0.6} scale={0.75} />

      <ChristmasTree position={[0, 0, -10]} scale={1.6} lights={low ? 240 : 340} ornaments={130} snowy lightSize={0.32} power={grand ? 1.8 : 1.15} />
      {[
        [-4.8, -5.4, 1.3, 0.4, 0],
        [-3, -4.4, 0.85, -0.3, 1],
        [4.6, -5.2, 1.5, -0.5, 2],
        [2.7, -4.2, 0.8, 0.3, 3],
        [-6.2, -8, 1.1, 0.8, 4],
        [6.4, -8.4, 1.0, -0.2, 5],
      ].map(([x, z, s, r, c], i) => (
        <Gift key={i} position={[x, 0, z]} scale={s} rotation={r} style={c} />
      ))}
      {/* a little stage so the cake stands proud above the snow */}
      <group position={[0, 0, 3.5]}>
        <mesh position={[0, 0.5, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[3.1, 3.4, 1, 48]} />
          <meshStandardMaterial color="#8338ec" roughness={0.45} />
        </mesh>
        <mesh position={[0, 1, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[3.1, 0.12, 10, 80]} />
          <meshStandardMaterial color="#ffd166" metalness={0.6} roughness={0.25} emissive="#a86b00" emissiveIntensity={0.6} />
        </mesh>
        <TwinkleLights points={STAGE_LIGHTS} size={0.55} speed={3.2} />
        <Cake position={[0, 1.02, 0]} scale={0.8} party={titles} />
      </group>
      {[-1, 1].map((s) => (
        <StringLights key={s} from={[0, 13.5, -9]} to={[s * 19, 6, 2]} sag={2.2} count={34} size={0.55} />
      ))}

      <BalloonField items={balloons} rise={0.9} riseRange={[-6, 40]} />
      <SantaSleigh start={born + 4} center={[0, 17, -30]} radius={[36, 12]} scale={1.3} speed={0.3} phase={0} />

      <Fireworks active={titles > 0} area={fireworkArea} every={grand ? [0.18, 0.45] : [0.5, 1.15]} radius={8} />
      <TextBurst trigger={grand} text="BRO!" position={[0, portrait ? 45 : 32.5, -18]} width={portrait ? 20 : 24} />

      <BubbleText rows={birthdayRows} start={titles} position={[0, 0, -6]} colors={["#ff4d6d", "#ffd166", "#4cc9f0", "#ff70a6", "#80ed99", "#c77dff"]} side="#3c096c" glow={0.22} stagger={0.08} maxWidth={width * 0.9} drop={1.5} />
      <BubbleText rows={christmasRows} start={titles ? titles + 1.8 : 0} position={[0, 0, -6]} colors={["#ff3b4e", "#22d46f"]} side="#ffd166" glow={0.2} maxWidth={width * 0.82} drop={-1.5} />

      <ConfettiBurst trigger={titles} origin={[-10, 1, 8]} direction={[6, 14, -2]} count={300} spread={10} lift={12} size={0.3} />
      <ConfettiBurst trigger={titles} origin={[10, 1, 8]} direction={[-6, 14, -2]} count={300} spread={10} lift={12} size={0.3} delay={200} />
      <ConfettiBurst trigger={grand} origin={[0, 14, -4]} count={600} spread={30} lift={14} size={0.34} />
      <ConfettiRain count={220} origin={[0, -2, 6]} area={[50, 34, 24]} size={0.24} />

      <Sparkles count={low ? 50 : 130} position={[0, 10, -2]} scale={[40, 20, 20]} size={5} speed={0.35} color="#ffe2a8" />
      <Snow count={2800} area={[90, 40, 80]} position={[0, 0, 0]} size={0.15} speed={1.2} />
      <Snow count={90} area={[40, 26, 26]} position={[0, 0, 18]} size={0.55} speed={0.8} opacity={0.7} flakes />
    </group>
  );
}
