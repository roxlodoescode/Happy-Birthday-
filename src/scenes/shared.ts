import { useThree } from "@react-three/fiber";
import { viewAt } from "../three/rig";

/** Visible world size at a given camera distance, used to fit 3D typography */
export function useViewportFit(distance: number) {
  const size = useThree((s) => s.size);
  const aspect = size.width / size.height;
  const view = viewAt(distance, aspect);
  return { ...view, aspect, portrait: aspect < 0.9 };
}
