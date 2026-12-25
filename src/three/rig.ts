/** Shared, mutable camera "goal" that GSAP animates and <CameraRig/> follows */
import gsap from "gsap";
import { Vector2, Vector3 } from "three";
import { useStore } from "../state/store";

type V3 = [number, number, number];

// follow wall-clock time even on slow devices, so the story stays in sync
gsap.ticker.lagSmoothing(0);

export const rig = {
  position: new Vector3(0, 8, 40),
  target: new Vector3(0, 2, 0),
  /** Screen-space shift (fraction of width/height); + moves content left/up */
  offset: new Vector2(0, 0),
  parallax: 1,
  /** Per-scene distance multiplier (e.g. closer framing on phones) */
  zoom: 1,
  shake: 0,
  snap: true,
};

/** Keeps compositions readable on portrait phones by widening & pulling back */
export function framing(aspect: number) {
  if (aspect >= 1.5) return { scale: 1, fov: 42 };
  if (aspect >= 1) {
    const k = (1.5 - aspect) / 0.5;
    return { scale: 1 + 0.16 * k, fov: 42 + 4 * k };
  }
  const k = Math.min(1, (1 - aspect) / 0.55);
  return { scale: 1.16 + 0.3 * k, fov: 46 + 13 * k };
}

/** Visible world size at `distance` from the camera (before portrait pull-back) */
export function viewAt(distance: number, aspect: number) {
  const f = framing(aspect);
  const height = 2 * distance * f.scale * Math.tan((f.fov * Math.PI) / 360);
  return { width: height * aspect, height };
}

/** A camera move waiting for the curtain to open */
let cancelPending: (() => void) | null = null;

function clearPending() {
  cancelPending?.();
  cancelPending = null;
}

export function snapCamera(position: V3, target: V3) {
  clearPending();
  gsap.killTweensOf(rig.position);
  gsap.killTweensOf(rig.target);
  rig.position.set(...position);
  rig.target.set(...target);
  rig.snap = true;
}

export function moveCamera(position: V3, target: V3, duration: number, ease = "power2.inOut") {
  clearPending();
  gsap.killTweensOf(rig.position);
  gsap.killTweensOf(rig.target);
  if (useStore.getState().reducedMotion) {
    rig.position.set(...position);
    rig.target.set(...target);
    return;
  }
  gsap.to(rig.position, { x: position[0], y: position[1], z: position[2], duration, ease });
  gsap.to(rig.target, { x: target[0], y: target[1], z: target[2], duration, ease });
}

/** Start a scene's cinematic move; reduced-motion users jump to the final frame */
export function shot(from: [V3, V3], to: [V3, V3], duration: number, ease?: string) {
  rig.offset.set(0, 0);
  rig.zoom = 1;
  if (useStore.getState().reducedMotion) {
    snapCamera(to[0], to[1]);
    return;
  }
  snapCamera(from[0], from[1]);
  const go = () => moveCamera(to[0], to[1], duration, ease);
  if (useStore.getState().curtain?.phase !== "closing") {
    go();
    return;
  }
  // hold the opening frame until the curtain lifts, so no movement is missed
  cancelPending = useStore.subscribe((s) => {
    if (s.curtain?.phase !== "closing") go();
  });
}
