/** Architecture and furniture for the Christmas living room */
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Glow, Instances, TwinkleLights, swag } from "../../three/objects/Lights";
import { rugTexture, wallpaperTexture, woodTexture } from "../../three/textures";
import { useDispose } from "../../three/useDispose";
import { cached, matrix, merge, paint, place, range, rng } from "../../three/utils";

type V3 = [number, number, number];

const paintedMat = () => cached("mat:furniture", () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
const box = (w: number, h: number, d: number, p: V3, color: string, rot?: V3) => paint(place(new BoxGeometry(w, h, d), p, rot), color);
const rbox = (w: number, h: number, d: number, radius: number, p: V3, color: string, rot?: V3) =>
  paint(place(new RoundedBoxGeometry(w, h, d, 3, radius), p, rot), color);

// ─── Walls, windows, floor, ceiling ─────────────────────────────────────────

const WINDOWS = [
  { x: -9.8, w: 3.2 },
  { x: -0.7, w: 3.6 },
  { x: 10.6, w: 3.2 },
];
const SILL = 2.55;
const WIN_H = 5.1;
const WALL_Z = -9.6;
const HEIGHT = 12.3;

function wallQuad(x0: number, x1: number, y0: number, y1: number) {
  const g = new PlaneGeometry(x1 - x0, y1 - y0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, WALL_Z);
  const pos = g.getAttribute("position");
  const uv = g.getAttribute("uv");
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 2.6, pos.getY(i) / 2.6);
  return g;
}

function backWall() {
  return cached("geo:backwall", () => {
    const parts: BufferGeometry[] = [];
    let left = -15;
    for (const w of WINDOWS) {
      const a = w.x - w.w / 2;
      const b = w.x + w.w / 2;
      parts.push(wallQuad(left, a, 0, HEIGHT));
      parts.push(wallQuad(a, b, 0, SILL));
      parts.push(wallQuad(a, b, SILL + WIN_H, HEIGHT));
      left = b;
    }
    parts.push(wallQuad(left, 15, 0, HEIGHT));
    return merge(parts);
  });
}

function curtain(side: number) {
  const g = new PlaneGeometry(1.15, WIN_H + 1.1, 36, 24);
  const pos = g.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = (y + (WIN_H + 1.1) / 2) / (WIN_H + 1.1);
    const pinch = 1 - 0.45 * Math.exp(-Math.pow((t - 0.33) / 0.12, 2));
    pos.setX(i, x * pinch - side * (1 - pinch) * 0.4);
    pos.setZ(i, Math.sin(x * 17) * 0.09);
  }
  g.computeVertexNormals();
  return g;
}

function trimGeometry() {
  return cached("geo:trim", () => {
    const parts: BufferGeometry[] = [];
    const cream = "#f6ead6";
    for (const w of WINDOWS) {
      const cy = SILL + WIN_H / 2;
      parts.push(box(0.22, WIN_H + 0.3, 0.35, [w.x - w.w / 2, cy, WALL_Z + 0.05], cream));
      parts.push(box(0.22, WIN_H + 0.3, 0.35, [w.x + w.w / 2, cy, WALL_Z + 0.05], cream));
      parts.push(box(w.w + 0.4, 0.26, 0.4, [w.x, SILL + WIN_H + 0.05, WALL_Z + 0.08], cream));
      parts.push(box(w.w + 0.6, 0.22, 0.7, [w.x, SILL, WALL_Z + 0.2], cream));
      parts.push(box(0.1, WIN_H, 0.12, [w.x, cy, WALL_Z], cream));
      parts.push(box(w.w, 0.1, 0.12, [w.x, SILL + WIN_H * 0.62, WALL_Z], cream));
      parts.push(paint(place(new CapsuleGeometry(0.16, w.w - 0.5, 4, 10), [w.x, SILL + 0.16, WALL_Z - 0.06], [0, 0, Math.PI / 2], [1, 1, 0.8]), "#f4f7ff"));
      parts.push(paint(place(new CylinderGeometry(0.06, 0.06, w.w + 2, 8), [w.x, SILL + WIN_H + 0.55, WALL_Z + 0.45], [0, 0, Math.PI / 2]), "#d9a441"));
      for (const s of [-1, 1]) {
        parts.push(paint(place(new SphereGeometry(0.14, 12, 10), [w.x + s * (w.w / 2 + 1), SILL + WIN_H + 0.55, WALL_Z + 0.45]), "#d9a441"));
        parts.push(paint(place(curtain(s), [w.x + s * (w.w / 2 + 0.42), SILL + WIN_H / 2 - 0.05, WALL_Z + 0.42]), "#a4161a"));
        parts.push(paint(place(new TorusGeometry(0.33, 0.06, 8, 20), [w.x + s * (w.w / 2 + 0.55), SILL + WIN_H * 0.3, WALL_Z + 0.44], [Math.PI / 2, 0, 0], [1, 0.5, 1]), "#ffd166"));
      }
    }
    // wainscot
    parts.push(box(30, 2.2, 0.14, [0, 1.1, WALL_Z + 0.08], "#6e3f22"));
    parts.push(box(30, 0.14, 0.26, [0, 2.25, WALL_Z + 0.14], "#8a5330"));
    parts.push(box(30, 0.24, 0.26, [0, 0.12, WALL_Z + 0.14], "#4f2b16"));
    for (let x = -14; x <= 14; x += 1.75) parts.push(box(1.25, 1.3, 0.08, [x, 1.15, WALL_Z + 0.17], "#7d4a2a"));
    // ceiling beams
    for (const z of [-7.4, -2.4, 2.8, 8, 13.5, 19]) parts.push(box(30, 0.45, 0.55, [0, HEIGHT - 0.2, z], "#5a321b"));
    return merge(parts);
  });
}

