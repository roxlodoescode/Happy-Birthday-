import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { BufferAttribute, BufferGeometry, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial } from "three";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { FontLoader, type FontData } from "three/examples/jsm/loaders/FontLoader.js";
import fontData from "../../assets/fonts/fredoka-bold.json";
import { useStore } from "../../state/store";
import { cached, clamp01, easeOutBack, easeOutCubic } from "../utils";

type V3 = [number, number, number];

const data = fontData as unknown as FontData & { glyphs: Record<string, { ha: number }>; resolution: number };
export const font3D = () => cached("font:fredoka", () => new FontLoader().parse(data));

function advance(ch: string, size: number) {
  const g = data.glyphs[ch] ?? data.glyphs["?"];
  return (g.ha * size) / data.resolution;
}

/** Degenerate bevel triangles yield zero normals → NaN → black bloom blocks */
export function sanitizeNormals(g: BufferGeometry) {
  const n = g.getAttribute("normal");
  for (let i = 0; i < n.count; i++) {
    const len = Math.hypot(n.getX(i), n.getY(i), n.getZ(i));
    if (!(len > 1e-4)) n.setXYZ(i, 0, 0, 1);
  }
}

function glyph(ch: string, size: number) {
  return cached(`glyph:${ch}:${size}`, () => {
    const g = new TextGeometry(ch, {
      font: font3D(),
      size,
      depth: size * 0.22,
      curveSegments: 5,
      bevelEnabled: true,
      bevelThickness: size * 0.11,
      bevelSize: size * 0.035,
      bevelSegments: 3,
    });
    g.computeBoundingBox();
    const bb = g.boundingBox!;
    const cx = (bb.min.x + bb.max.x) / 2;
    const cy = (bb.min.y + bb.max.y) / 2;
    g.translate(-cx, -cy, -(bb.min.z + bb.max.z) / 2);
    sanitizeNormals(g);
    // soft top-to-bottom shading gradient
    const pos = g.getAttribute("position");
    const colors = new Float32Array(pos.count * 3);
    const h = bb.max.y - bb.min.y || 1;
    for (let i = 0; i < pos.count; i++) {
      const t = clamp01(pos.getY(i) / h + 0.5);
      const v = 0.62 + 0.55 * t;
      colors.set([v, v, v], i * 3);
    }
    g.setAttribute("color", new BufferAttribute(colors, 3));
    return { geometry: g as BufferGeometry, cx, cy };
  });
}

const faceMaterial = (color: string, glow: number) =>
  cached(
    `mat:letter:${color}:${glow}`,
    () =>
      new MeshPhysicalMaterial({
        color,
        vertexColors: true,
        roughness: 0.24,
        metalness: 0.05,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        emissive: color,
        emissiveIntensity: glow,
      }),
  );

const sideMaterial = (color: string) =>
  cached(
    `mat:letterSide:${color}`,
    () => new MeshStandardMaterial({ color, metalness: 0.55, roughness: 0.22, emissive: color, emissiveIntensity: 0.18 }),
  );

export interface TextRow {
  text: string;
  size: number;
  y: number;
  colors?: string[];
  /** extra delay (s) for this row */
  delay?: number;
}

interface Props {
  rows: TextRow[];
  /** cue timestamp (s); letters stay hidden while 0 */
  start: number;
  colors?: string[];
  side?: string;
  glow?: number;
  stagger?: number;
  position?: V3;
  maxWidth?: number;
  drop?: number;
}

export function BubbleText({ rows, start, colors = ["#ff4d6d"], side = "#ffd166", glow = 0.2, stagger = 0.07, position = [0, 0, 0], maxWidth, drop = 2.2 }: Props) {
  const reduced = useStore((s) => s.reducedMotion);
  const layout = useMemo(() => {
    let index = 0;
    return rows.map((row) => {
      const tracking = row.size * 0.06;
      let cursor = 0;
      let color = 0;
      const palette = row.colors ?? colors;
      const letters: { geometry: BufferGeometry; x: number; y: number; color: string; i: number }[] = [];
      for (const ch of row.text) {
        if (ch === " ") {
          cursor += advance(" ", row.size) * 1.15;
          continue;
        }
        const g = glyph(ch, row.size);
        letters.push({ geometry: g.geometry, x: cursor + g.cx, y: g.cy - row.size * 0.36, color: palette[color++ % palette.length], i: index++ });
        cursor += advance(ch, row.size) + tracking;
      }
      const width = cursor - tracking;
      letters.forEach((l) => (l.x -= width / 2));
      return { row, letters, width };
    });
  }, [rows, colors]);

  const refs = useRef<(Mesh | null)[]>([]);
  const group = useRef<Group>(null);

  useFrame(() => {
    const now = performance.now() / 1000;
    let n = 0;
    for (const { row, letters } of layout) {
      for (const l of letters) {
        const mesh = refs.current[n++];
        if (!mesh) continue;
        const age = start ? now - start - l.i * stagger - (row.delay ?? 0) : -1;
        mesh.visible = age > 0;
        if (age <= 0) continue;
        const p = clamp01(age / 1.05);
        const bob = p >= 1 && !reduced;
        if (reduced) {
          mesh.scale.setScalar(0.85 + 0.15 * easeOutCubic(p));
          mesh.position.set(l.x, l.y, 0);
          continue;
        }
        mesh.scale.setScalar(Math.max(0.001, easeOutBack(p)));
        const fall = 1 - easeOutCubic(p);
        mesh.position.set(l.x, l.y + fall * row.size * drop + (bob ? Math.sin(now * 1.9 + l.i * 0.55) * row.size * 0.035 : 0), fall * row.size);
        mesh.rotation.set(fall * 0.8, -fall * Math.PI * 1.6 + (bob ? Math.sin(now * 0.9 + l.i * 0.3) * 0.12 : 0), bob ? Math.sin(now * 1.4 + l.i) * 0.035 : 0);
      }
    }
  });

  let n = 0;
  return (
    <group ref={group} position={position}>
      {layout.map(({ row, letters, width }, r) => {
        const fit = maxWidth ? Math.min(1, maxWidth / width) : 1;
        return (
          <group key={r} position={[0, row.y, 0]} scale={fit}>
            {letters.map((l) => {
              const idx = n++;
              return (
                <mesh
                  key={idx}
                  ref={(m) => void (refs.current[idx] = m)}
                  geometry={l.geometry}
                  material={[faceMaterial(l.color, glow), sideMaterial(side)]}
                  visible={false}
                  castShadow
                />
              );
            })}
          </group>
        );
      })}
    </group>
  );
}
