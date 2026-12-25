/** Fairground props for the birthday carnival */
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Matrix4,
  MeshStandardMaterial,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Instances, StringLights, swag, TwinkleLights } from "../../three/objects/Lights";
import { cached, matrix, merge, paint, place } from "../../three/utils";

type V3 = [number, number, number];

const mat = () => cached("mat:fair", () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: DoubleSide }));

export function Stage() {
  const geo = useMemo(
    () =>
      cached("geo:stage", () => {
        const stripes = ["#ff5d8f", "#fff1e6", "#8338ec", "#fff1e6", "#3a86ff", "#fff1e6"];
        const top: BufferGeometry[] = [];
        for (let i = 0; i < 36; i++) {
          top.push(paint(place(new CircleGeometry(9, 4, (i / 36) * Math.PI * 2, Math.PI / 18), [0, 0, 0], [-Math.PI / 2, 0, 0]), stripes[i % stripes.length]));
        }
        return merge([
          ...top,
          paint(place(new CircleGeometry(4.2, 64), [0, 0.005, 0], [-Math.PI / 2, 0, 0]), "#ffd6e7"),
          paint(place(new CylinderGeometry(9, 9.2, 0.7, 72, 1, true), [0, -0.35, 0]), "#7b2cbf"),
          paint(place(new TorusGeometry(9.02, 0.14, 10, 120), [0, 0, 0], [Math.PI / 2, 0, 0]), "#ffd166"),
          paint(place(new CylinderGeometry(10.6, 10.8, 0.45, 72), [0, -0.92, 0]), "#c9184a"),
          paint(place(new TorusGeometry(10.62, 0.1, 8, 120), [0, -0.7, 0], [Math.PI / 2, 0, 0]), "#ffd166"),
        ]);
      }),
    [],
  );
  const lights = useMemo<V3[]>(
    () =>
      Array.from({ length: 80 }, (_, i) => {
        const a = (i / 80) * Math.PI * 2;
        return [Math.cos(a) * 9.25, -0.35, Math.sin(a) * 9.25];
      }),
    [],
  );
  return (
    <group>
      <mesh geometry={geo} material={mat()} receiveShadow />
      <TwinkleLights points={lights} size={0.55} speed={3.5} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.16, 0]} receiveShadow>
        <circleGeometry args={[90, 64]} />
        <meshStandardMaterial color="#3c1361" roughness={0.9} />
      </mesh>
    </group>
  );
}

export function arch(count = 150) {
  const colors = ["#ff4d6d", "#ffb703", "#ff70a6", "#8338ec", "#3a86ff", "#06d6a0", "#ffffff"];
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const a = Math.PI * (0.02 + t * 0.96);
    const j = (k: number) => Math.sin(i * k) * 0.5;
    return {
      p: [-Math.cos(a) * (10 + j(7.1)), -0.6 + Math.sin(a) * (10.2 + j(3.3)), -6.5 + j(12.9) * 1.6] as V3,
      s: 0.55 + Math.abs(j(5.7)) * 0.6,
      color: colors[Math.floor(i / 5) % colors.length],
      phase: i * 0.7,
    };
  });
}

