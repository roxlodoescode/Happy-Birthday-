import { useEffect } from "react";

/** Frees GPU resources a component created, when it unmounts (keeps replays lean) */
export function useDispose(...items: { dispose: () => void }[]) {
  useEffect(() => () => items.forEach((i) => i.dispose()), items);
}
