import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  Euler,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Quaternion,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { useStore } from "../../state/store";
import { cached, merge, place, rng } from "../utils";

type V3 = [number, number, number];

export const BALLOON_COLORS = ["#ff4d6d", "#ffb703", "#3a86ff", "#8338ec", "#06d6a0", "#ff70a6", "#fb5607"];

export const balloonGeometry = () =>
  cached("geo:balloon", () => {
    const profile = [
      [0.0, -1.06],
      [0.12, -1.02],
      [0.3, -0.9],
      [0.62, -0.6],
      [0.86, -0.18],
      [0.95, 0.25],
      [0.87, 0.68],
      [0.64, 1.0],
      [0.34, 1.18],
      [0.0, 1.24],
    ].map(([x, y]) => new Vector2(x, y));
    const body = new LatheGeometry(new CatmullRomCurve3(profile.map((p) => new Vector3(p.x, p.y, 0))).getPoints(18).map((p) => new Vector2(Math.max(0, p.x), p.y)), 20);
    const knot = place(new ConeGeometry(0.13, 0.18, 7), [0, -1.13, 0]);
    return merge([body, knot]);
  });

const stringGeometry = () =>
  cached("geo:string", () => {
    const curve = new CatmullRomCurve3([
      new Vector3(0, -1.18, 0),
      new Vector3(0.12, -1.8, 0.04),
      new Vector3(-0.1, -2.45, -0.03),
      new Vector3(0.06, -3.2, 0),
    ]);
    return new TubeGeometry(curve, 14, 0.014, 3);
  });

export const balloonMaterial = (quality: "high" | "low") =>
  cached(`mat:balloon:${quality}`, () =>
    quality === "high"
      ? new MeshPhysicalMaterial({ roughness: 0.22, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.2 })
      : new MeshStandardMaterial({ roughness: 0.18, metalness: 0.1, envMapIntensity: 1.3 }),
  );

export interface BalloonSpec {
  p: V3;
  s: number;
  color: string;
  phase: number;
}

/** Scatter balloons in a box, keeping a clear corridor around the view axis */
export function scatterBalloons(n: number, min: V3, max: V3, clear = 0, seed = 5, colors = BALLOON_COLORS, clearY = clear * 0.7): BalloonSpec[] {
  const r = rng(seed);
  const out: BalloonSpec[] = [];
  let guard = 0;
  while (out.length < n && guard++ < n * 30) {
    const p: V3 = [min[0] + r() * (max[0] - min[0]), min[1] + r() * (max[1] - min[1]), min[2] + r() * (max[2] - min[2])];
    if (Math.abs(p[0]) < clear && Math.abs(p[1] - 1) < clearY) continue;
    out.push({ p, s: 0.6 + r() * 0.55, color: colors[out.length % colors.length], phase: r() * 10 });
  }
  return out;
}

interface FieldProps {
  items: BalloonSpec[];
  /** upward speed; balloons wrap between riseFrom and riseTo */
  rise?: number;
  riseRange?: [number, number];
  /** Cue timestamp: balloons launch upwards after this moment */
  release?: number;
  strings?: boolean;
  bob?: number;
}

export function BalloonField({ items, rise = 0, riseRange = [-12, 22], release = 0, strings = true, bob = 0.28 }: FieldProps) {
  const quality = useStore((s) => s.quality);
  const bodies = useRef<InstancedMesh>(null);
  const lines = useRef<InstancedMesh>(null);
  const stringMat = useMemo(() => cached("mat:string", () => new MeshBasicMaterial({ color: "#f6f1ff", transparent: true, opacity: 0.6 })), []);
  const tmp = useMemo(() => ({ m: new Matrix4(), q: new Quaternion(), e: new Euler(), p: new Vector3(), s: new Vector3() }), []);

  useLayoutEffect(() => {
    const c = new Color();
    items.forEach((b, i) => bodies.current!.setColorAt(i, c.set(b.color)));
    if (bodies.current!.instanceColor) bodies.current!.instanceColor.needsUpdate = true;
  }, [items]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const lift = release ? Math.max(0, performance.now() / 1000 - release) : 0;
    const [lo, hi] = riseRange;
    items.forEach((b, i) => {
      let y = b.p[1] + Math.sin(t * 0.9 + b.phase) * bob;
      if (rise) y = lo + ((((b.p[1] - lo + t * rise * (0.6 + (b.phase % 1) * 0.8)) % (hi - lo)) + (hi - lo)) % (hi - lo));
      if (release) y += lift * lift * (0.5 + (b.phase % 1) * 0.6);
      tmp.p.set(b.p[0] + Math.sin(t * 0.5 + b.phase) * 0.22, y, b.p[2]);
      tmp.e.set(Math.sin(t * 0.7 + b.phase) * 0.07, t * 0.2 + b.phase, Math.sin(t * 0.8 + b.phase * 2) * 0.11);
      tmp.m.compose(tmp.p, tmp.q.setFromEuler(tmp.e), tmp.s.setScalar(b.s));
      bodies.current!.setMatrixAt(i, tmp.m);
      lines.current?.setMatrixAt(i, tmp.m);
    });
    bodies.current!.instanceMatrix.needsUpdate = true;
    if (lines.current) lines.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={bodies} args={[balloonGeometry(), balloonMaterial(quality), items.length]} frustumCulled={false} />
      {strings && <instancedMesh ref={lines} args={[stringGeometry(), stringMat, items.length]} frustumCulled={false} />}
    </group>
  );
}
