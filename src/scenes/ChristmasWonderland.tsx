/** Scene 03 — a cozy Christmas living room */
import { Environment, Lightformer } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { useCue, useStore } from "../state/store";
import { useViewportFit } from "./shared";
import { BubbleText, type TextRow } from "../three/objects/BubbleText";
import { ChristmasTree, PineForest, starGeometry } from "../three/objects/ChristmasTree";
import { Gift } from "../three/objects/Gifts";
import { Glow, StringLights } from "../three/objects/Lights";
import { Snow, Sparkles } from "../three/objects/Particles";
import { goldStar, PopIn } from "../three/objects/Party";
import { SantaSleigh } from "../three/objects/Sleigh";
import { SkyDome, Stars } from "../three/objects/Sky";
import { Moon } from "../three/objects/world";
import { rig, shot } from "../three/rig";
import { Armchair, Fireplace, Facade, RoomShell, SideTable, ToyTrain } from "./wonderland/Furniture";
import { PointLight, Group, MeshStandardMaterial } from "three";
import { cached } from "../three/utils";

const GIFTS: [number, number, number, number, number][] = [
  [-7.6, -3.4, 1.15, 0.4, 0],
  [-6.2, -2.4, 0.75, -0.3, 1],
  [-3.3, -2.5, 1.0, 0.2, 2],
  [-2.0, -3.6, 0.7, 0.8, 3],
  [-7.9, -1.9, 0.6, 0.1, 4],
  [-4.9, -1.9, 0.55, -0.6, 5],
  [-1.2, -5.2, 0.9, 0.3, 6],
];

function Fireside({ x }: { x: number }) {
  const light = useRef<PointLight>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (light.current) light.current.intensity = 48 + Math.sin(t * 11) * 6 + Math.sin(t * 23) * 4 + Math.sin(t * 5.3) * 5;
  });
  return <pointLight ref={light} position={[x, 1.5, -7.4]} color="#ff7a2e" intensity={48} distance={18} />;
}

function Hanging({ position, kind }: { position: [number, number, number]; kind: number }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.rotation.z = Math.sin(clock.elapsedTime * 0.9 + position[0]) * 0.06;
      ref.current.rotation.y = clock.elapsedTime * 0.4 + kind;
    }
  });
  const length = 12.2 - position[1];
  const colors = ["#e63946", "#ffbe0b", "#3a86ff", "#ff70a6", "#2ec4b6"];
  const mat = cached(`mat:hang:${kind % 5}`, () => new MeshStandardMaterial({ color: colors[kind % 5], metalness: 0.75, roughness: 0.18 }));
  return (
    <group ref={ref} position={[position[0], 12.2, position[2]]}>
      <mesh position={[0, -length / 2, 0]}>
        <cylinderGeometry args={[0.008, 0.008, length, 4]} />
        <meshBasicMaterial color="#c9b48a" />
      </mesh>
      {kind % 3 === 0 ? (
        <mesh geometry={starGeometry()} material={goldStar()} position={[0, -length, 0]} scale={0.4} />
      ) : (
        <mesh material={mat} position={[0, -length, 0]}>
          <sphereGeometry args={[0.34, 24, 18]} />
        </mesh>
      )}
    </group>
  );
}

