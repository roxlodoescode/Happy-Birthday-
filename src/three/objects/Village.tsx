import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RingGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { cached, merge, paint, place, rng } from "../utils";
import { Glow, LIGHT_COLORS, TwinkleLights } from "./Lights";

type V3 = [number, number, number];

export interface HouseSpec {
  x: number;
  z: number;
  y?: number;
  rot: number;
  w: number;
  h: number;
  d: number;
  color: string;
  roof: string;
}

const SNOW = "#eef3ff";

function prism(points: [number, number][], depth: number) {
  const s = new Shape();
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
}

function buildVillage(houses: HouseSpec[]) {
  const solid: BufferGeometry[] = [];
  const glass: BufferGeometry[] = [];
  const lights: V3[] = [];
  const chimneys: Vector3[] = [];
  const glows: Vector3[] = [];
  const r = rng(42);

  houses.forEach((house) => {
    const { w, h, d, color, roof } = house;
    const rh = w * 0.48;
    const m = new Matrix4().makeRotationY(house.rot).setPosition(house.x, house.y ?? 0, house.z);
    const addSolid = (g: BufferGeometry, c: string) => solid.push(paint(g, c).applyMatrix4(m));
    const addGlass = (g: BufferGeometry, c: string, i = 1.9) => glass.push(paint(g, c, i).applyMatrix4(m));

    addSolid(place(new RoundedBoxGeometry(w, h, d, 2, 0.08), [0, h / 2, 0]), color);
    addSolid(place(prism([[-w / 2 - 0.35, 0], [0, rh], [w / 2 + 0.35, 0]], d + 0.5), [0, h, 0]), roof);
    addSolid(
      place(
        prism(
          [
            [-w / 2 - 0.46, -0.02],
            [0, rh + 0.24],
            [w / 2 + 0.46, -0.02],
            [w / 2 + 0.3, -0.13],
            [0, rh],
            [-w / 2 - 0.3, -0.13],
          ],
          d + 0.66,
        ),
        [0, h, 0],
      ),
      SNOW,
    );
    // chimney
    addSolid(place(new BoxGeometry(0.42, rh * 0.95, 0.42), [w * 0.24, h + rh * 0.62, -d * 0.18]), "#8d3b2f");
    addSolid(place(new BoxGeometry(0.54, 0.14, 0.54), [w * 0.24, h + rh * 1.13, -d * 0.18]), SNOW);
    chimneys.push(new Vector3(w * 0.24, h + rh * 1.3, -d * 0.18).applyMatrix4(m));
    // door + wreath
    addSolid(place(new BoxGeometry(0.62, 1.08, 0.1), [0, 0.54, d / 2 + 0.02]), "#6b3a20");
    addSolid(place(new SphereGeometry(0.045, 8, 8), [0.18, 0.52, d / 2 + 0.1]), "#ffd166");
    addSolid(place(new TorusGeometry(0.17, 0.06, 8, 20), [0, 0.82, d / 2 + 0.09]), "#1f7a45");
    addSolid(place(new SphereGeometry(0.07, 8, 8), [0, 0.64, d / 2 + 0.15]), "#e63946");
    // front windows with frames
    const window = (x: number, y: number, z: number, ry: number, ww = 0.56, wh = 0.62) => {
      const local = (g: BufferGeometry, dx: number, dy: number, dz: number) => {
        place(g, [dx, dy, dz]);
        return place(g, [x, y, z], [0, ry, 0]);
      };
      const warm = r() > 0.3 ? "#ffb547" : "#ffd27a";
      addGlass(local(new PlaneGeometry(ww, wh), 0, 0, 0.035), warm);
      addSolid(local(new BoxGeometry(ww + 0.14, 0.08, 0.09), 0, wh / 2 + 0.03, 0.03), "#fff7ea");
      addSolid(local(new BoxGeometry(ww + 0.22, 0.1, 0.18), 0, -wh / 2 - 0.04, 0.06), SNOW);
      addSolid(local(new BoxGeometry(0.08, wh, 0.09), -ww / 2 - 0.02, 0, 0.03), "#fff7ea");
      addSolid(local(new BoxGeometry(0.08, wh, 0.09), ww / 2 + 0.02, 0, 0.03), "#fff7ea");
      addSolid(local(new BoxGeometry(0.035, wh, 0.05), 0, 0, 0.05), "#8a5a3a");
      addSolid(local(new BoxGeometry(ww, 0.035, 0.05), 0, 0, 0.05), "#8a5a3a");
    };
    window(-w * 0.31, h * 0.56, d / 2, 0);
    window(w * 0.31, h * 0.56, d / 2, 0);
    window(w / 2, h * 0.55, 0, Math.PI / 2);
    window(-w / 2, h * 0.55, 0, -Math.PI / 2);
    addGlass(place(new CircleGeometry(0.22, 18), [0, h + rh * 0.36, (d + 0.5) / 2 + 0.02]), "#ffc65c");
    glows.push(new Vector3(0, h * 0.55, d / 2 + 0.4).applyMatrix4(m));
    // snow drifts around the base
    for (let i = 0; i < 6; i++) {
      const sx = (i < 3 ? -1 : 1) * (w / 2 + 0.05);
      addSolid(place(new SphereGeometry(0.35 + r() * 0.25, 10, 8), [sx, -0.05, (r() - 0.5) * d], undefined, [1, 0.55, 1]), SNOW);
    }
    // eave lights along the gable
    const z = (d + 0.66) / 2 + 0.05;
    const gable: V3[] = [
      [-w / 2 - 0.42, h - 0.14, z],
      [0, h + rh - 0.02, z],
      [w / 2 + 0.42, h - 0.14, z],
    ];
    for (let s = 0; s < 2; s++) {
      const [a, b] = [gable[s], gable[s + 1]];
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3);
      for (let i = 0; i < n; i++) {
        const t = i / n;
        const p = new Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z).applyMatrix4(m);
        lights.push([p.x, p.y, p.z]);
      }
    }
  });

  return { solid: merge(solid), glass: merge(glass), lights, chimneys, glows };
}

