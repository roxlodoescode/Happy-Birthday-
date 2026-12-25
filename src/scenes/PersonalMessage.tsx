/** Scene 05 — a peaceful floating island for the personal message */
import { Environment, Lightformer } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  TorusGeometry,
  Vector2,
} from "three";
import { useCue, useStore } from "../state/store";
import { ChristmasTree, PineForest, starGeometry } from "../three/objects/ChristmasTree";
import { Clouds, type CloudSpec } from "../three/objects/Clouds";
import { Gift } from "../three/objects/Gifts";
import { Glow } from "../three/objects/Lights";
import { Snow, Sparkles } from "../three/objects/Particles";
import { Cupcake, goldStar } from "../three/objects/Party";
import { SkyDome, Stars } from "../three/objects/Sky";
import { Houses, LampPosts, Snowman } from "../three/objects/Village";
import { rig, shot } from "../three/rig";
import { glowTexture } from "../three/textures";
import { cached, merge, paint, place, range, rng } from "../three/utils";
import { useDispose } from "../three/useDispose";

type V3 = [number, number, number];

const solid = () => cached("mat:island", () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));

function islandGeometry(r: number, depth: number, seed: number) {
  return cached(`geo:island:${r}:${seed}`, () => {
    const cap = paint(place(new CylinderGeometry(r, r * 0.94, 0.55, 48, 1), [0, -0.28, 0]), "#e9f0ff");
    const lip = paint(place(new TorusGeometry(r * 0.985, 0.22, 10, 72), [0, -0.16, 0], [Math.PI / 2, 0, 0]), "#ffffff");
    const soil = paint(place(new CylinderGeometry(r * 0.95, r * 0.9, 0.45, 48, 1, true), [0, -0.75, 0]), "#5fae6c");
    const rock = new ConeGeometry(r * 0.92, depth, 48, 14, true).toNonIndexed() as BufferGeometry;
    rock.rotateX(Math.PI);
    rock.translate(0, -0.9 - depth / 2, 0);
    const pos = rock.getAttribute("position") as BufferAttribute;
    const col = new Float32Array(pos.count * 3);
    const top = new Color("#a9714f");
    const bottom = new Color("#44296b");
    const c = new Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const t = Math.min(1, Math.max(0, (-0.9 - y) / depth));
      const a = Math.atan2(z, x);
      const k = 1 + (Math.sin(a * 7 + seed + t * 9) * 0.16 + Math.sin(a * 13 - t * 23) * 0.09) * Math.min(1, t * 3);
      pos.setXYZ(i, x * k, y + Math.sin(a * 5 + seed) * t * 0.35, z * k);
      c.copy(top).lerp(bottom, t + Math.sin(t * 26) * 0.08);
      c.toArray(col, i * 3);
    }
    rock.setAttribute("color", new BufferAttribute(col, 3));
    rock.deleteAttribute("uv");
    rock.computeVertexNormals();
    return merge([cap, lip, soil, rock]);
  });
}

function Island({ position, r, depth, seed, children }: { position: V3; r: number; depth: number; seed: number; children?: ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.position.y = position[1] + Math.sin(clock.elapsedTime * 0.5 + seed) * 0.28;
  });
  return (
    <group ref={ref} position={position}>
      <mesh geometry={islandGeometry(r, depth, seed)} material={solid()} receiveShadow castShadow />
      {children}
    </group>
  );
}