export default function ChristmasWonderland() {
  const title = useCue("title");
  const santa = useCue("santa");
  const low = useStore((s) => s.quality === "low");
  const size = useThree((s) => s.size);
  const zoom = size.width / size.height < 0.9 ? 0.86 : 1;
  const { portrait, width } = useViewportFit(14.8 * zoom);
  // on phones, gather the tree and fireplace towards the middle
  const tree = useMemo<[number, number, number]>(() => [portrait ? -3 : -4.7, 0, -5.4], [portrait]);
  const fireX = portrait ? 3.4 : 4.4;
  const camera = useThree((s) => s.camera);
  const facade = useRef<Group>(null);
  const born = useRef(0);

  useEffect(() => {
    shot([[0, 3.6, 31], [0, 3.8, 0]], [[0, 4.8, 13.8], [0, 4.45, -4]], 5.4, "power2.inOut");
    rig.zoom = zoom;
  }, []);

  useFrame(({ clock }) => {
    if (!born.current) born.current = clock.elapsedTime;
    if (facade.current) facade.current.visible = camera.position.z > 18.5 && clock.elapsedTime - born.current < 5.5;
  });

  const rows = useMemo<TextRow[]>(
    () =>
      portrait
        ? [
            { text: "MERRY", size: 1.3, y: 10.9 },
            { text: "CHRISTMAS,", size: 1.12, y: 9.3, delay: 0.3 },
            { text: "BRO!", size: 1.55, y: 7.45, delay: 0.65, colors: ["#ff4d5e"] },
          ]
        : [
            { text: "MERRY CHRISTMAS,", size: 0.84, y: 8.6 },
            { text: "BRO!", size: 1.15, y: 7.15, delay: 0.65, colors: ["#ff4d5e", "#2fbf71"] },
          ],
    [portrait],
  );

  return (
    <group>
      <color attach="background" args={["#070b24"]} />
      {/* the world outside the windows */}
      <SkyDome top="#060a26" middle="#27336f" bottom="#1b2050" aurora={0.6} glowDir={[0.02, 0.18, -1]} glowColor="#b9c6ff" glow={0.55} />
      <Stars count={500} />
      <Moon position={[-7, 19, -55]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.2, -35]}>
        <planeGeometry args={[140, 50]} />
        <meshStandardMaterial color="#aab8f0" roughness={1} />
      </mesh>
      <PineForest
        spots={[
          [-13, 0, -17, 1.4],
          [-8, 0, -22, 2],
          [-2.6, 0, -16, 1.1],
          [1.2, 0, -24, 1.7],
          [3, 0, -14, 0.9],
          [9, 0, -18, 1.5],
          [13.5, 0, -15, 1.2],
          [17, 0, -24, 2.2],
          [-18, 0, -26, 2.3],
        ]}
      />
      <Snow count={700} area={[40, 16, 12]} position={[0, 0, -16.5]} size={0.14} speed={1} />
      <SantaSleigh start={santa} center={[0, 7.2, -26]} radius={[22, 5]} scale={1.25} speed={0.55} phase={0.35} />

      <hemisphereLight args={["#ffe2c4", "#6a3040", 1.35]} />
      <ambientLight intensity={0.25} color="#ffd2a8" />
      <directionalLight
        position={[7, 11, 11]}
        intensity={1.55}
        color="#ffdcb4"
        castShadow
        shadow-mapSize={low ? [1024, 1024] : [2048, 2048]}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-6}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
      />
      <pointLight position={[-4.6, 4, -1.8]} color="#ffbb70" intensity={34} distance={13} />
      <pointLight position={[0, 9, 3]} color="#fff2dc" intensity={22} distance={18} />
      <pointLight position={[9, 6, -1]} color="#ffc48a" intensity={28} distance={14} />
      {!low && <pointLight position={[-11, 6, 0]} color="#ffb98a" intensity={26} distance={14} />}
      <Fireside x={fireX} />

      <Environment resolution={128} frames={1}>
        <Lightformer intensity={2} color="#ffcf9a" position={[0, 7, 6]} scale={[10, 3, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={1.4} color="#ff8a3d" position={[7, 1, -6]} scale={[3, 3, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={1} color="#7fa2ff" position={[-8, 4, -6]} scale={[4, 5, 1]} target={[0, 0, 0]} />
        <Lightformer form="circle" intensity={2} color="#ffffff" position={[-5, 6, 8]} scale={2} target={[0, 0, 0]} />
      </Environment>

      <RoomShell />
      <group ref={facade}>
        <Facade />
      </group>

      <ChristmasTree position={tree} scale={1.04} lights={low ? 220 : 320} ornaments={120} lightSize={0.3} power={title ? 1.25 : 1} />
      {GIFTS.map(([x, z, s, r, c], i) => (
        <Gift key={i} position={[x + tree[0] + 4.7, 0, z]} scale={s} rotation={r} style={c} />
      ))}
      <PopIn start={santa} delay={0.8} position={[-0.3, 0, -1.6]}>
        <Gift position={[0, 0, 0]} scale={1.25} rotation={0.4} style={5} />
        <Glow position={[0, 1, 0]} color="#ffd166" size={4} opacity={0.5} />
        <Sparkles count={40} scale={[2.4, 2.6, 2.4]} position={[0, 1.4, 0]} size={5} color="#fff1b0" speed={0.8} />
      </PopIn>

      <ToyTrain center={tree} radius={3.95} />
      <Fireplace position={[fireX, 0, -9.2]} />
      <Armchair position={[9.1, 0, -4.6]} rotation={-0.6} />
      <SideTable position={[7.1, 0, -2]} />

      <StringLights from={[-14, 11.1, -9.1]} to={[-5, 11.1, -9.1]} sag={1.1} count={30} />
      <StringLights from={[-5, 11.1, -9.1]} to={[5, 11.1, -9.1]} sag={1.2} count={32} />
      <StringLights from={[5, 11.1, -9.1]} to={[14, 11.1, -9.1]} sag={1.1} count={30} />
      {[
        [-9.4, 9.2, -3],
        [-7.6, 10.2, 1],
        [7.2, 9.4, -2],
        [9.4, 10.2, 1.5],
        [2.8, 10.6, -5.5],
        [11.5, 8.6, -5],
        [-11.6, 8.4, -5.4],
      ].map((p, i) => (
        <Hanging key={i} position={p as [number, number, number]} kind={i} />
      ))}

      <Sparkles count={low ? 30 : 70} scale={[22, 9, 12]} position={[0, 5, -2]} size={2.6} speed={0.25} color="#ffe6b0" opacity={0.7} />

      <BubbleText rows={rows} start={title} position={[0, 0, -1.2]} colors={["#e5383b", "#2fbf71", "#ffb703"]} side="#fff0c2" glow={0.22} maxWidth={width * 0.9} />
    </group>
  );
}
