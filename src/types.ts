/**
 * Shared TypeScript interfaces for the animated-text pipeline.
 * These types define the data structures that flow between the 3 pipeline stages.
 */

/** A single word with its precise audio timing (milliseconds). */
export interface WordTiming {
  word: string;
  startMs: number;
  endMs: number;
}

/** A visual trigger that fires at a specific timestamp during the video. */
export interface VisualTrigger {
  timestampMs: number;
  type: "card_title" | "image_pop" | "lower_third" | "bg_color_shift";
  data: {
    title?: string;
    subtitle?: string;
    imageSrc?: string;
    bgColor?: string;
  };
}

/** A section of the script (e.g., Hook, Problem, Solution). */
export interface ScriptSection {
  id: string;
  order: number;
  label: string;
  text: string;
  visualTriggers: VisualTrigger[];
}

/**
 * The complete specification for a video, produced by Stage 1 & 2 and
 * consumed by Stage 3 (Remotion renderer).
 */
export interface VideoSpec {
  topic: string;
  title: string;
  language: string;
  script: string;
  sections: ScriptSection[];
  audioPath: string;
  wordTimings: WordTiming[];
  visualTriggers: VisualTrigger[];
  durationInFrames: number;
  fps: number;
}