export function FerrisWheel({ position }: { position: V3 }) {
  const R = 7.4;
  const N = 12;
  const wheel = useRef<Group>(null);
  const cabins = useRef<(Group | null)[]>([]);
  const geo = useMemo(
    () =>
      cached("geo:ferris", () => {
        const parts: BufferGeometry[] = [
          paint(place(new TorusGeometry(R, 0.16, 8, 96), [0, 0, 0.5]), "#ffd166"),
          paint(place(new TorusGeometry(R, 0.16, 8, 96), [0, 0, -0.5]), "#ffd166"),
          paint(place(new TorusGeometry(R * 0.55, 0.09, 6, 64), [0, 0, 0]), "#ff70a6"),
          paint(place(new CylinderGeometry(0.8, 0.8, 1.4, 24), [0, 0, 0], [Math.PI / 2, 0, 0]), "#ff4d6d"),
        ];
        for (let i = 0; i < N; i++) {
          const a = (i / N) * Math.PI * 2;
          parts.push(paint(place(new CylinderGeometry(0.07, 0.07, R, 6), [(Math.cos(a) * R) / 2, (Math.sin(a) * R) / 2, 0], [0, 0, a - Math.PI / 2]), "#c8b6ff"));
        }
        return merge(parts);
      }),
    [],
  );
  const cabinGeos = useMemo(
    () =>
      ["#ff4d6d", "#4cc9f0", "#ffd166", "#80ed99"].map((c) =>
        cached(`geo:cabin:${c}`, () =>
          merge([
            paint(place(new RoundedBoxGeometry(1.5, 1.1, 1, 3, 0.3), [0, -1.1, 0]), c),
            paint(place(new ConeGeometry(1.05, 0.55, 4), [0, -0.28, 0], [0, Math.PI / 4, 0]), "#fff1e6"),
            paint(place(new CylinderGeometry(0.05, 0.05, 0.5, 5), [0, -0.15, 0]), "#c8b6ff"),
            paint(place(new RoundedBoxGeometry(1.1, 0.42, 1.04, 2, 0.1), [0, -0.92, 0]), "#2b124c"),
          ]),
        ),
      ),
    [],
  );
  const lights = useMemo<V3[]>(
    () =>
      Array.from({ length: 64 }, (_, i) => {
        const a = (i / 64) * Math.PI * 2;
        return [Math.cos(a) * R, Math.sin(a) * R, 0.72];
      }),
    [],
  );
  const legs = useMemo(
    () =>
      cached("geo:ferrisLegs", () =>
        merge(
          [-1, 1].flatMap((s) =>
            [0.9, -0.9].map((z) => paint(place(new CylinderGeometry(0.2, 0.28, 10.2, 8), [s * 2.3, -4.8, z], [0, 0, s * 0.46]), "#9d4edd")),
          ),
        ),
      ),
    [],
  );
  useFrame(({ clock }) => {
    const a = clock.elapsedTime * 0.22;
    if (wheel.current) wheel.current.rotation.z = a;
    cabins.current.forEach((c, i) => {
      if (!c) return;
      const t = a + (i / N) * Math.PI * 2;
      c.position.set(Math.cos(t) * R, Math.sin(t) * R, 0);
    });
  });
  return (
    <group position={position}>
      <group ref={wheel}>
        <mesh geometry={geo} material={mat()} />
        <TwinkleLights points={lights} size={0.9} speed={4} />
      </group>
      {Array.from({ length: N }, (_, i) => (
        <group key={i} ref={(g) => void (cabins.current[i] = g)}>
          <mesh geometry={cabinGeos[i % 4]} material={mat()} />
        </group>
      ))}
      <mesh geometry={legs} material={mat()} />
    </group>
  );
}

function striped(geo: BufferGeometry, a: string, b: string, segments: number) {
  const g = geo.toNonIndexed();
  const pos = g.getAttribute("position");
  const col = new Float32Array(pos.count * 3);
  const ca = new Color(a);
  const cb = new Color(b);
  for (let i = 0; i < pos.count; i += 3) {
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
    const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
    const seg = Math.floor(((Math.atan2(cx, cz) + Math.PI) / (Math.PI * 2)) * segments);
    const c = seg % 2 ? ca : cb;
    for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3);
  }
  g.setAttribute("color", new BufferAttribute(col, 3));
  g.deleteAttribute("uv");
  return g;
}

export function CircusTent({ position }: { position: V3 }) {
  const geo = useMemo(
    () =>
      cached("geo:tent", () =>
        merge([
          striped(new CylinderGeometry(5.4, 5.6, 4.6, 24, 1, true).translate(0, 1.3, 0), "#e63946", "#fff1e6", 24),
          striped(new ConeGeometry(6.4, 4.6, 24, 1, true).translate(0, 5.9, 0), "#e63946", "#fff1e6", 24),
          paint(place(new TorusGeometry(5.75, 0.22, 8, 72), [0, 3.65, 0], [Math.PI / 2, 0, 0]), "#ffd166"),
          paint(place(new CylinderGeometry(0.07, 0.07, 2.4, 6), [0, 9.2, 0]), "#ffd166"),
          paint(place(new ConeGeometry(0.45, 1.5, 3), [0.75, 10, 0], [0, 0, -Math.PI / 2]), "#3a86ff"),
          paint(place(new CircleGeometry(1.7, 24, 0, Math.PI), [0, 0.8, 5.65]), "#2b0a3d"),
        ]),
      ),
    [],
  );
  const lights = useMemo<V3[]>(
    () =>
      Array.from({ length: 48 }, (_, i) => {
        const a = (i / 48) * Math.PI * 2;
        return [Math.cos(a) * 6, 3.45, Math.sin(a) * 6];
      }),
    [],
  );
  return (
    <group position={position}>
      <mesh geometry={geo} material={mat()} />
      <TwinkleLights points={lights} size={0.8} />
    </group>
  );
}

const FLAGS = ["#ff4d6d", "#ffd166", "#4cc9f0", "#80ed99", "#c77dff", "#ff9e00"];

