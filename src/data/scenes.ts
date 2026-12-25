export type SceneId = "entrance" | "reveal" | "wonderland" | "carnival" | "message" | "finale";

export type TransitionKind = "snow" | "balloons" | "ornament" | "clouds" | "stars";

export interface SceneMeta {
  id: SceneId;
  label: string;
  icon: string;
  /** Transition used when arriving in this scene */
  transition: TransitionKind;
}

export const SCENES: SceneMeta[] = [
  { id: "entrance", label: "The Village", icon: "🏘️", transition: "stars" },
  { id: "reveal", label: "The Reveal", icon: "🎈", transition: "snow" },
  { id: "wonderland", label: "Wonderland", icon: "🎄", transition: "ornament" },
  { id: "carnival", label: "The Carnival", icon: "🎂", transition: "balloons" },
  { id: "message", label: "Your Message", icon: "💌", transition: "clouds" },
  { id: "finale", label: "The Finale", icon: "🎆", transition: "stars" },
];