const houseMat = () => cached("mat:house", () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }));
const glassMat = () => cached("mat:glass", () => new MeshBasicMaterial({ vertexColors: true, toneMapped: false }));

function Smoke({ sources }: { sources: Vector3[] }) {
  const PUFFS = 5;
  const ref = useRef<InstancedMesh>(null);
  const geo = useMemo(() => new SphereGeometry(0.22, 10, 8), []);
  const mat = useMemo(() => new MeshLambertMaterial({ color: "#b9c2f0", transparent: true, opacity: 0.32, depthWrite: false }), []);
  const tmp = useMemo(() => new Matrix4(), []);
  useFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    sources.forEach((s, i) => {
      for (let k = 0; k < PUFFS; k++) {
        const t = (clock.elapsedTime * 0.22 + k / PUFFS + i * 0.37) % 1;
        const sc = (0.4 + t * 1.5) * (1 - t * t);
        tmp.makeScale(sc, sc, sc).setPosition(s.x + t * t * 1.2 + Math.sin(t * 6 + i) * 0.15, s.y + t * 2.6, s.z);
        mesh.setMatrixAt(i * PUFFS + k, tmp);
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geo, mat, sources.length * PUFFS]} frustumCulled={false} />;
}

export function Houses({ houses, smoke = true }: { houses: HouseSpec[]; smoke?: boolean }) {
  const v = useMemo(() => buildVillage(houses), [houses]);
  return (
    <group>
      <mesh geometry={v.solid} material={houseMat()} castShadow receiveShadow />
      <mesh geometry={v.glass} material={glassMat()} />
      <TwinkleLights points={v.lights} colors={LIGHT_COLORS} size={0.36} speed={2} />
      {v.glows.map((g, i) => (
        <Glow key={i} position={g} color="#ff9d3b" size={3.4} opacity={0.28} />
      ))}
      {smoke && <Smoke sources={v.chimneys} />}
    </group>
  );
}

export function LampPosts({ spots }: { spots: V3[] }) {
  const parts = useMemo(
    () =>
      cached("geo:lamp", () =>
        merge([
          paint(place(new CylinderGeometry(0.07, 0.11, 2.4, 8), [0, 1.2, 0]), "#1e2a44"),
          paint(place(new CylinderGeometry(0.22, 0.28, 0.2, 10), [0, 0.1, 0]), "#1e2a44"),
          paint(place(new ConeGeometry(0.33, 0.3, 4), [0, 2.95, 0], [0, Math.PI / 4, 0]), "#1e2a44"),
          paint(place(new SphereGeometry(0.2, 8, 6), [0, 3.07, 0], undefined, [1, 0.45, 1]), SNOW),
          paint(place(new TorusGeometry(0.1, 0.035, 6, 12), [0, 2.38, 0], [Math.PI / 2, 0, 0]), "#c9a24b"),
        ]),
      ),
    [],
  );
  const lantern = useMemo(() => cached("geo:lantern", () => paint(new BoxGeometry(0.28, 0.38, 0.28), "#ffc96b", 2.4)), []);
  return (
    <group>
      {spots.map((p, i) => (
        <group key={i} position={p}>
          <mesh geometry={parts} material={houseMat()} castShadow />
          <mesh geometry={lantern} material={glassMat()} position={[0, 2.62, 0]} />
          <Glow position={[0, 2.62, 0]} color="#ffb347" size={2.6} opacity={0.6} />
        </group>
      ))}
    </group>
  );
}

export function Snowman({ position, rotation = 0, scale = 1 }: { position: V3; rotation?: number; scale?: number }) {
  const arm = useRef<Group>(null);
  const body = useMemo(
    () =>
      cached("geo:snowman", () =>
        merge([
          paint(place(new SphereGeometry(0.85, 24, 18), [0, 0.75, 0]), SNOW),
          paint(place(new SphereGeometry(0.62, 24, 18), [0, 1.85, 0]), SNOW),
          paint(place(new SphereGeometry(0.45, 24, 18), [0, 2.72, 0]), SNOW),
          paint(place(new SphereGeometry(0.055, 8, 8), [-0.15, 2.83, 0.41]), "#151a2d"),
          paint(place(new SphereGeometry(0.055, 8, 8), [0.15, 2.83, 0.41]), "#151a2d"),
          paint(place(new ConeGeometry(0.08, 0.42, 10), [0, 2.7, 0.62], [Math.PI / 2, 0, 0]), "#ff8c2b"),
          ...[0, 1, 2].map((i) => paint(place(new SphereGeometry(0.06, 8, 8), [0, 2.05 - i * 0.24, 0.62 - i * 0.015]), "#151a2d")),
          paint(place(new TorusGeometry(0.4, 0.11, 10, 24), [0, 2.36, 0], [Math.PI / 2, 0, 0]), "#e63946"),
          paint(place(new BoxGeometry(0.22, 0.7, 0.1), [0.28, 2.02, 0.5], [-0.2, 0, 0.15]), "#e63946"),
          paint(place(new CylinderGeometry(0.46, 0.46, 0.07, 18), [0, 3.08, 0], [0.08, 0, -0.1]), "#151a2d"),
          paint(place(new CylinderGeometry(0.3, 0.3, 0.5, 18), [0.03, 3.35, 0], [0.08, 0, -0.1]), "#151a2d"),
          paint(place(new CylinderGeometry(0.31, 0.31, 0.1, 18), [0.015, 3.18, 0], [0.08, 0, -0.1]), "#e63946"),
          paint(place(new CylinderGeometry(0.035, 0.045, 0.9, 6), [-0.92, 2.02, 0], [0, 0, 1.15]), "#5b3420"),
        ]),
      ),
    [],
  );
  const stick = useMemo(() => cached("geo:snowArm", () => paint(place(new CylinderGeometry(0.035, 0.045, 0.95, 6), [0, 0.45, 0]), "#5b3420")), []);
  useFrame(({ clock }) => {
    if (arm.current) arm.current.rotation.z = -0.6 + Math.sin(clock.elapsedTime * 4) * 0.35;
  });
  return (
    <group position={position} rotation={[0, rotation, 0]} scale={scale}>
      <mesh geometry={body} material={houseMat()} castShadow />
      <group ref={arm} position={[0.55, 1.95, 0]}>
        <mesh geometry={stick} material={houseMat()} />
      </group>
    </group>
  );
}

/** Smooth bell-shaped snowbank whose edges melt into the ground */
function hillGeometry() {
  return cached("geo:hill", () => {
    const g = new RingGeometry(0.001, 1, 72, 28);
    g.rotateX(-Math.PI / 2);
    const pos = g.getAttribute("position");
    const colors = new Float32Array(pos.count * 3);
    const low = new Color("#b3c1f4");
    const high = new Color("#e6ecff");
    const c = new Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const r = Math.min(1, Math.hypot(x, z));
      const bell = 0.5 + 0.5 * Math.cos(Math.PI * r);
      const bumps = 1 + Math.sin(x * 7 + z * 3) * 0.07 + Math.sin(z * 11 - x * 5) * 0.05;
      const y = Math.pow(bell, 0.85) * bumps;
      pos.setY(i, y);
      c.copy(low).lerp(high, Math.min(1, y)).toArray(colors, i * 3);
    }
    g.setAttribute("color", new BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  });
}

/** Rolling snow-covered hills for the horizon */
export function Hills({ items }: { items: [number, number, number, number, number][] }) {
  const mat = useMemo(() => cached("mat:hill", () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })), []);
  const geo = hillGeometry();
  return (
    <group>
      {items.map(([x, y, z, rx, ry], i) => (
        <mesh key={i} geometry={geo} material={mat} position={[x, y, z]} scale={[rx * 1.35, ry, rx]} />
      ))}
    </group>
  );
}
