/**
 * ImagePop — Layer 2 Graphic Overlay
 *
 * Renders pop-up cards, books, badges, and icon overlays that enter with
 * a spring bounce animation. Positioned in the right column (50% width)
 * to avoid obscuring active text on the left.
 */
import React from "react";
import { AbsoluteFill, spring, interpolate } from "remotion";
import { VisualTrigger } from "../../types";
import { useCurrentFrame } from "remotion";

interface ImagePopProps {
  trigger: VisualTrigger;
  isActive: boolean;
  currentTimeMs: number;
  fps: number;
}

export const ImagePop: React.FC<ImagePopProps> = ({
  trigger,
  isActive,
  fps,
}) => {
  const frame = useCurrentFrame();
  const startFrame = Math.round((trigger.timestampMs / 1000) * fps);
  const endFrame = startFrame + fps * 3;

  // Spring bounce entry: scale 0.8 -> 1.1 -> 1.0
  const springValue = spring({
    frame: frame - startFrame,
    fps,
    config: {
      damping: 10,
      stiffness: 300,
      mass: 0.8,
    },
  });

  // Fade out after trigger window expires
  const fadeOut = isActive
    ? 1
    : interpolate(
        frame,
        [endFrame - fps, endFrame],
        [1, 0],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
      );

  const opacity = Math.min(springValue * 2, 1) * fadeOut;
  const scale = 0.8 + 0.3 * springValue;

  const imageSrc = trigger.data?.imageSrc;
  const title = trigger.data?.title || "Illustration";

  // 2-column layout: text on left (50%), graphic on right (50%)
  return (
    <AbsoluteFill
      style={{
        zIndex: 2,
        pointerEvents: "none",
        display: "flex",
        justifyContent: "flex-end",
        alignItems: "center",
        padding: "0 60px",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          position: "absolute",
          right: "40px",
          bottom: "120px",
          width: "360px",
          height: "280px",
          opacity,
          transform: `scale(${scale})`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "rgba(10, 10, 15, 0.6)",
          border: "1px solid rgba(0, 210, 255, 0.3)",
          borderRadius: "12px",
          overflow: "hidden",
          backdropFilter: "blur(2px)",
        }}
      >
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={title}
            style={{ width: "100%", height: "100%", objectFit: "contain", padding: "12px" }}
          />
        ) : (
          // Fallback: SVG placeholder with title
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#00d2ff",
              fontSize: "20px",
              fontWeight: 600,
              textAlign: "center",
              padding: "12px",
            }}
          >
            <svg
              width="120"
              height="120"
              viewBox="0 0 120 120"
              style={{ marginRight: "12px" }}
            >
              <rect x="10" y="10" width="100" height="100" rx="16" fill="none" stroke="#00d2ff" strokeWidth="2" />
              <circle cx="60" cy="50" r="20" fill="#00d2ff" opacity="0.3" />
              <rect x="30" y="75" width="60" height="12" rx="6" fill="#00d2ff" opacity="0.5" />
            </svg>
            {title}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
