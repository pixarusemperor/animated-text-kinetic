/**
 * MainComposition — Core Video Timeline & Audio Sync
 *
 * This is the root Remotion component that orchestrates all visual layers:
 *   Layer 0: Background (gradient grid)
 *   Layer 1: Page Container (full sentence in ghost state)
 *   Layer 2: Graphic Overlays (LowerThird, ImagePop)
 *   Layer 3: Kinetic Highlights (2-word active pairs)
 *
 * The component receives a full VideoSpec via inputProps, which includes
 * the audio path, word timings, and visual triggers.
 */
import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { VideoSpec, VisualTrigger } from "../types";
import { Background } from "./components/Background";
import { KineticText } from "./components/KineticText";
import { LowerThird } from "./components/LowerThird";
import { ImagePop } from "./components/ImagePop";

interface MainCompositionProps {
  videoSpec: VideoSpec;
}

export const MainComposition: React.FC<MainCompositionProps> = ({ videoSpec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentTimeMs = (frame / fps) * 1000;

  // Collect all visual triggers from the spec (top-level + per-section)
  const allTriggers: VisualTrigger[] = [
    ...(videoSpec.visualTriggers || []),
    ...videoSpec.sections.flatMap((s) => s.visualTriggers || []),
  ];

  return (
    <AbsoluteFill>
      {/* Layer 0: Background */}
      <Background currentTimeMs={currentTimeMs} fps={fps} />

      {/* Audio track (invisible, drives timing) */}
      <Audio src={staticFile("audio.wav")} />

      {/* Layer 1 + 3: Page Container + Kinetic Text Highlights */}
      <KineticText videoSpec={videoSpec} />

      {/* Layer 2: Graphic Overlays */}
      {allTriggers.map((trigger, i) => {
        const isActive =
          currentTimeMs >= trigger.timestampMs &&
          currentTimeMs < trigger.timestampMs + 3000;

        const common = {
          trigger,
          isActive,
          currentTimeMs,
          fps,
        };

        if (trigger.type === "lower_third") {
          return <LowerThird key={`lt-${i}`} {...common} />;
        }
        if (trigger.type === "image_pop") {
          return <ImagePop key={`ip-${i}`} {...common} />;
        }
        if (trigger.type === "card_title") {
          // Card titles are rendered by KineticText as page headers
          return null;
        }
        return null;
      })}
    </AbsoluteFill>
  );
};
