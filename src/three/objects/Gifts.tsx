import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { BoxGeometry, Group, MeshStandardMaterial, SphereGeometry, TorusGeometry } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { cached, merge, paint, place } from "../utils";

type V3 = [number, number, number];

export const GIFT_STYLES: [string, string][] = [
  ["#e63946", "#ffd166"],
  ["#3a86ff", "#ffffff"],
  ["#2a9d8f", "#ff70a6"],
  ["#ff70a6", "#fff3b0"],
  ["#8338ec", "#80ed99"],
  ["#ffbe0b", "#d62828"],
  ["#f1faee", "#e63946"],
];

export function giftGeometry(box: string, ribbon: string) {
  return cached(`geo:gift:${box}:${ribbon}`, () =>
    merge([
      paint(place(new RoundedBoxGeometry(1, 0.82, 1, 2, 0.05), [0, 0.41, 0]), box),
      paint(place(new RoundedBoxGeometry(1.1, 0.22, 1.1, 2, 0.04), [0, 0.88, 0]), box),
      paint(place(new BoxGeometry(0.18, 0.84, 1.03), [0, 0.42, 0]), ribbon),
      paint(place(new BoxGeometry(1.03, 0.84, 0.18), [0, 0.42, 0]), ribbon),
      paint(place(new BoxGeometry(0.19, 0.235, 1.12), [0, 0.885, 0]), ribbon),
      paint(place(new BoxGeometry(1.12, 0.235, 0.19), [0, 0.885, 0]), ribbon),
      paint(place(new TorusGeometry(0.17, 0.065, 8, 20), [-0.17, 1.11, 0], [0, 0.3, 0.6]), ribbon),
      paint(place(new TorusGeometry(0.17, 0.065, 8, 20), [0.17, 1.11, 0], [0, -0.3, -0.6]), ribbon),
      paint(place(new SphereGeometry(0.1, 10, 8), [0, 1.04, 0]), ribbon),
    ]),
  );
}

export const giftMaterial = () =>
  cached("mat:gift", () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.12 }));

export function Gift({ position, scale = 1, rotation = 0, style = 0 }: { position: V3; scale?: number | V3; rotation?: number; style?: number }) {
  const [box, ribbon] = GIFT_STYLES[style % GIFT_STYLES.length];
  return (
    <mesh
      geometry={giftGeometry(box, ribbon)}
      material={giftMaterial()}
      position={position}
      scale={scale}
      rotation={[0, rotation, 0]}
      castShadow
      receiveShadow
    />
  );
}

/** Gently tumbling, bobbing object */
export function Floater({ position, spin = 0.4, bob = 0.35, phase = 0, children }: { position: V3; spin?: number; bob?: number; phase?: number; children: React.ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.elapsedTime + phase * 7;
    g.position.y = position[1] + Math.sin(t * 0.8) * bob;
    g.rotation.y = t * spin;
    g.rotation.x = Math.sin(t * 0.5) * 0.25;
    g.rotation.z = Math.cos(t * 0.4) * 0.2;
  });
  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  );
}
