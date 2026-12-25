import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { cached, matrix, merge, paint, range, rng } from "../utils";
import { Glow, Instances, TwinkleLights } from "./Lights";

type V3 = [number, number, number];

const TIERS = [
  { y: 1.0, r: 2.9, h: 2.45 },
  { y: 2.15, r: 2.48, h: 2.25 },
  { y: 3.3, r: 2.05, h: 2.05 },
  { y: 4.4, r: 1.6, h: 1.85 },
  { y: 5.4, r: 1.16, h: 1.65 },
  { y: 6.3, r: 0.74, h: 1.45 },
];
export const TREE_HEIGHT = 7.75;

/** A cone with a wavy, scalloped skirt — reads as a soft "storybook" fir tier */
function tier(r: number, h: number, seed: number, dark: string, light: string) {
  const g = new ConeGeometry(r, h, 72, 7, true).toNonIndexed() as BufferGeometry;
  g.translate(0, h / 2, 0);
  const pos = g.getAttribute("position") as BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  const a = new Color(dark);
  const b = new Color(light);
  const c = new Color();
  const scallops = Math.max(7, Math.round(r * 5));
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = y / h;
    const ang = Math.atan2(z, x);
    const rad = Math.hypot(x, z);
    const sc = Math.pow(1 - t, 3) * (0.5 + 0.5 * Math.cos(ang * scallops + seed));
    const bump = (Math.sin(ang * 23 + t * 17 + seed) + Math.sin(ang * 41 - t * 29)) * 0.5;
    const nr = rad * (1 + 0.15 * sc) + bump * 0.05 * (1 - t);
    pos.setXYZ(i, Math.cos(ang) * nr, y - sc * h * 0.16, Math.sin(ang) * nr);
    c.copy(a).lerp(b, Math.min(1, sc * 0.9 + (1 - t) * 0.35 + bump * 0.12));
    c.toArray(col, i * 3);
  }
  g.setAttribute("color", new BufferAttribute(col, 3));
  g.deleteAttribute("uv");
  g.computeVertexNormals();
  return g;
}

function treeGeometry(snowy: boolean) {
  return cached(`tree:${snowy}`, () => {
    const parts: BufferGeometry[] = [];
    const trunk = paint(new CylinderGeometry(0.34, 0.46, 1.5, 12), "#5b3420");
    trunk.translate(0, 0.75, 0);
    parts.push(trunk);
    TIERS.forEach((t, i) => {
      const g = tier(t.r, t.h, i * 2.1, "#0b3d2a", "#2c9457");
      g.translate(0, t.y, 0);
      parts.push(g);
      if (snowy) {
        const s = tier(t.r * 0.56, t.h * 0.54, i * 2.1 + 1, "#cfdcff", "#ffffff");
        s.translate(0, t.y + t.h * 0.475, 0);
        parts.push(s);
      }
    });
    return merge(parts);
  });
}

export function radiusAt(y: number) {
  let r = 0;
  for (const t of TIERS) if (y >= t.y && y <= t.y + t.h) r = Math.max(r, t.r * (1 - (y - t.y) / t.h));
  return r;
}

function spiral(count: number, turns: number, phase: number, push: number, y0 = 1.25, y1 = 7.1): V3[] {
  return Array.from({ length: count }, (_, i) => {
    const s = i / (count - 1);
    // ease so lights stay evenly spaced as the tree narrows
    const e = 1 - Math.pow(1 - s, 1.35);
    const y = y0 + (y1 - y0) * e;
    const a = phase + e * turns * Math.PI * 2;
    const r = radiusAt(y) * 1.08 + push;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });
}

export function starShape(outer: number, inner: number) {
  const s = new Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 ? inner : outer;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return s;
}

export const starGeometry = () =>
  cached("star3d", () => {
    const g = new ExtrudeGeometry(starShape(1, 0.46), {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.08,
      bevelSegments: 4,
    });
    g.center();
    return g;
  });

const foliage = () =>
  cached("mat:foliage", () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: DoubleSide }));
const bauble = () =>
  cached("mat:bauble", () => new MeshStandardMaterial({ metalness: 0.78, roughness: 0.16, envMapIntensity: 1.5 }));
const tinsel = () =>
  cached("mat:tinsel", () => new MeshStandardMaterial({ color: "#ffd166", metalness: 0.9, roughness: 0.25, emissive: "#8a5a00", emissiveIntensity: 0.5 }));
const starMat = () =>
  cached("mat:treeStar", () => new MeshStandardMaterial({ color: "#ffd166", emissive: "#ffb21a", emissiveIntensity: 1.6, metalness: 0.4, roughness: 0.25 }));

