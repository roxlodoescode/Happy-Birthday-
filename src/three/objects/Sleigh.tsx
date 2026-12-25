import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Shape,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { cached, merge, paint, place } from "../utils";
import { Glow } from "./Lights";
import { useDispose } from "../useDispose";

const mat = () => cached("mat:sleigh", () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }));

const reindeerBody = () =>
  cached("geo:deer", () => {
    const fur = "#9a6440";
    const antler = "#e9cfa3";
    return merge([
      paint(place(new CapsuleGeometry(0.3, 0.72, 6, 12), [0, 0, 0], [0, 0, Math.PI / 2]), fur),
      paint(place(new CylinderGeometry(0.13, 0.18, 0.55, 10), [0.52, 0.3, 0], [0, 0, -0.7]), fur),
      paint(place(new SphereGeometry(0.22, 14, 12), [0.74, 0.55, 0], undefined, [1.15, 1, 0.95]), fur),
      paint(place(new SphereGeometry(0.12, 10, 8), [0.95, 0.48, 0]), "#caa27a"),
      paint(place(new SphereGeometry(0.035, 8, 6), [0.86, 0.64, 0.14]), "#111111"),
      paint(place(new SphereGeometry(0.035, 8, 6), [0.86, 0.64, -0.14]), "#111111"),
      paint(place(new SphereGeometry(0.09, 8, 6), [-0.68, 0.14, 0]), "#f3e6d4"),
      ...[1, -1].flatMap((s) => [
        paint(place(new ConeGeometry(0.06, 0.2, 6), [0.66, 0.74, s * 0.18], [s * 0.6, 0, 0.3]), fur),
        paint(place(new CylinderGeometry(0.028, 0.038, 0.6, 6), [0.68, 0.99, s * 0.14], [s * 0.35, 0, 0.25]), antler),
        paint(place(new CylinderGeometry(0.018, 0.026, 0.3, 5), [0.76, 1.06, s * 0.16], [0, 0, -0.8]), antler),
        paint(place(new CylinderGeometry(0.018, 0.026, 0.26, 5), [0.56, 1.17, s * 0.2], [0, 0, 0.9]), antler),
      ]),
      paint(place(new TorusGeometry(0.17, 0.035, 6, 18), [0.5, 0.26, 0], [0, Math.PI / 2, -0.7]), "#d62839"),
    ]);
  });

const legGeo = () =>
  cached("geo:leg", () =>
    merge([
      paint(place(new CylinderGeometry(0.065, 0.045, 0.55, 6), [0, -0.27, 0]), "#7a4a2e"),
      paint(place(new SphereGeometry(0.058, 6, 5), [0, -0.56, 0]), "#2b1b12"),
    ]),
  );

function Reindeer({ position, red }: { position: [number, number, number]; red?: boolean }) {
  const legs = useRef<(Group | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 9 + position[0];
    legs.current.forEach((l, i) => {
      if (l) l.rotation.z = Math.sin(t + (i < 2 ? 0 : Math.PI) + (i % 2) * 0.5) * 0.7;
    });
  });
  return (
    <group position={position}>
      <mesh geometry={reindeerBody()} material={mat()} />
      {[
        [0.38, 0.17],
        [0.38, -0.17],
        [-0.38, 0.17],
        [-0.38, -0.17],
      ].map(([x, z], i) => (
        <group key={i} ref={(g) => void (legs.current[i] = g)} position={[x, -0.12, z]}>
          <mesh geometry={legGeo()} material={mat()} />
        </group>
      ))}
      {red && (
        <>
          <mesh position={[1.07, 0.5, 0]}>
            <sphereGeometry args={[0.075, 10, 8]} />
            <meshBasicMaterial color={[4, 0.25, 0.2]} toneMapped={false} />
          </mesh>
          <Glow position={[1.08, 0.5, 0]} color="#ff3b30" size={1.1} />
        </>
      )}
    </group>
  );
}

