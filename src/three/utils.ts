import {
  BufferAttribute,
  BufferGeometry,
  Color,
  ColorRepresentation,
  Euler,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const store = new Map<string, unknown>();
/** Build once, reuse across scene mounts (keeps replays & transitions fast) */
export function cached<T>(key: string, make: () => T): T {
  if (!store.has(key)) store.set(key, make());
  return store.get(key) as T;
}

/** Deterministic random numbers so layouts stay art-directed between runs */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = <T,>(r: () => number, list: T[]) => list[Math.floor(r() * list.length)];
export const range = (r: () => number, a: number, b: number) => a + r() * (b - a);
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeOutBack = (t: number) => {
  const c = 2.2;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};

/** Give a geometry a flat vertex colour so many parts can be merged into one draw call */
export function paint(geo: BufferGeometry, color: ColorRepresentation, intensity = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const c = new Color(color).multiplyScalar(intensity);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(arr, i * 3);
  g.setAttribute("color", new BufferAttribute(arr, 3));
  g.deleteAttribute("uv");
  return g;
}

export function merge(parts: BufferGeometry[]) {
  const list = parts.map((p) => (p.index ? p.toNonIndexed() : p));
  const out = mergeGeometries(list, false);
  if (!out) throw new Error("Could not merge geometries");
  out.computeBoundingSphere();
  return out;
}

type V3 = [number, number, number];

/** Scale → rotate → translate a geometry in place */
export function place<G extends BufferGeometry>(geo: G, position: V3, rotation?: V3, scale?: V3 | number) {
  if (scale !== undefined) {
    const s = typeof scale === "number" ? [scale, scale, scale] : scale;
    geo.scale(s[0], s[1], s[2]);
  }
  if (rotation) geo.applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(...rotation)));
  geo.translate(...position);
  return geo;
}

export function matrix(position: V3, rotation: V3 = [0, 0, 0], scale: number | V3 = 1) {
  const s = typeof scale === "number" ? new Vector3(scale, scale, scale) : new Vector3(...scale);
  return new Matrix4().compose(new Vector3(...position), new Quaternion().setFromEuler(new Euler(...rotation)), s);
}
