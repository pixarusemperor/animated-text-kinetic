/**
 * LowerThird — Layer 2 Graphic Overlay
 *
 * Renders card headers, idea badges, and speaker labels that pop up
 * adjacent to active text. Uses spring() entry animation for a natural
 * bounce effect. Positioned in the bottom-left with safe margins.
 */
import React from "react";
import { AbsoluteFill, spring, interpolate, useCurrentFrame } from "remotion";
import { VisualTrigger } from "../../types";

interface LowerThirdProps {
  trigger: VisualTrigger;
  isActive: boolean;
  currentTimeMs: number;
  fps: number;
}

export const LowerThird: React.FC<LowerThirdProps> = ({
  trigger,
  isActive,
  currentTimeMs,
  fps,
}) => {
  const frame = useCurrentFrame();
  const startFrame = Math.round((trigger.timestampMs / 1000) * fps);
  const endFrame = startFrame + fps * 3; // Visible for 3 seconds

  // Spring entry animation triggered when the trigger activates
  const springValue = spring({
    frame: frame - startFrame,
    fps,
    config: { damping: 15, stiffness: 200, mass: 0.8 },
  });

  // Fade out when trigger expires
  const fadeOut = isActive
    ? 1
    : interpolate(frame, [endFrame - fps, endFrame], [1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });

  const opacity = springValue * fadeOut;
  const scale = 0.9 + 0.1 * springValue;
  const yOffset = 50 * (1 - springValue);

  const title = trigger.data?.title || "Titre";
  const subtitle = trigger.data?.subtitle;

  if (!isActive && frame > endFrame + fps) return null;

  return (
    <AbsoluteFill
      style={{
        zIndex: 2,
        pointerEvents: "none",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "flex-start",
        padding: "0 40px",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          position: "absolute",
          bottom: "80px",
          left: "60px",
          background: "rgba(15, 23, 42, 0.85)",
          border: "1px solid #00d2ff",
          borderRadius: "8px",
          padding: "12px 20px",
          backdropFilter: "blur(4px)",
          opacity,
          transform: `scale(${scale}) translateY(${yOffset}px)`,
        }}
      >
        <div style={{ color: "#00d2ff", fontSize: "18px", fontWeight: 700 }}>
          {title}
        </div>
        {subtitle && (
          <div style={{ color: "#e0e0e0", fontSize: "14px", marginTop: "4px", opacity: 0.8 }}>
            {subtitle}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

