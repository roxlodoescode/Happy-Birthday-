import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PointLight,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { cached, matrix, merge, paint, place, range, rng } from "../utils";
import { font3D, sanitizeNormals } from "./BubbleText";
import { Glow, Instances } from "./Lights";
import { useDispose } from "../useDispose";

type V3 = [number, number, number];

export const CAKE_TIERS = [
  { r: 2.6, h: 1.28, y: 0.55, sponge: "#ff8fab", icing: "#fff4ea" },
  { r: 1.92, h: 1.18, y: 1.83, sponge: "#fff1d6", icing: "#ff5d8f" },
  { r: 1.32, h: 1.08, y: 3.01, sponge: "#a9f0e1", icing: "#7a3b2e" },
];
const TOP = 4.09;

function tierBody(r: number, h: number) {
  const pts = [
    [0, 0],
    [r - 0.14, 0],
    [r - 0.03, 0.04],
    [r, 0.15],
    [r, h - 0.15],
    [r - 0.03, h - 0.04],
    [r - 0.14, h],
    [0, h],
  ].map(([x, y]) => new Vector2(x, y));
  return new LatheGeometry(pts, 80);
}

/** Icing that spills over the edge in irregular drips */
function drips(r: number, h: number, seed: number) {
  const random = rng(seed);
  const n = 220;
  const drops = Array.from({ length: Math.round(r * 7) }, (_, i) => ({
    a: (i / Math.round(r * 7)) * Math.PI * 2 + random() * 0.35,
    len: range(random, 0.14, 0.58),
    w: range(random, 0.05, 0.095) / r + 0.03,
  }));
  const rows = 8;
  const pos = new Float32Array((n + 1) * rows * 3);
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    let len = 0.14 + 0.04 * Math.sin(a * 9 + seed);
    for (const d of drops) {
      const diff = Math.atan2(Math.sin(a - d.a), Math.cos(a - d.a));
      len += d.len * Math.exp(-Math.pow(diff / d.w, 4));
    }
    const profile: [number, number][] = [
      [0, h + 0.075],
      [r - 0.22, h + 0.075],
      [r - 0.02, h + 0.065],
      [r + 0.07, h - 0.02],
      [r + 0.075, h - len * 0.55],
      [r + 0.095, h - len * 0.86],
      [r + 0.06, h - len],
      [r - 0.02, h - len - 0.015],
    ];
    profile.forEach(([pr, y], j) => pos.set([Math.cos(a) * pr, y, Math.sin(a) * pr], (i * rows + j) * 3));
  }
  const idx: number[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < rows - 1; j++) {
      const a = i * rows + j;
      const b = (i + 1) * rows + j;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function cakeGeometry() {
  return cached("geo:cake", () => {
    const parts: BufferGeometry[] = [];
    CAKE_TIERS.forEach((t, i) => {
      parts.push(place(paint(tierBody(t.r, t.h), t.sponge), [0, t.y, 0]));
      parts.push(place(paint(drips(t.r, t.h, 31 + i * 7), t.icing), [0, t.y, 0]));
      // decorative ribbon band
      parts.push(place(paint(new TorusGeometry(t.r + 0.012, 0.055, 8, 96), "#ffd166"), [0, t.y + 0.36, 0], [Math.PI / 2, 0, 0]));
    });
    // gold cake stand
    const stand = new LatheGeometry(
      [
        [0, 0],
        [1.55, 0],
        [1.5, 0.1],
        [0.62, 0.18],
        [0.46, 0.36],
        [1.2, 0.42],
        [3.08, 0.46],
        [3.14, 0.55],
        [0, 0.55],
      ].map(([x, y]) => new Vector2(x, y)),
      72,
    );
    parts.push(paint(stand, "#e8b84b"));
    return merge(parts);
  });
}

function swirl() {
  return cached("geo:swirl", () =>
    merge([
      paint(place(new TorusGeometry(0.11, 0.07, 8, 18), [0, 0.04, 0], [Math.PI / 2, 0, 0]), "#ffffff"),
      paint(place(new TorusGeometry(0.065, 0.06, 8, 16), [0, 0.11, 0], [Math.PI / 2, 0, 0]), "#ffffff"),
      paint(place(new ConeGeometry(0.075, 0.15, 12), [0, 0.2, 0]), "#ffffff"),
    ]),
  );
}

const flameVertex = /* glsl */ `
  uniform float uTime, uPhase;
  varying float vY;
  void main() {
    vec3 p = position;
    float f = sin(uTime * 11.0 + uPhase) * 0.5 + sin(uTime * 23.0 + uPhase * 2.3) * 0.3;
    float k = smoothstep(0.0, 0.25, p.y + 0.06);
    p.x += f * 0.04 * k;
    p.z += cos(uTime * 9.0 + uPhase) * 0.015 * k;
    p.y *= 1.0 + f * 0.14;
    vY = position.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const flameFragment = /* glsl */ `
  varying float vY;
  void main() {
    vec3 col = mix(vec3(0.15, 0.35, 1.0), vec3(1.0, 0.82, 0.3), smoothstep(-0.085, -0.02, vY));
    col = mix(col, vec3(1.0, 0.36, 0.05), smoothstep(0.05, 0.22, vY));
    gl_FragColor = vec4(col * 2.6, 1.0 - smoothstep(0.14, 0.23, vY) * 0.6);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const flameGeo = () =>
  cached("geo:flame", () =>
    new LatheGeometry(
      [
        [0, -0.085],
        [0.055, -0.06],
        [0.078, 0],
        [0.06, 0.065],
        [0.028, 0.15],
        [0, 0.235],
      ].map(([x, y]) => new Vector2(x, y)),
      16,
    ),
  );

const candleGeo = (color: string) =>
  cached(`geo:candle:${color}`, () =>
    merge([
      ...Array.from({ length: 8 }, (_, i) =>
        paint(place(new CylinderGeometry(0.07, 0.07, 0.095, 14), [0, 0.0475 + i * 0.095, 0]), i % 2 ? "#ffffff" : color),
      ),
      paint(place(new CylinderGeometry(0.012, 0.012, 0.12, 5), [0, 0.81, 0]), "#2b2b2b"),
    ]),
  );

const CANDLES: [number, number, string][] = [
  [0, 0, "#ff4d6d"],
  ...Array.from({ length: 6 }, (_, i): [number, number, string] => {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    return [Math.cos(a) * 0.72, Math.sin(a) * 0.72, ["#3a86ff", "#ffb703", "#8338ec", "#06d6a0", "#ff70a6", "#fb5607"][i]];
  }),
];

function Candles({ lit }: { lit: boolean }) {
  const flames = useRef<(Group | null)[]>([]);
  const light = useRef<PointLight>(null);
  const strength = useRef(1);
  const smoke = useRef<InstancedMesh>(null);
  const smokeStart = useRef(0);
  const materials = useMemo(
    () =>
      CANDLES.map(
        (_, i) =>
          new ShaderMaterial({
            transparent: true,
            side: DoubleSide,
            uniforms: { uTime: { value: 0 }, uPhase: { value: i * 2.1 } },
            vertexShader: flameVertex,
            fragmentShader: flameFragment,
          }),
      ),
    [],
  );
  useDispose(...materials);
  const smokeGeo = useMemo(() => new SphereGeometry(0.08, 8, 6), []);
  const smokeMat = useMemo(() => new MeshLambertMaterial({ color: "#e8e6ff", transparent: true, opacity: 0.5, depthWrite: false }), []);
  const tmp = useMemo(() => new Matrix4(), []);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    materials.forEach((m) => (m.uniforms.uTime.value = t));
    strength.current += ((lit ? 1 : 0) - strength.current) * Math.min(1, dt * (lit ? 4 : 9));
    flames.current.forEach((f, i) => {
      if (!f) return;
      const s = strength.current;
      f.visible = s > 0.04;
      f.scale.set(s, s * (1 + Math.sin(t * 13 + i) * 0.06), s);
    });
    if (light.current) light.current.intensity = strength.current * (16 + Math.sin(t * 17) * 1.6 + Math.sin(t * 29) * 1.1);
    if (!lit && !smokeStart.current) smokeStart.current = t;
    if (lit) smokeStart.current = 0;
    const mesh = smoke.current;
    if (mesh) {
      const age = smokeStart.current ? t - smokeStart.current : -1;
      mesh.visible = age >= 0 && age < 3.5;
      if (mesh.visible) {
        CANDLES.forEach(([x, z], c) => {
          for (let k = 0; k < 6; k++) {
            const a = Math.max(0, age - k * 0.22);
            const s = a > 0 ? (0.5 + a) * Math.max(0, 1 - a / 2.4) : 0;
            tmp.makeScale(s, s, s).setPosition(x + Math.sin(a * 4 + c + k) * 0.08 * a, 0.95 + a * 0.55, z);
            mesh.setMatrixAt(c * 6 + k, tmp);
          }
        });
        mesh.instanceMatrix.needsUpdate = true;
      }
    }
  });

  const candleMat = cached("mat:candle", () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }));

  return (
    <group position={[0, TOP + 0.06, 0]} scale={[1.15, 1.35, 1.15]}>
      {CANDLES.map(([x, z, color], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh geometry={candleGeo(color)} material={candleMat} castShadow />
          <group ref={(g) => void (flames.current[i] = g)} position={[0, 0.96, 0]}>
            <mesh geometry={flameGeo()} material={materials[i]} />
            <Glow position={[0, 0.03, 0]} color="#ffae3d" size={1.2} opacity={0.65} />
          </group>
        </group>
      ))}
      <instancedMesh ref={smoke} args={[smokeGeo, smokeMat, CANDLES.length * 6]} visible={false} frustumCulled={false} />
      <pointLight ref={light} position={[0, 1.5, 0.4]} color="#ffb35c" intensity={16} distance={14} />
    </group>
  );
}