const waterFragment = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    float s = noise(vec2(vUv.x * 14.0, vUv.y * 4.0 + uTime * 2.2)) * 0.7 + noise(vec2(vUv.x * 30.0, vUv.y * 9.0 + uTime * 3.4)) * 0.3;
    float a = (0.35 + smoothstep(0.45, 0.8, s) * 0.6) * smoothstep(0.0, 0.55, vUv.y) * (1.0 - smoothstep(0.3, 0.5, abs(vUv.x - 0.5)));
    gl_FragColor = vec4(mix(vec3(0.55, 0.75, 1.0), vec3(1.0), smoothstep(0.55, 0.85, s)), a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
const uvVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec2 vXZ;
  void main() {
    vUv = uv;
    vXZ = (modelMatrix * vec4(position, 1.0)).xz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

function Waterfall({ position }: { position: V3 }) {
  const mat = useMemo(
    () => new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uTime: { value: 0 } }, vertexShader: uvVertex, fragmentShader: waterFragment }),
    [],
  );
  useDispose(mat);
  useFrame(({ clock }) => (mat.uniforms.uTime.value = clock.elapsedTime));
  return (
    <group position={position}>
      <mesh position={[0, -4.6, 0]} material={mat}>
        <planeGeometry args={[1.3, 9, 1, 1]} />
      </mesh>
      <Glow position={[0, -8.6, 0.3]} color="#cfe4ff" size={3} opacity={0.45} />
    </group>
  );
}

