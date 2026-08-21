/**
 * Background Component — Layer 0
 *
 * Renders a dark gradient background with a subtle geometric grid that
 * slowly drifts to add visual interest. Uses pure Remotion frame math
 * (interpolate) — no CSS animations.
 */
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";

interface BackgroundProps {
  currentTimeMs: number;
  fps: number;
}

export const Background: React.FC<BackgroundProps> = ({ currentTimeMs }) => {
  // Convert ms to minutes for slow drift (0.5px per frame)
  const driftOffset = interpolate(
    Math.sin(currentTimeMs / 1000),
    [-1, 1],
    [0, 8],
    { extrapolateLeft: "extend", extrapolateRight: "extend" }
  );

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(165deg, #0a0a0f 0%, #1a1a2e 100%)",
        zIndex: 0,
      }}
    >
      {/* Subtle geometric grid pattern */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          backgroundImage: `
            radial-gradient(circle at 20% 30%, rgba(0, 210, 255, 0.03) 1px, transparent 1px),
            radial-gradient(circle at 80% 70%, rgba(255, 209, 102, 0.03) 1px, transparent 1px)
          `,
          backgroundSize: "60px 60px",
          transform: `translate(${driftOffset}px, ${-driftOffset}px)`,
          zIndex: 0,
        }}
      />
    </AbsoluteFill>
  );
};