export function Bunting({ from, to, sag, count }: { from: V3; to: V3; sag: number; count: number }) {
  const flag = useMemo(
    () =>
      cached("geo:flag", () => {
        const s = new Shape();
        s.moveTo(-0.34, 0);
        s.lineTo(0.34, 0);
        s.lineTo(0, -0.85);
        s.closePath();
        return new ShapeGeometry(s);
      }),
    [],
  );
  const flagMat = useMemo(() => cached("mat:flag", () => new MeshStandardMaterial({ side: DoubleSide, roughness: 0.6, emissive: "#2a1040" })), []);
  const transforms = useMemo<Matrix4[]>(() => {
    const pts = swag(from, to, sag, count);
    return pts.map((p, i) => {
      const n = pts[Math.min(i + 1, pts.length - 1)];
      const prev = pts[Math.max(i - 1, 0)];
      const slope = Math.atan2(n[1] - prev[1], n[0] - prev[0]);
      return matrix(p, [Math.sin(i) * 0.2, 0, slope]);
    });
  }, [from, to, sag, count]);
  return (
    <group>
      <Instances geometry={flag} material={flagMat} transforms={transforms} colors={FLAGS} />
      <StringLights from={[from[0], from[1] + 0.05, from[2] + 0.05]} to={[to[0], to[1] + 0.05, to[2] + 0.05]} sag={sag} count={18} size={0.45} />
    </group>
  );
}

const beamVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const beamFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uPower;
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    float edge = pow(abs(dot(vN, vV)), 2.0);
    float a = pow(vUv.y, 1.4) * edge * 0.32 * uPower;
    gl_FragColor = vec4(uColor, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function LightBeams({ power = 1 }: { power?: number }) {
  const beams = useMemo(() => {
    const geo = new ConeGeometry(2.4, 24, 32, 1, true);
    geo.rotateX(Math.PI);
    geo.translate(0, 12, 0);
    return [
      { x: -13, z: -13, c: "#ff4dff" },
      { x: 13, z: -13, c: "#4cc9f0" },
      { x: -6, z: -18, c: "#ffd166" },
      { x: 6, z: -18, c: "#80ed99" },
    ].map((b) => ({
      ...b,
      geo,
      mat: new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        blending: AdditiveBlending,
        uniforms: { uColor: { value: new Color(b.c) }, uPower: { value: 1 } },
        vertexShader: beamVertex,
        fragmentShader: beamFragment,
      }),
    }));
  }, []);
  const refs = useRef<(Group | null)[]>([]);
  useEffect(
    () => () => {
      beams[0].geo.dispose();
      beams.forEach((b) => b.mat.dispose());
    },
    [beams],
  );
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    refs.current.forEach((g, i) => {
      if (!g) return;
      g.rotation.z = Math.sin(t * (0.5 + i * 0.11) + i * 1.9) * 0.45;
      g.rotation.x = Math.sin(t * 0.37 + i) * 0.18;
      beams[i].mat.uniforms.uPower.value += (power - beams[i].mat.uniforms.uPower.value) * 0.05;
    });
  });
  return (
    <group>
      {beams.map((b, i) => (
        <group key={i} ref={(g) => void (refs.current[i] = g)} position={[b.x, -1, b.z]}>
          <mesh geometry={b.geo} material={b.mat} />
        </group>
      ))}
    </group>
  );
}

export function Cannon({ position, aim }: { position: V3; aim: number }) {
  const geo = useMemo(
    () =>
      cached("geo:cannon", () =>
        merge([
          paint(place(new CylinderGeometry(0.55, 0.4, 1.8, 24), [0, 0.9, 0]), "#8338ec"),
          paint(place(new TorusGeometry(0.56, 0.09, 8, 28), [0, 1.78, 0], [Math.PI / 2, 0, 0]), "#ffd166"),
          paint(place(new TorusGeometry(0.49, 0.06, 8, 28), [0, 1.15, 0], [Math.PI / 2, 0, 0]), "#ffd166"),
          paint(place(new SphereGeometry(0.41, 20, 14), [0, 0.02, 0]), "#8338ec"),
        ]),
      ),
    [],
  );
  const base = useMemo(
    () =>
      cached("geo:cannonBase", () =>
        merge(
          [-0.55, 0.55].flatMap((z) => [
            paint(place(new TorusGeometry(0.45, 0.11, 10, 28), [0, 0.45, z]), "#ff4d6d"),
            paint(place(new CylinderGeometry(0.12, 0.12, 0.2, 12), [0, 0.45, z], [Math.PI / 2, 0, 0]), "#ffd166"),
          ]),
        ),
      ),
    [],
  );
  return (
    <group position={position}>
      <mesh geometry={base} material={mat()} castShadow />
      <group position={[0, 0.65, 0]} rotation={[0, 0, aim]}>
        <mesh geometry={geo} material={mat()} castShadow />
      </group>
    </group>
  );
}

/** Where confetti leaves a cannon */
export function muzzle(position: V3, aim: number): V3 {
  const v = new Vector3(0, 2, 0).applyAxisAngle(new Vector3(0, 0, 1), aim);
  return [position[0] + v.x, position[1] + 0.65 + v.y, position[2]];
}
