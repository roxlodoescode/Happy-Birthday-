/** Shared winter-village layout used by the opening scene and the finale */
import { useMemo } from "react";
import { BufferAttribute, MeshStandardMaterial, PlaneGeometry } from "three";
import { cached, rng } from "../utils";
import type { HouseSpec } from "./Village";

export const VILLAGE_HOUSES: HouseSpec[] = [
  { x: -8.6, z: 9, rot: 0.72, w: 3.2, h: 2.3, d: 2.8, color: "#e5637a", roof: "#53247d" },
  { x: 9, z: 7, rot: -0.72, w: 3.2, h: 2.4, d: 2.8, color: "#3fa9b8", roof: "#93232a" },
  { x: -12.6, z: -1, rot: 0.95, w: 3, h: 2.6, d: 2.6, color: "#f19a50", roof: "#294494" },
  { x: 12, z: -2.5, rot: -0.95, w: 3.3, h: 2.4, d: 2.8, color: "#9573dd", roof: "#17603a" },
  { x: -8.4, z: -13.5, rot: 0.45, w: 3.6, h: 2.9, d: 3, color: "#5fb266", roof: "#a62f3e" },
  { x: 8.8, z: -14.5, rot: -0.45, w: 3.4, h: 2.7, d: 3, color: "#f7c557", roof: "#6d22ad" },
  { x: -17.5, z: 7, rot: 0.6, w: 3, h: 2.2, d: 2.6, color: "#4f9ddb", roof: "#66283f" },
  { x: 17, z: 3.5, rot: -0.6, w: 3, h: 2.2, d: 2.6, color: "#ee7774", roof: "#1f3f4c" },
  { x: -3.8, z: -22, rot: 0.12, w: 3.1, h: 2.5, d: 2.6, color: "#f2a49d", roof: "#372f7e" },
  { x: 5.6, z: -23, rot: -0.15, w: 3, h: 2.3, d: 2.6, color: "#7fbfdb", roof: "#ab3f41" },
];

export function forestSpots(count: number, seed = 12): [number, number, number, number][] {
  const r = rng(seed);
  const out: [number, number, number, number][] = [];
  let guard = 0;
  while (out.length < count && guard++ < count * 40) {
    const a = r() * Math.PI * 2;
    const d = 19 + Math.pow(r(), 0.8) * 34;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d - 8;
    if (z > 4 && Math.abs(x) < 16) continue;
    if (z > 30) continue;
    if (VILLAGE_HOUSES.some((h) => Math.hypot(h.x - x, h.z - z) < 3.8)) continue;
    out.push([x, groundHeight(x, z) - 0.15, z, 0.75 + r() * 0.9]);
  }
  return out;
}

export function groundHeight(x: number, z: number) {
  const d = Math.hypot(x, z + 8);
  const k = Math.min(1, Math.max(0, (d - 23) / 18));
  const smooth = k * k * (3 - 2 * k);
  return smooth * (Math.sin(x * 0.11) * Math.cos(z * 0.13) * 1.7 + Math.sin(x * 0.29 + z * 0.19) * 0.55 + 0.6);
}

export function SnowGround({ color = "#c3cffa", path = true }: { color?: string; path?: boolean }) {
  const geo = useMemo(
    () =>
      cached("geo:snowGround", () => {
        const g = new PlaneGeometry(240, 240, 150, 150);
        g.rotateX(-Math.PI / 2);
        const pos = g.getAttribute("position") as BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const z = pos.getZ(i);
          pos.setY(i, groundHeight(x, z) + Math.sin(x * 1.7) * Math.cos(z * 1.3) * 0.03);
        }
        g.computeVertexNormals();
        return g;
      }),
    [],
  );
  const mat = useMemo(() => cached(`mat:snow:${color}`, () => new MeshStandardMaterial({ color, roughness: 0.94 })), [color]);
  const pathGeo = useMemo(
    () =>
      cached("geo:path", () => {
        const g = new PlaneGeometry(4.2, 52, 1, 60);
        g.rotateX(-Math.PI / 2);
        const pos = g.getAttribute("position") as BufferAttribute;
        for (let i = 0; i < pos.count; i++) pos.setX(i, pos.getX(i) * (1 + Math.sin(pos.getZ(i) * 0.6) * 0.08) + Math.sin(pos.getZ(i) * 0.18) * 0.7);
        g.translate(0, 0.045, 19);
        return g;
      }),
    [],
  );
  return (
    <group>
      <mesh geometry={geo} material={mat} receiveShadow />
      {path && (
        <mesh geometry={pathGeo} receiveShadow>
          <meshStandardMaterial color="#8f9bd8" roughness={0.9} />
        </mesh>
      )}
    </group>
  );
}

export function Moon({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh>
        <sphereGeometry args={[3, 32, 24]} />
        <meshBasicMaterial color={[1.55, 1.45, 1.22]} toneMapped={false} fog={false} />
      </mesh>
      {[
        [-0.9, 0.7, 0.62],
        [0.8, -0.3, 0.45],
        [-0.2, -1.1, 0.32],
        [1.1, 1.1, 0.28],
      ].map(([x, y, s], i) => (
        <mesh key={i} position={[x, y, 2.75]} scale={[s, s, 0.12]}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshBasicMaterial color={[1.25, 1.18, 1.05]} toneMapped={false} fog={false} />
        </mesh>
      ))}
    </group>
  );
}