const sleighBody = () =>
  cached("geo:sleigh", () => {
    const side = new Shape();
    side.moveTo(-1.15, 0.85);
    side.quadraticCurveTo(-1.35, -0.05, -0.6, -0.05);
    side.lineTo(0.6, -0.05);
    side.quadraticCurveTo(1.25, 0.0, 1.15, 0.7);
    side.quadraticCurveTo(0.9, 0.28, 0.4, 0.36);
    side.lineTo(-0.55, 0.36);
    side.quadraticCurveTo(-0.85, 0.45, -1.15, 0.85);
    const panel = (z: number) => {
      const g = new ExtrudeGeometry(side, { depth: 0.09, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
      g.translate(0, 0, z - 0.045);
      return paint(g, "#c1121f");
    };
    const runner = (z: number) => {
      const curve = new CatmullRomCurve3(
        [
          [-1.35, -0.42],
          [-0.6, -0.45],
          [0.6, -0.45],
          [1.3, -0.32],
          [1.45, 0.02],
          [1.22, 0.08],
        ].map(([x, y]) => new Vector3(x, y, z)),
      );
      return paint(new TubeGeometry(curve, 40, 0.05, 8), "#ffd166");
    };
    return merge([
      panel(0.5),
      panel(-0.5),
      paint(place(new BoxGeometry(1.7, 0.1, 1), [0, 0.0, 0]), "#8a0f19"),
      runner(0.45),
      runner(-0.45),
      ...[-0.55, 0.55].flatMap((x) => [0.45, -0.45].map((z) => paint(place(new CylinderGeometry(0.035, 0.035, 0.42, 6), [x, -0.24, z]), "#ffd166"))),
      // gift sack
      paint(place(new SphereGeometry(0.52, 18, 14), [-0.62, 0.55, 0], undefined, [1, 1.1, 0.95]), "#2d6a4f"),
      paint(place(new ConeGeometry(0.2, 0.3, 10), [-0.62, 1.18, 0]), "#2d6a4f"),
      paint(place(new TorusGeometry(0.14, 0.04, 6, 16), [-0.62, 1.05, 0], [Math.PI / 2, 0, 0]), "#ffd166"),
      paint(place(new BoxGeometry(0.28, 0.28, 0.28), [-0.2, 0.92, 0.18], [0.3, 0.4, 0.2]), "#3a86ff"),
      // santa
      paint(place(new SphereGeometry(0.38, 18, 14), [0.22, 0.56, 0], undefined, [1, 1.12, 1]), "#e5383b"),
      paint(place(new TorusGeometry(0.36, 0.05, 8, 24), [0.22, 0.47, 0], [Math.PI / 2, 0, 0]), "#1b1b1b"),
      paint(place(new SphereGeometry(0.22, 16, 12), [0.24, 1.08, 0]), "#f4c4a0"),
      paint(place(new SphereGeometry(0.2, 14, 10), [0.36, 0.96, 0], undefined, [0.8, 0.9, 1.1]), "#ffffff"),
      paint(place(new ConeGeometry(0.21, 0.46, 14), [0.14, 1.4, 0], [0, 0, 0.45]), "#e5383b"),
      paint(place(new SphereGeometry(0.075, 8, 8), [-0.01, 1.61, 0]), "#ffffff"),
      paint(place(new TorusGeometry(0.19, 0.055, 8, 20), [0.22, 1.21, 0], [Math.PI / 2 - 0.2, 0.2, 0]), "#ffffff"),
    ]);
  });

const TRAIL = 110;

function Trail({ source }: { source: React.RefObject<Group | null> }) {
  const dpr = useThree((s) => s.viewport.dpr);
  const geo = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(TRAIL * 3), 3));
    g.setAttribute("aAge", new BufferAttribute(new Float32Array(TRAIL).fill(1), 1));
    return g;
  }, []);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uSize: { value: 6 } },
        vertexShader: /* glsl */ `
          attribute float aAge;
          uniform float uSize;
          varying float vA;
          void main() {
            vA = 1.0 - aAge;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = uSize * (0.3 + vA) * (30.0 / -mv.z);
          }
        `,
        fragmentShader: /* glsl */ `
          varying float vA;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            gl_FragColor = vec4(vec3(1.0, 0.82, 0.45) * 2.2, smoothstep(0.5, 0.0, d) * vA);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `,
      }),
    [],
  );
  useDispose(geo, material);
  const head = useRef(0);
  const tmp = useMemo(() => new Vector3(), []);
  useFrame((_, dt) => {
    const src = source.current;
    if (!src) return;
    material.uniforms.uSize.value = 7 * dpr;
    const pos = geo.getAttribute("position") as BufferAttribute;
    const age = geo.getAttribute("aAge") as BufferAttribute;
    for (let i = 0; i < TRAIL; i++) age.setX(i, Math.min(1, age.getX(i) + dt * 0.55));
    for (let k = 0; k < 2; k++) {
      const i = head.current;
      head.current = (head.current + 1) % TRAIL;
      src.localToWorld(tmp.set(-1.4 - Math.random() * 0.6, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.7));
      pos.setXYZ(i, tmp.x, tmp.y, tmp.z);
      age.setX(i, src.visible ? 0 : 1);
    }
    pos.needsUpdate = true;
    age.needsUpdate = true;
  });
  return <points geometry={geo} material={material} frustumCulled={false} />;
}

/**
 * Santa flies a great ellipse across the sky.
 * `start` = cue timestamp (0 hides the sleigh).
 */
export function SantaSleigh({ start, center = [0, 14, -14], radius = [24, 10], scale = 1, speed = 0.32, phase = -0.15 }: { start: number; center?: [number, number, number]; radius?: [number, number]; scale?: number; speed?: number; phase?: number }) {
  const ref = useRef<Group>(null);
  const reins = useMemo(() => new MeshBasicMaterial({ color: "#3a2416" }), []);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    g.visible = start > 0;
    if (!start) return;
    const th = (performance.now() / 1000 - start) * speed + phase;
    const at = (a: number) => [center[0] - radius[0] * Math.cos(a), center[1] + Math.sin(a * 2) * 1.4, center[2] + radius[1] * Math.sin(a)] as const;
    const p = at(th);
    const q = at(th + 0.02);
    g.position.set(...p);
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const dz = q[2] - p[2];
    g.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz)) + Math.sin(th * 20) * 0.03, "YXZ");
  });
  return (
    <>
      <group ref={ref} scale={scale} visible={false}>
        <mesh geometry={sleighBody()} material={mat()} />
        <Reindeer position={[2.45, 0.2, 0]} />
        <Reindeer position={[4.3, 0.38, 0]} />
        <Reindeer position={[6.15, 0.56, 0]} red />
        {[0.22, -0.22].map((z) => (
          <mesh key={z} material={reins} position={[3.6, 0.62, z]} rotation={[0, 0, -Math.PI / 2 + 0.07]}>
            <cylinderGeometry args={[0.012, 0.012, 5.3, 4]} />
          </mesh>
        ))}
        <Glow position={[0, 0.4, 0]} color="#ffd27a" size={4} opacity={0.35} />
      </group>
      <Trail source={ref} />
    </>
  );
}