export function RoomShell() {
  const wallMat = useMemo(() => cached("mat:wall", () => new MeshStandardMaterial({ map: wallpaperTexture(), roughness: 0.85 })), []);
  const sideMat = useMemo(
    () =>
      cached("mat:sideWall", () => {
        const map = wallpaperTexture().clone();
        map.repeat.set(16, 4.6);
        map.needsUpdate = true;
        return new MeshStandardMaterial({ map, roughness: 0.85 });
      }),
    [],
  );
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 12]} receiveShadow>
        <planeGeometry args={[30, 43.2]} />
        <meshStandardMaterial map={woodTexture()} roughness={0.55} metalness={0.05} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.4, 0.02, -2.3]} receiveShadow>
        <circleGeometry args={[4.6, 64]} />
        <meshStandardMaterial map={rugTexture()} roughness={0.95} />
      </mesh>
      <mesh geometry={backWall()} material={wallMat} receiveShadow />
      <mesh geometry={trimGeometry()} material={cached("mat:trim", () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: DoubleSide }))} receiveShadow />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 15, HEIGHT / 2, 12]} rotation={[0, -s * Math.PI * 0.5, 0]} material={sideMat} receiveShadow>
          <planeGeometry args={[43.2, HEIGHT]} />
        </mesh>
      ))}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, HEIGHT, 12]}>
        <planeGeometry args={[30, 43.2]} />
        <meshStandardMaterial color="#3a2116" roughness={0.9} />
      </mesh>
    </group>
  );
}

/** The snowy front door the camera glides through */
export function Facade() {
  const geo = useMemo(
    () =>
      cached("geo:facade", () => {
        const wall = new Shape();
        wall.moveTo(-30, -4);
        wall.lineTo(30, -4);
        wall.lineTo(30, 24);
        wall.lineTo(-30, 24);
        wall.closePath();
        const hole = new Shape();
        hole.moveTo(-3.7, -1);
        hole.lineTo(3.7, -1);
        hole.lineTo(3.7, 6.6);
        hole.absarc(0, 6.6, 3.7, 0, Math.PI, false);
        hole.closePath();
        wall.holes.push(hole);
        const face = new ExtrudeGeometry(wall, { depth: 0.5, bevelEnabled: false, curveSegments: 32 });
        const frame: BufferGeometry[] = [
          paint(face, "#4a2233"),
          box(0.55, 7.6, 0.8, [-3.9, 3, 0.3], "#c98b4a"),
          box(0.55, 7.6, 0.8, [3.9, 3, 0.3], "#c98b4a"),
          paint(place(new TorusGeometry(3.9, 0.3, 10, 48, Math.PI), [0, 6.6, 0.5]), "#c98b4a"),
          paint(place(new TorusGeometry(3.9, 0.16, 8, 48, Math.PI), [0, 6.95, 0.6]), "#f4f7ff"),
          paint(place(new TorusGeometry(0.85, 0.27, 12, 32), [0, 11.6, 0.75]), "#1f7a45"),
          paint(place(new SphereGeometry(0.22, 12, 10), [-0.2, 10.85, 1.0], undefined, [1.4, 0.8, 0.6]), "#e63946"),
          paint(place(new SphereGeometry(0.22, 12, 10), [0.2, 10.85, 1.0], undefined, [1.4, 0.8, 0.6]), "#e63946"),
        ];
        return merge(frame);
      }),
    [],
  );
  const lights = useMemo<V3[]>(
    () =>
      Array.from({ length: 34 }, (_, i) => {
        const a = (i / 33) * Math.PI;
        return [-Math.cos(a) * 4.4, 6.6 + Math.sin(a) * 4.4, 1];
      }),
    [],
  );
  return (
    <group position={[0, 0, 17]}>
      <mesh geometry={geo} material={paintedMat()} />
      <TwinkleLights points={lights} size={0.5} />
    </group>
  );
}

