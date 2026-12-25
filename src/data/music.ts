/**
 * 🎵  Central audio configuration.
 *
 * By default every track is an ORIGINAL arrangement synthesised in the browser
 * (see src/audio/synth) — so there are no missing files and no licensing issues.
 * Carols used ("Jingle Bells", "Joy to the World") and "Happy Birthday to You"
 * are public-domain melodies.
 *
 * ── To use your own music ────────────────────────────────────────────────
 * Option A (bundled into the single HTML file):
 *     import myTrack from "../assets/audio/my-track.mp3";
 *     entrance: { ..., src: myTrack }
 * Option B (served next to index.html):
 *     put the file in  public/audio/  and set  src: "audio/my-track.mp3"
 * If a custom file fails to load, the built-in composition plays instead.
 */
import type { SceneId } from "./scenes";
import type { SfxName } from "./dialogues";

export type AmbienceId = "wind" | "fire";

export interface TrackConfig {
  /** Optional custom audio file that replaces the built-in composition */
  src?: string;
  volume: number;
  ambience?: AmbienceId;
  ambienceVolume?: number;
}

export const MUSIC: Record<SceneId, TrackConfig> = {
  entrance: { volume: 0.62, ambience: "wind", ambienceVolume: 0.35 },
  reveal: { volume: 0.55 },
  wonderland: { volume: 0.6, ambience: "fire", ambienceVolume: 0.45 },
  carnival: { volume: 0.6 },
  message: { volume: 0.58, ambience: "wind", ambienceVolume: 0.15 },
  finale: { volume: 0.66, ambience: "wind", ambienceVolume: 0.2 },
};

/** Optional custom sound-effect files, e.g. { pop: "audio/pop.mp3" } */
export const SFX_FILES: Partial<Record<SfxName, string>> = {};

export const SFX_VOLUME: Record<SfxName, number> = {
  whoosh: 0.45,
  bells: 0.5,
  chime: 0.4,
  sparkle: 0.35,
  pop: 0.5,
  confetti: 0.55,
  firework: 0.5,
  horn: 0.3,
  blow: 0.55,
  tada: 0.45,
};

export const CROSSFADE_SECONDS = 2;
export const DEFAULT_VOLUME = 0.8;
