/** Scene 04 — the grand birthday carnival */
import { Environment, Lightformer } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { PointLight } from "three";
import { resolveAwait } from "../state/director";
import { useCue, useStore } from "../state/store";
import { BalloonField, scatterBalloons } from "../three/objects/Balloons";
import { BubbleText, type TextRow } from "../three/objects/BubbleText";
import { Cake } from "../three/objects/Cake";
import { Floater, Gift } from "../three/objects/Gifts";
import { ConfettiBurst, ConfettiRain, Sparkles } from "../three/objects/Particles";
import { FloatingShapes, PartyHat, Stars3D } from "../three/objects/Party";
import { SkyDome, Stars } from "../three/objects/Sky";
import { moveCamera, rig, shot } from "../three/rig";
import { arch, Bunting, Cannon, CircusTent, FerrisWheel, LightBeams, muzzle, Stage } from "./carnival/Props";
import { useViewportFit } from "./shared";

type V3 = [number, number, number];

/** A number that ticks every `ms` while active — drives repeated bursts */
function usePulse(active: number, ms: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setN(performance.now()), ms);
    return () => clearInterval(id);
  }, [active, ms]);
  return n;
}

function PartyLights({ celebrate }: { celebrate: number }) {
  const a = useRef<PointLight>(null);
  const b = useRef<PointLight>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const k = celebrate ? 1 : 0;
    if (a.current) a.current.intensity = 40 + k * (30 + Math.sin(t * 5) * 40);
    if (b.current) b.current.intensity = 40 + k * (30 + Math.sin(t * 5 + Math.PI) * 40);
  });
  return (
    <>
      <pointLight ref={a} position={[-6.5, 4.5, 4]} color="#ff3fd0" intensity={40} distance={20} />
      <pointLight ref={b} position={[6.5, 4.5, 4]} color="#2fd8ff" intensity={40} distance={20} />
    </>
  );
}

const CANNONS: { p: V3; aim: number }[] = [
  { p: [-7.4, 0, 3.2], aim: -0.55 },
  { p: [7.4, 0, 3.2], aim: 0.55 },
];