// ─── Fireplace ──────────────────────────────────────────────────────────────

const flameVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const flameFragment = /* glsl */ `
  uniform float uTime, uSeed;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    vec2 uv = vUv;
    float n = noise(vec2(uv.x * 5.0 + uSeed, uv.y * 3.0 - uTime * 2.6)) * 0.65 + noise(vec2(uv.x * 11.0, uv.y * 7.0 - uTime * 4.2 + uSeed)) * 0.35;
    float d = abs(uv.x - 0.5) * 2.0;
    float f = (1.0 - uv.y) - d * d * 0.95 + (n - 0.5) * 1.25 - 0.08;
    float a = smoothstep(0.0, 0.35, f) * smoothstep(0.0, 0.06, uv.y);
    vec3 col = mix(vec3(0.9, 0.12, 0.01), vec3(1.0, 0.55, 0.08), smoothstep(0.15, 0.55, f));
    col = mix(col, vec3(1.0, 0.9, 0.55), smoothstep(0.55, 0.9, f));
    gl_FragColor = vec4(col * 1.7, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function Flames() {
  const mats = useMemo(
    () =>
      [0, 1, 2].map(
        (i) =>
          new ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: AdditiveBlending,
            uniforms: { uTime: { value: 0 }, uSeed: { value: i * 3.7 } },
            vertexShader: flameVertex,
            fragmentShader: flameFragment,
          }),
      ),
    [],
  );
  useDispose(...mats);
  useFrame(({ clock }) => mats.forEach((m) => (m.uniforms.uTime.value = clock.elapsedTime)));
  return (
    <group>
      {[
        [0, 0.95, 0.25, 2.2, 1.7],
        [-0.45, 0.75, 0.35, 1.1, 1.25],
        [0.5, 0.72, 0.4, 1.0, 1.2],
      ].map(([x, y, z, w, h], i) => (
        <mesh key={i} material={mats[i]} position={[x, y + 0.2, z]}>
          <planeGeometry args={[w, h]} />
        </mesh>
      ))}
    </group>
  );
}

function stockingShape() {
  const s = new Shape();
  s.moveTo(-0.28, 0);
  s.lineTo(0.28, 0);
  s.lineTo(0.26, -0.72);
  s.quadraticCurveTo(0.72, -0.86, 0.68, -1.12);
  s.quadraticCurveTo(0.62, -1.36, 0.14, -1.28);
  s.quadraticCurveTo(-0.34, -1.2, -0.28, -0.7);
  s.closePath();
  return s;
}

export function Fireplace({ position }: { position: V3 }) {
  const bricks = useMemo(() => {
    const r = rng(17);
    const transforms: Matrix4[] = [];
    const colors: string[] = [];
    const palette = ["#a23b2a", "#b4492f", "#8f2f22", "#ab4430", "#98382a"];
    for (let row = 0; row < 12; row++) {
      const y = 0.45 + row * 0.25;
      const off = row % 2 ? 0.26 : 0;
      for (let x = -2.3 + off; x <= 2.31; x += 0.52) {
        if (Math.abs(x) < 1.38 && y < 2.45) continue;
        transforms.push(matrix([x, y, range(r, 0.3, 0.36)], [0, 0, 0], [1, 1, 1]));
        colors.push(palette[Math.floor(r() * palette.length)]);
      }
    }
    return { transforms, colors };
  }, []);
  const brickGeo = useMemo(() => cached("geo:brick", () => new RoundedBoxGeometry(0.49, 0.22, 0.55, 2, 0.03)), []);
  const brickMat = useMemo(() => cached("mat:brick", () => new MeshStandardMaterial({ roughness: 0.85 })), []);
  const body = useMemo(
    () =>
      cached("geo:mantle", () => {
        const parts: BufferGeometry[] = [
          box(4.9, 3.2, 0.4, [0, 1.75, -0.1], "#5f241c"),
          box(2.7, 2.15, 0.1, [0, 1.35, 0.12], "#150b09"),
          rbox(5.6, 0.3, 1.25, 0.08, [0, 3.55, 0.4], "#7a4524"),
          rbox(5.2, 0.16, 0.95, 0.05, [0, 3.34, 0.35], "#63361a"),
          rbox(5.5, 0.3, 1.7, 0.08, [0, 0.15, 0.55], "#8d8a92"),
          box(3.6, 8.6, 0.35, [0, 7.95, -0.12], "#6e2b21"),
          paint(place(new CylinderGeometry(0.16, 0.16, 1.8, 10), [-0.05, 0.46, 0.55], [0, 0.35, Math.PI / 2]), "#4a2a17"),
          paint(place(new CylinderGeometry(0.15, 0.15, 1.7, 10), [0.1, 0.5, 0.45], [0, -0.45, Math.PI / 2]), "#5b3520"),
          paint(place(new CylinderGeometry(0.13, 0.13, 1.4, 10), [0, 0.68, 0.4], [0, 0.1, Math.PI / 2 + 0.1]), "#3d2112"),
          // wreath
          paint(place(new TorusGeometry(1.05, 0.3, 14, 40), [0, 6, 0.25]), "#17603a"),
          paint(place(new TorusGeometry(1.08, 0.14, 8, 40), [0, 6, 0.48]), "#2c8a52"),
          paint(place(new SphereGeometry(0.28, 12, 10), [-0.3, 4.96, 0.6], [0, 0, 0.3], [1.3, 0.75, 0.5]), "#e63946"),
          paint(place(new SphereGeometry(0.28, 12, 10), [0.3, 4.96, 0.6], [0, 0, -0.3], [1.3, 0.75, 0.5]), "#e63946"),
          paint(place(new SphereGeometry(0.15, 10, 8), [0, 4.96, 0.72]), "#c1121f"),
        ];
        for (const x of [-2.3, -1.9, 1.9, 2.3]) {
          const h = Math.abs(x) > 2 ? 0.6 : 0.85;
          parts.push(paint(place(new CylinderGeometry(0.11, 0.11, h, 14), [x, 3.7 + h / 2, 0.45]), "#f7efe2"));
        }
        ["#c1121f", "#1d6b45", "#c1121f"].forEach((c, i) => {
          const g = new ExtrudeGeometry(stockingShape(), { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 3 });
          const x = -1.45 + i * 1.45;
          parts.push(paint(place(g, [x, 3.14, 0.92]), c));
          parts.push(rbox(0.72, 0.26, 0.32, 0.11, [x, 3.1, 1.0], "#f7efe2"));
        });
        for (let x = -2.6; x <= 2.6; x += 0.22) parts.push(paint(place(new SphereGeometry(0.17, 8, 6), [x, 3.68 + Math.sin(x * 9) * 0.04, 0.85]), "#1f6b3c"));
        return merge(parts);
      }),
    [],
  );
  const lights = useMemo<V3[]>(
    () => [
      ...swag([-2.6, 3.7, 1.05], [0, 3.7, 1.05], 0.18, 11),
      ...swag([0, 3.7, 1.05], [2.6, 3.7, 1.05], 0.18, 11),
      ...Array.from({ length: 16 }, (_, i): V3 => {
        const a = (i / 16) * Math.PI * 2;
        return [Math.cos(a) * 1.08, 6 + Math.sin(a) * 1.08, 0.66];
      }),
    ],
    [],
  );
  return (
    <group position={position}>
      <mesh geometry={body} material={paintedMat()} castShadow receiveShadow />
      <Instances geometry={brickGeo} material={brickMat} transforms={bricks.transforms} colors={bricks.colors} />
      <Flames />
      {[-2.3, -1.9, 1.9, 2.3].map((x) => (
        <group key={x} position={[x, Math.abs(x) > 2 ? 4.45 : 4.7, 0.45]}>
          <mesh scale={[0.05, 0.11, 0.05]}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshBasicMaterial color={[3, 1.7, 0.4]} toneMapped={false} />
          </mesh>
          <Glow position={[0, 0, 0]} color="#ffb040" size={0.9} />
        </group>
      ))}
      <Glow position={[0, 1.1, 0.8]} color="#ff6a1a" size={4.6} opacity={0.45} />
      <TwinkleLights points={lights} size={0.3} />
    </group>
  );
}

// ─── Armchair, side table ───────────────────────────────────────────────────

export function Armchair({ position, rotation }: { position: V3; rotation: number }) {
  const geo = useMemo(
    () =>
      cached("geo:armchair", () => {
        const red = "#9d2235";
        const light = "#b83245";
        return merge([
          rbox(2.7, 0.85, 2.3, 0.22, [0, 0.72, 0], red),
          rbox(2.0, 0.42, 1.8, 0.2, [0, 1.3, 0.18], light),
          rbox(2.7, 2.5, 0.65, 0.3, [0, 2.2, -0.95], red, [-0.12, 0, 0]),
          rbox(0.55, 1.35, 2.3, 0.26, [-1.35, 1.2, 0], red),
          rbox(0.55, 1.35, 2.3, 0.26, [1.35, 1.2, 0], red),
          paint(place(new CylinderGeometry(0.34, 0.34, 2.3, 18), [-1.38, 1.9, 0], [Math.PI / 2, 0, 0]), light),
          paint(place(new CylinderGeometry(0.34, 0.34, 2.3, 18), [1.38, 1.9, 0], [Math.PI / 2, 0, 0]), light),
          ...[-1.2, 1.2].flatMap((x) => [-0.9, 0.9].map((z) => paint(place(new CylinderGeometry(0.12, 0.08, 0.32, 8), [x, 0.16, z]), "#3b2012"))),
          rbox(1.15, 1.05, 0.4, 0.19, [0.25, 2, -0.42], "#f4e1c1", [-0.25, 0, 0.16]),
        ]);
      }),
    [],
  );
  return <mesh geometry={geo} material={paintedMat()} position={position} rotation={[0, rotation, 0]} castShadow receiveShadow />;
}

function Steam({ position }: { position: V3 }) {
  const ref = useRef<InstancedMesh>(null);
  const geo = useMemo(() => new SphereGeometry(0.07, 8, 6), []);
  const mat = useMemo(() => new MeshLambertMaterial({ color: new Color("#fff4ea"), transparent: true, opacity: 0.25, depthWrite: false }), []);
  const tmp = useMemo(() => new Matrix4(), []);
  useFrame(({ clock }) => {
    for (let i = 0; i < 8; i++) {
      const t = (clock.elapsedTime * 0.35 + i / 8) % 1;
      const s = Math.sin(t * Math.PI) * 1.2;
      tmp.makeScale(s, s, s).setPosition(Math.sin(t * 7 + i) * 0.09 * t, t * 1.1, 0);
      ref.current?.setMatrixAt(i, tmp);
    }
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geo, mat, 8]} position={position} frustumCulled={false} />;
}

export function SideTable({ position }: { position: V3 }) {
  const geo = useMemo(
    () =>
      cached("geo:sidetable", () =>
        merge([
          paint(place(new CylinderGeometry(0.95, 0.95, 0.12, 32), [0, 1.45, 0]), "#8a5330"),
          paint(place(new CylinderGeometry(0.12, 0.16, 1.35, 12), [0, 0.72, 0]), "#63361a"),
          paint(place(new CylinderGeometry(0.55, 0.65, 0.1, 24), [0, 0.05, 0]), "#63361a"),
          paint(place(new CylinderGeometry(0.27, 0.24, 0.52, 24), [-0.3, 1.77, 0.1]), "#f1faee"),
          paint(place(new TorusGeometry(0.16, 0.045, 8, 20), [-0.6, 1.77, 0.1]), "#f1faee"),
          paint(place(new TorusGeometry(0.262, 0.025, 6, 32), [-0.3, 1.76, 0.1], [Math.PI / 2, 0, 0]), "#e63946"),
          paint(place(new CylinderGeometry(0.235, 0.235, 0.02, 24), [-0.3, 2.035, 0.1]), "#6b3a20"),
          paint(place(new CylinderGeometry(0.06, 0.06, 0.07, 10), [-0.35, 2.06, 0.06], [0.2, 0, 0.3]), "#ffffff"),
          paint(place(new CylinderGeometry(0.06, 0.06, 0.07, 10), [-0.22, 2.06, 0.15], [-0.2, 0, -0.2]), "#ffd6e0"),
          paint(place(new CylinderGeometry(0.46, 0.4, 0.05, 28), [0.4, 1.54, 0.12]), "#e9f5ff"),
          ...[
            [0.3, 1.6, 0.05],
            [0.55, 1.6, 0.25],
            [0.44, 1.69, 0.12],
          ].flatMap(([x, y, z], i) => [
            paint(place(new CylinderGeometry(0.17, 0.17, 0.07, 18), [x, y, z], [i * 0.12, 0, i * 0.1]), "#c98b4a"),
            paint(place(new SphereGeometry(0.028, 6, 5), [x + 0.05, y + 0.045, z + 0.03]), "#5a2a1e"),
            paint(place(new SphereGeometry(0.028, 6, 5), [x - 0.06, y + 0.045, z - 0.02]), "#5a2a1e"),
          ]),
        ]),
      ),
    [],
  );
  return (
    <group position={position}>
      <mesh geometry={geo} material={paintedMat()} castShadow receiveShadow />
      <Steam position={[-0.3, 2.1, 0.1]} />
    </group>
  );
}

// ─── Toy train circling the tree ────────────────────────────────────────────

function carGeometry(kind: number) {
  return cached(`geo:train:${kind}`, () => {
    const wheels = [-0.22, 0.22].flatMap((x) =>
      [-0.2, 0.2].map((z) => paint(place(new CylinderGeometry(0.11, 0.11, 0.07, 14), [x, 0.11, z], [Math.PI / 2, 0, 0]), "#22223b")),
    );
    if (kind === 0) {
      return merge([
        ...wheels,
        box(0.82, 0.12, 0.42, [0, 0.22, 0], "#1d3557"),
        paint(place(new CylinderGeometry(0.19, 0.19, 0.52, 20), [0.14, 0.46, 0], [0, 0, Math.PI / 2]), "#e63946"),
        rbox(0.34, 0.5, 0.42, 0.05, [-0.24, 0.54, 0], "#e63946"),
        box(0.42, 0.07, 0.5, [-0.24, 0.83, 0], "#ffd166"),
        paint(place(new CylinderGeometry(0.09, 0.06, 0.22, 12), [0.27, 0.72, 0]), "#22223b"),
        paint(place(new SphereGeometry(0.07, 10, 8), [0.42, 0.46, 0]), "#ffd166"),
      ]);
    }
    const color = ["#3a86ff", "#2a9d8f", "#8338ec"][kind - 1];
    return merge([
      ...wheels,
      box(0.66, 0.12, 0.42, [0, 0.22, 0], "#1d3557"),
      rbox(0.62, 0.22, 0.44, 0.04, [0, 0.38, 0], color),
      rbox(0.26, 0.24, 0.26, 0.03, [-0.1, 0.56, 0], "#ffbe0b", [0, 0.4, 0]),
      rbox(0.2, 0.18, 0.2, 0.03, [0.17, 0.54, 0.02], "#ff70a6", [0, -0.3, 0]),
    ]);
  });
}

export function ToyTrain({ center, radius }: { center: V3; radius: number }) {
  const cars = useRef<(Group | null)[]>([]);
  useFrame(({ clock }) => {
    cars.current.forEach((c, i) => {
      if (!c) return;
      const a = clock.elapsedTime * 0.45 - (i * 0.84) / radius;
      c.position.set(center[0] + Math.cos(a) * radius, center[1] + 0.06, center[2] - Math.sin(a) * radius);
      c.rotation.y = a + Math.PI / 2;
    });
  });
  return (
    <group>
      {[radius - 0.2, radius + 0.2].map((r) => (
        <mesh key={r} position={[center[0], 0.06, center[2]]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r, 0.035, 6, 96]} />
          <meshStandardMaterial color="#c9ced8" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      {[0, 1, 2, 3].map((i) => (
        <group key={i} ref={(g) => void (cars.current[i] = g)}>
          <mesh geometry={carGeometry(i)} material={paintedMat()} castShadow />
        </group>
      ))}
    </group>
  );
}

