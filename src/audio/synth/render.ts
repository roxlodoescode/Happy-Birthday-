import { TRACKS } from "./compositions";
import type { Rendered } from "./dsp";
import { AMBIENCE, SFX } from "./sfx";

/** key = "music:<scene>" | "sfx:<name>" | "amb:<name>" */
export function renderByKey(key: string): Rendered | null {
  const [kind, name] = key.split(":");
  const bank = kind === "music" ? TRACKS : kind === "sfx" ? SFX : AMBIENCE;
  return bank[name]?.() ?? null;
}