export default function BirthdayCarnival() {
  const birthday = useCue("birthday");
  const celebrate = useCue("celebrate");
  const wish = useCue("wish");
  const blow = useCue("blow");
  const waiting = useStore((s) => s.waiting);
  const low = useStore((s) => s.quality === "low");
  const size = useThree((s) => s.size);
  const zoom = size.width / size.height < 0.9 ? 0.84 : 1;
  const { portrait, width } = useViewportFit(18 * zoom);
  const pulse = usePulse(celebrate, 3200);

  useEffect(() => {
    shot([[-21, 11, 19], [0, 3, 0]], [[0, 5.8, 18], [0, 4, 0]], 6.2, "power2.inOut");
    rig.zoom = zoom;
  }, []);
  useEffect(() => {
    if (celebrate) {
      rig.shake = 0.45;
      moveCamera([0, 6.4, 20], [0, 4.3, 0], 2.2, "power2.out");
    }
  }, [celebrate]);
  useEffect(() => {
    if (wish) moveCamera([0, 6.3, 15.5], [0, 4.25, 0], 2.8);
  }, [wish]);
  useEffect(() => {
    if (blow) {
      const id = setTimeout(() => moveCamera([0, 6.6, 20.5], [0, 4.4, 0], 2.6), 900);
      return () => clearTimeout(id);
    }
  }, [blow]);

  const rows = useMemo<TextRow[]>(
    () =>
      portrait
        ? [
            { text: "IT'S YOUR", size: 1.3, y: 10.2 },
            { text: "BIRTHDAY!", size: 1.5, y: 8.3, delay: 0.3 },
          ]
        : [{ text: "IT'S YOUR BIRTHDAY!", size: 1.25, y: 7.75 }],
    [portrait],
  );
  const archItems = useMemo(() => arch(low ? 90 : 150), [low]);
  // floating balloons stay behind the headline
  const sideBalloons = useMemo(() => scatterBalloons(low ? 14 : 24, [-26, 0, -20], [26, 16, -7], 11.5, 33, undefined, 100), [low]);
  const released = useMemo(
    () =>
      scatterBalloons(low ? 24 : 44, [-18, -7, -12], [18, -2.5, -3], 0, 77).map((b) => ({
        ...b,
        p: [Math.abs(b.p[0]) < 5 ? b.p[0] + Math.sign(b.p[0] || 1) * 6 : b.p[0], b.p[1], b.p[2]] as V3,
      })),
    [low],
  );

  return (
    <group>
      <color attach="background" args={["#2a0b56"]} />
      <SkyDome top="#1c0750" middle="#a9308f" bottom="#ff9d6c" glowDir={[0, 0.05, -1]} glowColor="#ffb27a" glow={0.75} />
      <Stars count={500} minY={0.25} />

      <hemisphereLight args={["#ffd6f2", "#371569", 0.95]} />
      <directionalLight
        position={[9, 16, 12]}
        intensity={1.45}
        color="#fff1da"
        castShadow
        shadow-mapSize={low ? [1024, 1024] : [2048, 2048]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
      />
      <directionalLight position={[-12, 6, -8]} intensity={1.1} color="#63e2ff" />
      <PartyLights celebrate={celebrate} />
      <Environment resolution={128} frames={1}>
        <Lightformer intensity={2.4} color="#fff4e0" position={[0, 9, 6]} scale={[9, 3, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={1.8} color="#ff4fc3" position={[-9, 2, 2]} scale={[4, 8, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={1.8} color="#3fd0ff" position={[9, 2, 2]} scale={[4, 8, 1]} target={[0, 0, 0]} />
        <Lightformer form="ring" intensity={1.5} color="#ffd166" position={[0, 1, 10]} scale={3} target={[0, 0, 0]} />
      </Environment>

      <Stage />
      <Cake lit={!blow} party={celebrate} onBlow={waiting === "wish" ? () => resolveAwait("wish") : undefined} />

      <BalloonField items={archItems} strings={false} bob={0.1} />
      <BalloonField items={sideBalloons} />
      <BalloonField items={released} release={celebrate} />

      <FerrisWheel position={[-20, 9, -30]} />
      <CircusTent position={[19, -1, -26]} />
      <Bunting from={[-18, 13.4, -9]} to={[0, 13.8, -10]} sag={2} count={18} />
      <Bunting from={[0, 13.8, -10]} to={[18, 13.4, -9]} sag={2} count={18} />
      <LightBeams power={celebrate ? 1.6 : 0.8} />

      {[
        { p: [-5.6, 0, 2.4], s: 1.3, r: 0.4, c: 1 },
        { p: [-4.6, 0, 4.2], s: 0.8, r: -0.3, c: 0 },
        { p: [5.3, 0, 2.8], s: 1.1, r: -0.5, c: 4 },
        { p: [4.4, 0, 4.6], s: 0.65, r: 0.3, c: 2 },
        { p: [-6.8, 0, -0.6], s: 1.0, r: 0.9, c: 3 },
        { p: [6.6, 0, -0.9], s: 1.25, r: -0.8, c: 5 },
      ].map((g, i) => (
        <Gift key={i} position={g.p as V3} scale={g.s} rotation={g.r} style={g.c} />
      ))}
      {[
        { p: [-14, 5.5, -5], c: 0 },
        { p: [14, 5, -5], c: 2 },
        { p: [-13, 2.5, 3], c: 4 },
        { p: [13.5, 9, -6], c: 1 },
      ].map((g, i) => (
        <Floater key={i} position={g.p as V3} spin={0.6} bob={0.7} phase={i * 2}>
          <Gift position={[0, -0.5, 0]} style={g.c} scale={1.2} />
        </Floater>
      ))}
      {[
        { p: [-9, 9.4, -3], c: "#3a86ff" },
        { p: [9.4, 7.8, -2], c: "#ff4d6d" },
        { p: [-7.6, 2.6, 6], c: "#06d6a0" },
        { p: [8.4, 2.2, 5.6], c: "#8338ec" },
        { p: [14, 2, -4], c: "#fb5607" },
      ].map((h, i) => (
        <Floater key={i} position={h.p as V3} spin={0.9} bob={0.5} phase={i}>
          <PartyHat position={[0, 0, 0]} color={h.c} scale={0.95} />
        </Floater>
      ))}
      <Stars3D
        items={[
          { p: [-8, 12, -5], s: 0.7 },
          { p: [8.5, 11.6, -5], s: 0.55 },
          { p: [-14, 8, -6], s: 0.8 },
          { p: [15, 13, -8], s: 0.9 },
          { p: [-6.2, 6.8, -4], s: 0.4 },
          { p: [6.4, 7.4, -4], s: 0.45 },
        ]}
      />
      <FloatingShapes count={low ? 8 : 14} min={[-20, 1, -10]} max={[20, 14, 4]} clear={11} seed={61} />

      {CANNONS.map((c, i) => (
        <group key={i}>
          <Cannon position={c.p} aim={c.aim} />
          <ConfettiBurst trigger={celebrate} origin={muzzle(c.p, c.aim)} direction={[-c.aim * 14, 6, -2]} spread={7} lift={11} count={260} delay={i * 200} />
          <ConfettiBurst trigger={blow} origin={muzzle(c.p, c.aim)} direction={[-c.aim * 12, 8, -2]} spread={9} lift={12} count={260} delay={300 + i * 150} />
          <ConfettiBurst trigger={pulse} origin={muzzle(c.p, c.aim)} direction={[-c.aim * 9, 5, -1]} spread={6} lift={9} count={90} delay={i * 1500} />
        </group>
      ))}
      <ConfettiBurst trigger={blow} origin={[0, 7, 0]} spread={16} lift={8} count={420} />
      <ConfettiRain count={celebrate ? 320 : 90} origin={[0, -1, 1]} area={[30, 18, 14]} />

      <Sparkles count={low ? 50 : 120} position={[0, 6, -1]} scale={[24, 13, 10]} size={5} speed={0.5} color="#ffe29a" />
      {wish && !blow ? <Sparkles count={50} position={[0, 5.3, 0]} scale={[3.4, 2.6, 3.4]} size={8} speed={1.2} color="#fff3c0" /> : null}

      <BubbleText rows={rows} start={birthday} position={[0, 0, -1.4]} colors={["#ff2d55", "#ffc300", "#1ec8ff", "#2ee58a", "#b45cff"]} side="#3c096c" glow={0.16} maxWidth={width * 0.9} />
    </group>
  );
}