const seaFragment = /* glsl */ `
  uniform float uTime;
  varying vec2 vXZ;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.02; a *= 0.5; }
    return v;
  }
  void main() {
    float n = fbm(vXZ * 0.055 + vec2(uTime * 0.025, 0.0));
    float n2 = fbm(vXZ * 0.14 - vec2(0.0, uTime * 0.018));
    float m = n * 0.72 + n2 * 0.32;
    vec3 col = mix(vec3(0.6, 0.42, 0.78), vec3(1.0, 0.84, 0.82), smoothstep(0.38, 0.72, m));
    float a = smoothstep(0.3, 0.62, m) * (1.0 - smoothstep(80.0, 150.0, length(vXZ)));
    gl_FragColor = vec4(col, a * 0.95);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function CloudSea() {
  const mat = useMemo(
    () => new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 } }, vertexShader: uvVertex, fragmentShader: seaFragment }),
    [],
  );
  useDispose(mat);
  useFrame(({ clock }) => (mat.uniforms.uTime.value = clock.elapsedTime));
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -9.5, -20]} material={mat}>
      <planeGeometry args={[320, 320]} />
    </mesh>
  );
}

/** Glowing paper lanterns drifting upwards */
function Lanterns({ count }: { count: number }) {
  const mesh = useRef<InstancedMesh>(null);
  const glows = useRef<(Sprite | null)[]>([]);
  const items = useMemo(() => {
    const r = rng(90);
    return Array.from({ length: count }, () => ({
      x: range(r, -30, 30),
      y: range(r, 0, 36),
      z: range(r, -38, 2),
      s: range(r, 0.55, 1.1),
      v: range(r, 0.45, 1),
      p: r() * 6.28,
    })).map((l) => (Math.abs(l.x) < 7 && l.z > -8 ? { ...l, z: l.z - 16 } : l));
  }, [count]);
  const geo = useMemo(
    () =>
      cached("geo:paperLantern", () => {
        const g = new LatheGeometry(
          [
            [0.2, 0],
            [0.34, 0.18],
            [0.39, 0.45],
            [0.32, 0.68],
            [0.0, 0.74],
          ].map(([x, y]) => new Vector2(x, y)),
          14,
        );
        const pos = g.getAttribute("position");
        const col = new Float32Array(pos.count * 3);
        const low = new Color("#ffe29a").multiplyScalar(2.2);
        const high = new Color("#ff6a2b").multiplyScalar(1.25);
        const c = new Color();
        for (let i = 0; i < pos.count; i++) c.copy(low).lerp(high, pos.getY(i) / 0.7).toArray(col, i * 3);
        g.setAttribute("color", new BufferAttribute(col, 3));
        return g;
      }),
    [],
  );
  const mat = useMemo(() => cached("mat:paperLantern", () => new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, toneMapped: false })), []);
  const tmp = useMemo(() => new Matrix4(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    items.forEach((l, i) => {
      const y = ((l.y + t * l.v) % 36) - 8;
      const x = l.x + Math.sin(t * 0.3 + l.p) * 0.8;
      tmp.makeScale(l.s, l.s, l.s).setPosition(x, y, l.z);
      mesh.current?.setMatrixAt(i, tmp);
      glows.current[i]?.position.set(x, y + 0.3 * l.s, l.z + 0.2);
    });
    if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <instancedMesh ref={mesh} args={[geo, mat, count]} frustumCulled={false} />
      {items.map((l, i) => (
        <sprite key={i} ref={(s) => void (glows.current[i] = s)} scale={[l.s * 2.4, l.s * 2.4, 1]}>
          <spriteMaterial map={glowTexture()} color="#ff9a3d" transparent opacity={0.45} blending={AdditiveBlending} depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
}

function Bench() {
  const geo = useMemo(
    () =>
      cached("geo:bench", () => {
        const wood = "#a0602f";
        const iron = "#2b2d42";
        return merge([
          ...[-0.28, 0, 0.28].map((z) => paint(place(new BoxGeometry(2.4, 0.09, 0.24), [0, 0.68, z]), wood)),
          ...[1.02, 1.3].map((y) => paint(place(new BoxGeometry(2.4, 0.2, 0.08), [0, y, -0.45], [-0.12, 0, 0]), wood)),
          ...[-1.05, 1.05].flatMap((x) => [
            paint(place(new BoxGeometry(0.1, 0.68, 0.1), [x, 0.34, 0.32]), iron),
            paint(place(new BoxGeometry(0.1, 1.45, 0.1), [x, 0.72, -0.42], [-0.12, 0, 0]), iron),
            paint(place(new BoxGeometry(0.12, 0.08, 0.82), [x, 0.95, -0.04]), iron),
          ]),
        ]);
      }),
    [],
  );
  return <mesh geometry={geo} material={solid()} castShadow />;
}

function Flowers() {
  const geo = useMemo(
    () =>
      cached("geo:flowers", () => {
        const r = rng(3);
        const colors = ["#ff70a6", "#ffd166", "#c77dff", "#4cc9f0", "#ff4d6d"];
        const parts: BufferGeometry[] = [];
        for (let i = 0; i < 55; i++) {
          const a = r() * Math.PI * 2;
          const d = range(r, 2.2, 4.4);
          const x = Math.cos(a) * d;
          const z = Math.sin(a) * d;
          parts.push(paint(place(new CylinderGeometry(0.015, 0.02, 0.22, 4), [x, 0.11, z]), "#3f8f4f"));
          parts.push(paint(place(new SphereGeometry(range(r, 0.06, 0.11), 8, 6), [x, 0.24, z], undefined, [1, 0.7, 1]), colors[i % colors.length]));
        }
        return merge(parts);
      }),
    [],
  );
  return <mesh geometry={geo} material={solid()} />;
}

const CLOUDS: CloudSpec[] = [
  { p: [-17, -7, -6], s: 2.4 },
  { p: [18, -8, -4], s: 2.8 },
  { p: [-4, -10, -14], s: 3.2 },
  { p: [9, -9.5, -24], s: 3.6 },
  { p: [-28, -2, -34], s: 3.4 },
  { p: [30, 2, -40], s: 3.2 },
  { p: [-19, 13, -44], s: 2 },
  { p: [12, 15, -48], s: 2.4 },
];

export default function PersonalMessage() {
  const card = useCue("card");
  const low = useStore((s) => s.quality === "low");
  const size = useThree((s) => s.size);
  const wide = size.width >= 900 || (size.width > size.height && size.height <= 600);

  useEffect(() => {
    shot([[13, 10, 31], [0, 1.6, 0]], [[0.6, 4.4, 17], [0, 1.2, -1]], 11, "power1.inOut");
  }, []);

  // shift the island aside so the message card never covers it
  useEffect(() => {
    if (!card) return;
    const tween = gsap.to(rig.offset, { x: wide ? 0.21 : 0, y: wide ? 0.02 : 0.24, duration: 2.2, ease: "power2.inOut" });
    return () => void tween.kill();
  }, [card, wide]);

  return (
    <group>
      <color attach="background" args={["#8f78c8"]} />
      <fog attach="fog" args={["#c99ad0", 40, 110]} />
      <SkyDome top="#3f3f8f" middle="#cf8fd0" bottom="#ffc6a8" glowDir={[-0.32, 0.08, -1]} glowColor="#ffe0bd" glow={1.15} />
      <Stars count={420} minY={0.22} size={1.9} />

      <hemisphereLight args={["#ffe4f2", "#5a478f", 1.05]} />
      <directionalLight
        position={[7, 12, 11]}
        intensity={1.25}
        color="#ffe6d2"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0006}
        shadow-normalBias={0.03}
      />
      <directionalLight position={[-10, 5, -12]} intensity={1.4} color="#ff9fc0" />
      <pointLight position={[2.8, 2.9, -0.4]} color="#ffb45c" intensity={16} distance={10} />
      <Environment resolution={128} frames={1}>
        <Lightformer intensity={1.8} color="#ffd9c2" position={[-7, 3, -8]} scale={[8, 3, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={1.2} color="#b9a4ff" position={[0, 9, 3]} scale={[10, 4, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={0.9} color="#ffffff" position={[7, 4, 8]} scale={[3, 3, 1]} target={[0, 0, 0]} />
      </Environment>

      <Island position={[0, -0.3, 0]} r={5} depth={5.6} seed={1}>
        <ChristmasTree position={[-2.7, -0.15, -1.6]} scale={0.52} lights={110} ornaments={48} snowy lightSize={0.42} />
        <group position={[0.35, 0, 0.3]}>
          <Bench />
          <Cupcake position={[0.6, 1.0, 0.05]} scale={0.38} />
          <Gift position={[-0.45, 0.72, 0]} scale={0.42} rotation={0.3} style={3} />
        </group>
        <LampPosts spots={[[2.9, 0, -0.9]]} />
        <Snowman position={[3.3, -0.05, 1.7]} rotation={-0.5} scale={0.55} />
        <Gift position={[-2.3, 0, 1.3]} scale={0.6} rotation={-0.4} style={1} />
        <Flowers />
      </Island>

      <Island position={[-13, 1.6, -11]} r={2.8} depth={3.4} seed={4}>
        <Houses houses={[{ x: 0.2, z: -0.3, rot: 0.55, w: 2.2, h: 1.6, d: 1.8, color: "#f2867d", roof: "#53247d" }]} />
        <PineForest spots={[[-1.8, -0.1, 0.6, 0.6], [1.9, -0.1, 0.8, 0.45]]} />
      </Island>
      <Island position={[13.5, -0.4, -14]} r={3.2} depth={4} seed={7}>
        <PineForest spots={[[-1.2, -0.1, -0.6, 1], [0.6, -0.1, -1.4, 0.75], [1.8, -0.1, 0.2, 0.6]]} />
        <Gift position={[0.4, 0, 1]} scale={0.8} style={4} />
        <Waterfall position={[-1.5, -0.1, 2.95]} />
      </Island>
      <Island position={[-9, 7.4, -27]} r={2.1} depth={2.8} seed={9}>
        <PineForest spots={[[0, -0.1, 0, 0.9], [-1, -0.1, 0.5, 0.5], [1.1, -0.1, 0.2, 0.6]]} />
      </Island>
      <Island position={[10.5, 8.6, -24]} r={1.7} depth={2.4} seed={12}>
        <mesh geometry={starGeometry()} material={goldStar()} position={[0, 1.6, 0]} scale={0.9} />
        <Glow position={[0, 1.6, 0.4]} color="#ffd166" size={5} opacity={0.6} />
      </Island>

      <CloudSea />
      <Clouds items={CLOUDS} light="#fff0f2" shade="#a98ad6" rim="#ffc9a8" drift={0.18} />
      <Lanterns count={low ? 20 : 40} />
      <Snow count={420} area={[40, 20, 30]} position={[0, -4, 0]} size={0.09} speed={0.45} color="#fff6ff" opacity={0.75} />
      <Sparkles count={low ? 35 : 80} position={[0, 2.5, 0]} scale={[14, 7, 10]} size={3.4} speed={0.25} color="#ffe9a8" />
    </group>
  );
}
