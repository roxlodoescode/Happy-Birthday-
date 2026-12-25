import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type ReactNode } from "react";
import {
  BufferGeometry,
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  TorusKnotGeometry,
  OctahedronGeometry,
} from "three";
import { cached, clamp01, easeOutBack, merge, paint, pick, place, range, rng } from "../utils";
import { starGeometry } from "./ChristmasTree";
import { Floater } from "./Gifts";
import { Glow } from "./Lights";

type V3 = [number, number, number];

/** Springs children into view when a cue fires */
export function PopIn({ start, delay = 0, position, children, scale = 1 }: { start: number; delay?: number; position?: V3; children: ReactNode; scale?: number }) {
  const ref = useRef<Group>(null);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const age = start ? performance.now() / 1000 - start - delay : -1;
    g.visible = age > 0;
    if (age > 0) g.scale.setScalar(Math.max(0.001, easeOutBack(clamp01(age / 0.9))) * scale);
  });
  return (
    <group ref={ref} position={position} visible={false}>
      {children}
    </group>
  );
}

const candy = (color: string) =>
  cached(`mat:candy:${color}`, () => new MeshStandardMaterial({ color, roughness: 0.22, metalness: 0.15, envMapIntensity: 1.2 }));

export const goldStar = () =>
  cached("mat:goldStar", () => new MeshStandardMaterial({ color: "#ffd166", metalness: 0.65, roughness: 0.2, emissive: "#b86e00", emissiveIntensity: 0.55 }));

export function Stars3D({ items }: { items: { p: V3; s: number }[] }) {
  return (
    <>
      {items.map((it, i) => (
        <Floater key={i} position={it.p} spin={0.6 + (i % 3) * 0.3} bob={0.4} phase={i}>
          <mesh geometry={starGeometry()} material={goldStar()} scale={it.s} />
        </Floater>
      ))}
    </>
  );
}

const SHAPES = () =>
  cached("geo:shapes", (): BufferGeometry[] => [
    new TorusGeometry(0.6, 0.24, 18, 40),
    new TorusKnotGeometry(0.45, 0.16, 90, 14),
    new IcosahedronGeometry(0.65, 0),
    new ConeGeometry(0.55, 1, 24),
    new CapsuleGeometry(0.3, 0.7, 8, 18),
    new OctahedronGeometry(0.7, 0),
    new SphereGeometry(0.5, 24, 18),
  ]);

const PASTELS = ["#ff8fab", "#a0c4ff", "#caffbf", "#ffd6a5", "#bdb2ff", "#9bf6ff", "#ffc6ff"];

export function FloatingShapes({ count = 18, min, max, clear = 8, seed = 4 }: { count?: number; min: V3; max: V3; clear?: number; seed?: number }) {
  const items = useMemo(() => {
    const r = rng(seed);
    const out: { p: V3; g: number; c: string; s: number }[] = [];
    let guard = 0;
    while (out.length < count && guard++ < 500) {
      const p: V3 = [range(r, min[0], max[0]), range(r, min[1], max[1]), range(r, min[2], max[2])];
      if (Math.abs(p[0]) < clear && Math.abs(p[1] - 1) < clear * 0.8) continue;
      out.push({ p, g: out.length % 7, c: pick(r, PASTELS), s: range(r, 0.55, 1.1) });
    }
    return out;
  }, [count, seed]);
  return (
    <>
      {items.map((it, i) => (
        <Floater key={i} position={it.p} spin={0.3 + (i % 4) * 0.15} bob={0.5} phase={i * 1.3}>
          <mesh geometry={SHAPES()[it.g]} material={candy(it.c)} scale={it.s} />
        </Floater>
      ))}
    </>
  );
}

export function PartyHat({ position, color = "#8338ec", scale = 1 }: { position: V3; color?: string; scale?: number }) {
  const geo = useMemo(
    () =>
      cached(`geo:hat:${color}`, () =>
        merge([
          paint(new ConeGeometry(0.55, 1.3, 32), color),
          ...[-0.3, 0.05, 0.35].map((y) => paint(place(new TorusGeometry(0.55 * ((0.65 - y) / 1.3) + 0.01, 0.035, 8, 32), [0, y, 0], [Math.PI / 2, 0, 0]), "#ffd166")),
          paint(place(new SphereGeometry(0.16, 12, 10), [0, 0.7, 0]), "#ffffff"),
        ]),
      ),
    [color],
  );
  const mat = cached("mat:hat", () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }));
  return <mesh geometry={geo} material={mat} position={position} scale={scale} />;
}

/** A 3D stand-in for 🎂 */
export function Cupcake({ position, scale = 1 }: { position?: V3; scale?: number }) {
  const geo = useMemo(
    () =>
      cached("geo:cupcake", () => {
        const wrapper = new CylinderGeometry(0.82, 0.6, 0.9, 48, 1);
        const pos = wrapper.getAttribute("position");
        for (let i = 0; i < pos.count; i++) {
          const a = Math.atan2(pos.getZ(i), pos.getX(i));
          const k = 1 + 0.05 * Math.cos(a * 24);
          pos.setXYZ(i, pos.getX(i) * k, pos.getY(i), pos.getZ(i) * k);
        }
        wrapper.computeVertexNormals();
        return merge([
          paint(wrapper, "#3a86ff"),
          paint(place(new TorusGeometry(0.62, 0.27, 14, 36), [0, 0.55, 0], [Math.PI / 2, 0, 0]), "#ff8fab"),
          paint(place(new TorusGeometry(0.4, 0.25, 14, 30), [0, 0.86, 0], [Math.PI / 2, 0, 0]), "#ffb3c6"),
          paint(place(new TorusGeometry(0.19, 0.2, 14, 24), [0, 1.12, 0], [Math.PI / 2, 0, 0]), "#ff8fab"),
          paint(place(new SphereGeometry(0.22, 16, 12), [0, 1.3, 0]), "#ffb3c6"),
          paint(place(new CylinderGeometry(0.07, 0.07, 0.55, 12), [0, 1.68, 0]), "#ffd166"),
          ...Array.from({ length: 14 }, (_, i) => {
            const a = i * 2.4;
            const r = 0.45 + (i % 3) * 0.13;
            return paint(
              place(new CapsuleGeometry(0.028, 0.09, 2, 6), [Math.cos(a) * r, 0.84 - (i % 3) * 0.1, Math.sin(a) * r], [i, i * 2, 0]),
              ["#ffffff", "#ffd166", "#4cc9f0", "#80ed99"][i % 4],
            );
          }),
        ]);
      }),
    [],
  );
  const mat = cached("mat:cupcake", () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }));
  return (
    <group position={position} scale={scale}>
      <mesh geometry={geo} material={mat} castShadow />
      <mesh position={[0, 2.08, 0]} scale={[0.09, 0.17, 0.09]}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshBasicMaterial color={[3.2, 1.8, 0.4]} toneMapped={false} />
      </mesh>
      <Glow position={[0, 2.1, 0]} color="#ffae3d" size={1.3} opacity={0.8} />
    </group>
  );
}