const ORNAMENTS = ["#e63946", "#ffbe0b", "#3a86ff", "#ff70a6", "#f1faee", "#9d4edd", "#2ec4b6"];

interface TreeProps {
  position?: V3;
  scale?: number;
  lights?: number;
  ornaments?: number;
  star?: boolean;
  garland?: boolean;
  snowy?: boolean;
  lightColors?: string[];
  lightSize?: number;
  /** Raise to make the lights pulse brighter */
  power?: number;
}

export function ChristmasTree({
  position = [0, 0, 0],
  scale = 1,
  lights = 220,
  ornaments = 90,
  star = true,
  garland = true,
  snowy = false,
  lightColors,
  lightSize = 0.34,
  power = 1,
}: TreeProps) {
  const starRef = useRef<Mesh>(null);
  const bulbs = useMemo(() => spiral(lights, 7.5, 0.4, 0.04), [lights]);
  const baubles = useMemo(() => {
    const r = rng(ornaments + 5);
    const out: Matrix4[] = [];
    const total = TIERS.reduce((a, t) => a + t.r, 0);
    TIERS.forEach((t) => {
      const n = Math.round((ornaments * t.r) / total);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + r() * 0.8;
        const k = range(r, 0.05, 0.34);
        const rr = t.r * (1 - k) * 1.07;
        out.push(matrix([Math.cos(a) * rr, t.y + k * t.h - 0.12, Math.sin(a) * rr], [0, 0, 0], range(r, 0.75, 1.3)));
      }
    });
    return out;
  }, [ornaments]);
  const sphere = useMemo(() => cached("geo:bauble", () => new SphereGeometry(0.13, 18, 14)), []);
  const garlandGeo = useMemo(
    () =>
      cached("geo:garland", () => {
        const pts = spiral(160, 4.2, 2.6, 0.05, 1.5, 6.6).map((p, i) => new Vector3(p[0], p[1] + Math.sin(i * 0.8) * 0.09, p[2]));
        return new TubeGeometry(new CatmullRomCurve3(pts), 500, 0.045, 6);
      }),
    [],
  );

  useFrame(({ clock }) => {
    if (starRef.current) {
      const t = clock.elapsedTime;
      starRef.current.rotation.y = Math.sin(t * 0.8) * 0.5;
      starRef.current.scale.setScalar(0.62 + Math.sin(t * 2.2) * 0.03);
    }
  });

  return (
    <group position={position} scale={scale}>
      <mesh geometry={treeGeometry(snowy)} material={foliage()} castShadow receiveShadow />
      {ornaments > 0 && <Instances geometry={sphere} material={bauble()} transforms={baubles} colors={ORNAMENTS} castShadow />}
      {lights > 0 && <TwinkleLights points={bulbs} colors={lightColors} size={lightSize * scale} power={power} />}
      {garland && <mesh geometry={garlandGeo} material={tinsel()} />}
      {star && (
        <group position={[0, TREE_HEIGHT + 0.35, 0]}>
          <mesh ref={starRef} geometry={starGeometry()} material={starMat()} />
          <Glow position={[0, 0, 0]} color="#ffc94d" size={3.2} opacity={0.75} />
        </group>
      )}
    </group>
  );
}

/** Instanced snow-dusted pines for background scenery */
export function PineForest({ spots }: { spots: [number, number, number, number][] }) {
  const geometry = useMemo(
    () =>
      cached("geo:pine", () => {
        const parts: BufferGeometry[] = [];
        const trunk = paint(new CylinderGeometry(0.18, 0.24, 0.7, 7), "#4a2c1d");
        trunk.translate(0, 0.35, 0);
        parts.push(trunk);
        [
          [0.6, 1.35, 1.6],
          [1.45, 1.05, 1.4],
          [2.25, 0.72, 1.2],
        ].forEach(([y, r, h]) => {
          const body = paint(new ConeGeometry(r, h, 11), "#155239");
          body.translate(0, y + h / 2, 0);
          const cap = paint(new ConeGeometry(r * 0.55, h * 0.52, 11), "#e8eeff");
          cap.translate(0, y + h * 0.77, 0);
          parts.push(body, cap);
        });
        return merge(parts);
      }),
    [],
  );
  const material = useMemo(() => cached("mat:pine", () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })), []);
  const transforms = useMemo(() => spots.map(([x, y, z, s]) => matrix([x, y, z], [0, x * 1.7, 0], s)), [spots]);
  return <Instances geometry={geometry} material={material} transforms={transforms} />;
}
