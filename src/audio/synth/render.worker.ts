import { renderByKey } from "./render";

const scope = self as unknown as Worker;

scope.onmessage = (e: MessageEvent<{ key: string }>) => {
  const { key } = e.data;
  try {
    const out = renderByKey(key);
    if (!out) return scope.postMessage({ key, error: "unknown" });
    scope.postMessage({ key, ...out }, [out.left.buffer, out.right.buffer] as Transferable[]);
  } catch (err) {
    scope.postMessage({ key, error: String(err) });
  }
};
