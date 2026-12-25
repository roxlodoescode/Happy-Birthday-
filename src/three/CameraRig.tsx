import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { PerspectiveCamera, Vector2, Vector3 } from "three";
import { useStore } from "../state/store";
import { framing, rig } from "./rig";

export function CameraRig() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const look = useRef(new Vector3(0, 2, 0));
  const offset = useRef(new Vector2());
  const desired = useMemo(() => new Vector3(), []);
  const base = useMemo(() => new Vector3(0, 8, 40), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1);
    const aspect = size.width / size.height;
    const f = framing(aspect);
    const reduced = useStore.getState().reducedMotion;

    // landscape phones: step back a touch so headlines clear the top bar
    const short = size.height < 520 && aspect > 1.4 ? 1.1 : 1;
    desired.copy(rig.position).sub(rig.target).multiplyScalar(f.scale * rig.zoom * short).add(rig.target);
    if (!reduced) {
      const t = state.clock.elapsedTime;
      const amp = desired.distanceTo(rig.target) * 0.016 * rig.parallax;
      desired.x += state.pointer.x * amp * 1.6 + Math.sin(t * 0.23) * amp * 0.45;
      desired.y += state.pointer.y * amp * 0.6 + Math.sin(t * 0.31) * amp * 0.25;
    }

    const k = rig.snap ? 1 : 1 - Math.exp(-dt * 3.4);
    base.lerp(desired, k);
    look.current.lerp(rig.target, k);
    camera.position.copy(base);
    if (rig.shake > 0.002 && !reduced) {
      camera.position.x += (Math.random() - 0.5) * rig.shake;
      camera.position.y += (Math.random() - 0.5) * rig.shake;
      rig.shake *= Math.exp(-dt * 3.5);
    }
    camera.lookAt(look.current);

    offset.current.lerp(rig.offset, rig.snap ? 1 : 1 - Math.exp(-dt * 2.5));
    const shifted = Math.abs(offset.current.x) > 0.001 || Math.abs(offset.current.y) > 0.001;
    const fovChanged = Math.abs(camera.fov - f.fov) > 0.01;
    if (fovChanged) camera.fov = f.fov;
    if (shifted) {
      camera.setViewOffset(
        size.width,
        size.height,
        offset.current.x * size.width,
        offset.current.y * size.height,
        size.width,
        size.height,
      );
    } else if (camera.view?.enabled) {
      camera.clearViewOffset();
    } else if (fovChanged) {
      camera.updateProjectionMatrix();
    }
    rig.snap = false;
  });

  return null;
}
