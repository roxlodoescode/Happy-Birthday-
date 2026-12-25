/** Scene 02 — a fantasy sky and the big reveal */
import { Environment, Lightformer } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { PointLight } from "three";
import { useCue, useStore } from "../state/store";
import { BalloonField, scatterBalloons } from "../three/objects/Balloons";
import { BubbleText, type TextRow } from "../three/objects/BubbleText";
import { ChristmasTree } from "../three/objects/ChristmasTree";
import { Clouds, type CloudSpec } from "../three/objects/Clouds";
import { Floater, Gift } from "../three/objects/Gifts";
import { ConfettiBurst, ConfettiRain, Sparkles } from "../three/objects/Particles";
import { Cupcake, FloatingShapes, PopIn, Stars3D } from "../three/objects/Party";
import { SkyDome, Stars } from "../three/objects/Sky";
import { moveCamera, rig, shot, viewAt } from "../three/rig";

const CLOUDS: CloudSpec[] = [
  { p: [-17, -9.5, -8], s: 2.3 },
  { p: [16, -10, -5], s: 2.7 },
  { p: [0, -12.5, -6], s: 3.2 },
  { p: [-15, 10, -28], s: 1.9 },
  { p: [16, 11, -30], s: 2.1 },
  { p: [-28, 0, -36], s: 3.2 },
  { p: [30, -2, -34], s: 3 },
  { p: [-11, -10, 16], s: 1.5 },
  { p: [12, -11, 24], s: 1.6 },
  { p: [-17, 7, 30], s: 1.3 },
  { p: [18, 9, 36], s: 1.2 },
];

const STARS = [
  { p: [-11, 7.5, -6] as [number, number, number], s: 0.8 },
  { p: [12, 6.8, -4] as [number, number, number], s: 0.65 },
  { p: [-13.5, -2, -2] as [number, number, number], s: 0.55 },
  { p: [13.8, -1.2, -3] as [number, number, number], s: 0.9 },
  { p: [-7, -6.8, 5] as [number, number, number], s: 0.5 },
  { p: [7.6, 8.6, -10] as [number, number, number], s: 0.55 },
  { p: [-9, 5, 22] as [number, number, number], s: 0.6 },
  { p: [9.5, -4, 28] as [number, number, number], s: 0.7 },
  { p: [5.5, 6, 34] as [number, number, number], s: 0.45 },
  { p: [-6, -3.5, 30] as [number, number, number], s: 0.5 },
];

function FlashLight({ cue }: { cue: number }) {
  const ref = useRef<PointLight>(null);
  useFrame(() => {
    if (!ref.current) return;
    const age = cue ? performance.now() / 1000 - cue : 99;
    ref.current.intensity = age < 2 ? 260 * Math.exp(-age * 2.4) : 12;
  });
  return <pointLight ref={ref} position={[0, 0, 6]} color="#fff0c8" intensity={12} distance={40} />;
}