function Plaque() {
  const text = useMemo(
    () =>
      cached("geo:plaqueText", () => {
        const g = new TextGeometry("BRO", { font: font3D(), size: 0.52, depth: 0.1, curveSegments: 5, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.03, bevelSegments: 3 });
        g.center();
        sanitizeNormals(g);
        return g;
      }),
    [],
  );
  const board = useMemo(() => cached("geo:plaque", () => new RoundedBoxGeometry(1.75, 0.82, 0.14, 3, 0.07)), []);
  return (
    <group position={[0, CAKE_TIERS[0].y + 0.55, CAKE_TIERS[0].r + 0.12]}>
      <mesh geometry={board}>
        <meshStandardMaterial color="#5a2a1e" roughness={0.35} />
      </mesh>
      <mesh geometry={text} position={[0, 0, 0.1]}>
        <meshStandardMaterial color="#ffd166" metalness={0.6} roughness={0.25} emissive="#a86b00" emissiveIntensity={0.7} />
      </mesh>
    </group>
  );
}

/** Cherries hop in a Mexican wave once the party starts */
function Cherries({ geometry, material, transforms, party }: { geometry: BufferGeometry; material: MeshStandardMaterial; transforms: Matrix4[]; party: number }) {
  const ref = useRef<InstancedMesh>(null);
  const base = useMemo(() => transforms.map((m) => new Vector3().setFromMatrixPosition(m)), [transforms]);
  const tmp = useMemo(() => new Matrix4(), []);
  useLayoutEffect(() => {
    transforms.forEach((m, i) => ref.current!.setMatrixAt(i, m));
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [transforms]);
  useFrame(({ clock }) => {
    if (!party || !ref.current) return;
    const t = clock.elapsedTime;
    base.forEach((p, i) => {
      const hop = Math.pow(Math.max(0, Math.sin(t * 5.2 - Math.atan2(p.z, p.x) * 2 - p.y)), 3) * 0.22;
      ref.current!.setMatrixAt(i, tmp.makeTranslation(p.x, p.y + hop, p.z));
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geometry, material, transforms.length]} />;
}

interface CakeProps {
  position?: V3;
  scale?: number;
  lit?: boolean;
  onBlow?: () => void;
  /** Cue timestamp: the cake starts dancing */
  party?: number;
}

export function Cake({ position = [0, 0, 0], scale = 1, lit = true, onBlow, party = 0 }: CakeProps) {
  const deco = useMemo(() => {
    const r = rng(8);
    const swirls: Matrix4[] = [];
    const cherries: Matrix4[] = [];
    const pearls: Matrix4[] = [];
    const sprinkles: Matrix4[] = [];
    CAKE_TIERS.forEach((t, ti) => {
      const ring = t.r - 0.22;
      const n = Math.floor((ring * Math.PI * 2) / 0.46);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const x = Math.cos(a) * ring;
        const z = Math.sin(a) * ring;
        swirls.push(matrix([x, t.y + t.h + 0.04, z], [0, a, 0], 0.95));
        if (i % 2 === 0) cherries.push(matrix([x, t.y + t.h + 0.35, z]));
      }
      const p = Math.floor((t.r * Math.PI * 2) / 0.21);
      for (let i = 0; i < p; i++) {
        const a = (i / p) * Math.PI * 2;
        pearls.push(matrix([Math.cos(a) * (t.r + 0.02), t.y + 0.08, Math.sin(a) * (t.r + 0.02)]));
      }
      const s = Math.round(t.r * 38);
      for (let i = 0; i < s; i++) {
        const a = r() * Math.PI * 2;
        const y = t.y + range(r, 0.5, t.h * 0.66);
        const m = new Matrix4().makeRotationY(-a + Math.PI / 2);
        m.multiply(matrix([0, 0, 0], [0, 0, r() * Math.PI]));
        m.setPosition(Math.cos(a) * (t.r + 0.015), y, Math.sin(a) * (t.r + 0.015));
        if (ti === 0 && Math.sin(a) > 0.93) continue;
        sprinkles.push(m);
      }
    });
    return { swirls, cherries, pearls, sprinkles };
  }, []);

  const geo = useMemo(
    () => ({
      cherry: cached("geo:cherry", () =>
        merge([
          paint(new SphereGeometry(0.12, 16, 12), "#e5173f"),
          paint(place(new CylinderGeometry(0.01, 0.01, 0.18, 5), [0.03, 0.17, 0], [0, 0, -0.4]), "#3f7d20"),
        ]),
      ),
      pearl: cached("geo:pearl", () => new SphereGeometry(0.07, 12, 10)),
      sprinkle: cached("geo:sprinkle", () => new CapsuleGeometry(0.022, 0.08, 2, 6)),
      top: cached("geo:cakeTop", () => place(new CircleGeometry(1.2, 48), [0, TOP + 0.076, 0], [-Math.PI / 2, 0, 0])),
    }),
    [],
  );
  const mats = useMemo(
    () => ({
      body: cached("mat:cake", () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.08, side: DoubleSide })),
      cream: cached("mat:cream", () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })),
      cherry: cached("mat:cherry", () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.15, metalness: 0.2 })),
      pearl: cached("mat:pearl", () => new MeshStandardMaterial({ color: new Color("#fff3da"), roughness: 0.15, metalness: 0.65 })),
      sprinkle: cached("mat:sprinkle", () => new MeshStandardMaterial({ roughness: 0.4 })),
      top: cached("mat:cakeTopDisc", () => new MeshStandardMaterial({ color: "#8a4535", roughness: 0.3 })),
    }),
    [],
  );
  const root = useRef<Group>(null);
  const hit = useRef<Mesh>(null);
  const bornAt = useRef(0);
  useFrame(({ clock }) => {
    if (!root.current) return;
    if (!bornAt.current) bornAt.current = clock.elapsedTime;
    const t = clock.elapsedTime - bornAt.current;
    // celebratory entrance squash
    const k = Math.min(1, t / 1.4);
    let bounce = 1 + Math.sin(k * Math.PI * 3) * (1 - k) * 0.12;
    if (party) bounce += Math.pow(Math.abs(Math.sin(clock.elapsedTime * Math.PI * 2.1)), 6) * 0.022;
    root.current.scale.set(scale * (2 - bounce) * Math.min(1, k * 2.5), scale * bounce * Math.min(1, k * 2.5), scale * (2 - bounce) * Math.min(1, k * 2.5));
  });

  const interact = onBlow
    ? {
        onClick: (e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onBlow();
        },
        onPointerOver: () => (document.body.style.cursor = "pointer"),
        onPointerOut: () => (document.body.style.cursor = ""),
      }
    : {};

  return (
    <group ref={root} position={position}>
      <mesh geometry={cakeGeometry()} material={mats.body} castShadow receiveShadow />
      <mesh geometry={geo.top} material={mats.top} />
      <Instances geometry={swirl()} material={mats.cream} transforms={deco.swirls} />
      <Cherries geometry={geo.cherry} material={mats.cherry} transforms={deco.cherries} party={party} />
      <Instances geometry={geo.pearl} material={mats.pearl} transforms={deco.pearls} />
      <Instances geometry={geo.sprinkle} material={mats.sprinkle} transforms={deco.sprinkles} colors={["#ff4d6d", "#ffd166", "#4cc9f0", "#80ed99", "#ffffff", "#c77dff"]} />
      <Plaque />
      <Candles lit={lit} />
      {onBlow && (
        <mesh ref={hit} position={[0, 2.8, 0]} {...interact} visible={false}>
          <cylinderGeometry args={[2.9, 2.9, 5.6, 16]} />
        </mesh>
      )}
    </group>
  );
}