export default function BirthdayReveal() {
  const happy = useCue("happy");
  const bro = useCue("bro");
  const two = useCue("two");
  const burst = useCue("burst");
  const low = useStore((s) => s.quality === "low");
  const size = useThree((s) => s.size);
  const aspect = size.width / size.height;
  const portrait = aspect < 0.9;
  const view = viewAt(17.5, aspect);

  useEffect(() => {
    shot([[2, 4, 54], [0, 1, 0]], [[0, 0.8, 17.5], [0, 0.8, 0]], 4.8, "power3.inOut");
  }, []);
  useEffect(() => {
    if (two) moveCamera([0, 0, 19], [0, 0, 0], 2.6);
  }, [two]);
  useEffect(() => {
    if (bro) rig.shake = 0.28;
  }, [bro]);
  useEffect(() => {
    if (burst) rig.shake = 0.35;
  }, [burst]);

  const happyRows = useMemo<TextRow[]>(
    () =>
      portrait
        ? [
            { text: "HAPPY", size: 2.6, y: 5.6 },
            { text: "BIRTHDAY", size: 2.2, y: 2.65, delay: 0.35 },
          ]
        : [{ text: "HAPPY BIRTHDAY", size: 2.55, y: 3.45 }],
    [portrait],
  );
  const broRows = useMemo<TextRow[]>(
    () => [{ text: "BROOOOO!", size: portrait ? 2.6 : 3.8, y: portrait ? -0.5 : -0.35, colors: ["#ffb000", "#ff4f8b", "#19b5e8", "#2fd175", "#a259ff"] }],
    [portrait],
  );

  const balloons = useMemo(() => scatterBalloons(low ? 22 : 38, [-22, -12, -16], [22, 16, 34], 10, 21, undefined, 1000), [low]);

  return (
    <group>
      <color attach="background" args={["#4a2f94"]} />
      <SkyDome top="#2d2380" middle="#d9609f" bottom="#ffc48c" glowDir={[0.18, 0.08, -1]} glowColor="#ffdcae" glow={0.9} />
      <Stars count={300} minY={0.35} size={1.8} />

      <hemisphereLight args={["#ffe6f4", "#5b3da8", 1.15]} />
      <directionalLight position={[9, 14, 14]} intensity={1.55} color="#fff1dd" />
      <directionalLight position={[-14, 3, -4]} intensity={1.3} color="#72d6ff" />
      <FlashLight cue={bro || burst} />
      <Environment resolution={128} frames={1}>
        <Lightformer intensity={2.6} color="#ffffff" position={[0, 8, 6]} scale={[10, 3, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={1.6} color="#ff6fae" position={[-9, 0, 3]} scale={[4, 8, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={1.6} color="#58c8ff" position={[9, 0, 3]} scale={[4, 8, 1]} target={[0, 0, 0]} />
        <Lightformer form="ring" intensity={1.4} color="#ffd166" position={[0, -6, 8]} scale={5} target={[0, 0, 0]} />
      </Environment>

      <Clouds items={CLOUDS} light="#fff1f6" shade="#b98ae0" rim="#ffd29c" />
      <BalloonField items={balloons} rise={0.55} riseRange={[-14, 18]} />
      <Stars3D items={STARS} />
      <FloatingShapes count={low ? 12 : 20} min={[-18, -9, -10]} max={[18, 11, 30]} clear={9.5} seed={9} />
      {[
        { p: [-12, 3, 4], c: 0 },
        { p: [11.5, -5.5, 3], c: 1 },
        { p: [-10, -6, -4], c: 3 },
        { p: [13, 4, -8], c: 4 },
        { p: [-8, 2, 25], c: 5 },
        { p: [8, 3, 31], c: 2 },
      ].map((g, i) => (
        <Floater key={i} position={g.p as [number, number, number]} spin={0.5} bob={0.6} phase={i}>
          <Gift position={[0, -0.5, 0]} style={g.c} scale={1.15} />
        </Floater>
      ))}

      <BubbleText rows={happyRows} start={happy} colors={["#ff2d55", "#ffb000", "#1f7aff", "#8a2be2", "#00c48c", "#ff5400"]} side="#3c096c" glow={0.14} maxWidth={view.width * 0.93} />
      <BubbleText rows={broRows} start={bro} side="#3c096c" glow={0.2} stagger={0.09} drop={-2.4} maxWidth={view.width * 0.9} />

      {/* two reasons to celebrate */}
      <PopIn start={two} position={[portrait ? -2.3 : -5.4, portrait ? -6.4 : -6.2, 1]}>
        <ChristmasTree scale={0.44} lights={80} ornaments={40} garland={false} lightSize={0.6} />
      </PopIn>
      <PopIn start={two} delay={0.35} position={[portrait ? 2.3 : 5.4, portrait ? -5.0 : -4.6, 1]}>
        <Cupcake scale={1.5} />
      </PopIn>
      <PopIn start={bro} delay={1} position={[0, portrait ? -3.8 : -4.25, 0.5]}>
        {!two && <Cupcake position={[0, -0.6, 0]} scale={0.85} />}
      </PopIn>

      {happy ? (
        <Sparkles count={low ? 45 : 90} position={[0, 2.4, 1.6]} scale={[view.width * 0.85, portrait ? 9 : 6.5, 1.5]} size={6.5} speed={0.7} color="#fff6c8" />
      ) : null}

      <ConfettiRain count={260} origin={[0, -13, 4]} area={[36, 27, 18]} />
      <ConfettiBurst trigger={bro} origin={[portrait ? -4 : -9, -6, 3]} direction={[5, 6, 0]} count={260} />
      <ConfettiBurst trigger={bro} origin={[portrait ? 4 : 9, -6, 3]} direction={[-5, 6, 0]} count={260} delay={140} />
      <ConfettiBurst trigger={burst} origin={[0, -2, 3]} count={520} spread={20} lift={13} />
      <Sparkles count={low ? 50 : 110} scale={[26, 16, 10]} size={5} speed={0.4} color="#fff3c4" />
    </group>
  );
}
