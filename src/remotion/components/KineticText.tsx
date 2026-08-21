/**
 * KineticText — Dual-Tier Text Animation Engine (Layer 1 + Layer 3)
 *
 * Core visual engine implementing the dual-layer animation system:
 *
 * MICRO LEVEL (per-word, audio-synced):
 *   - Ghost State (t < startMs): opacity 0.3, light font, gray color
 *   - Active State (startMs <= t <= endMs): accent color (#FFD160), spring
 *     scale 1.0→1.12→1.0 (damping=12, stiffness=180), -4px Y lift
 *   - Past State (t > endMs): solid white, opacity 1.0, baseline scale 1.0
 *   - 2-word sliding window: highlight word[i] AND word[i+1] as a pair
 *
 * MACRO LEVEL (sentence page):
 *   - Words grouped into "pages" by gaps > 400ms between consecutive words
 *   - Slide-Up transition: exiting page slides up + fades; entering page
 *     slides from below + fades in (15-frame transition window)
 *
 * Uses ONLY Remotion frame math (useCurrentFrame, spring, interpolate).
 * NO CSS animations, NO setTimeout.
 */
import React from "react";
import { useCurrentFrame, useVideoConfig, AbsoluteFill, spring } from "remotion";
import { VideoSpec, WordTiming } from "../../types";

// Animation constants
const TRANSITION_FRAMES = 15; // 0.5s at 30fps
const GHOST_OPACITY = 0.3;
const ACTIVE_SCALE_AMOUNT = 0.12; // 12% scale pop
const Y_LIFT_PX = 4;

/** Group words into "Sentence Pages" based on silent gaps > 400ms. */
function groupWordsIntoPages(wordTimings: WordTiming[]): WordTiming[][] {
  if (wordTimings.length === 0) return [];

  const pages: WordTiming[][] = [];
  let currentPage: WordTiming[] = [wordTimings[0]];

  for (let i = 1; i < wordTimings.length; i++) {
    const gap = wordTimings[i].startMs - currentPage[currentPage.length - 1].endMs;
    if (gap > 400) {
      pages.push(currentPage);
      currentPage = [wordTimings[i]];
    } else {
      currentPage.push(wordTimings[i]);
    }
  }
  pages.push(currentPage);
  return pages;
}

/** Find which page is currently active based on currentTimeMs. */
function findCurrentPage(pages: WordTiming[][], currentTimeMs: number): number {
  for (let i = 0; i < pages.length; i++) {
    const pageStart = pages[i][0].startMs;
    const pageEnd = pages[i][pages[i].length - 1].endMs;
    if (currentTimeMs >= pageStart && currentTimeMs <= pageEnd) {
      return i;
    }
  }
  // If in a gap or past all pages, show the next upcoming page
  for (let i = 0; i < pages.length; i++) {
    const pageEnd = pages[i][pages[i].length - 1].endMs;
    if (currentTimeMs <= pageEnd) {
      return i;
    }
  }
  return pages.length - 1;
}

/** Find the index of the currently active word (being spoken). */
function findActiveWordIndex(words: WordTiming[], currentTimeMs: number): number {
  for (let i = 0; i < words.length; i++) {
    if (currentTimeMs >= words[i].startMs && currentTimeMs <= words[i].endMs) {
      return i;
    }
  }
  // If no active word (between words), return the last spoken
  for (let i = words.length - 1; i >= 0; i--) {
    if (currentTimeMs > words[i].endMs) return i;
  }
  return 0;
}

/** Render a single word with its state-dependent styling. */
const WordSpan: React.FC<{
  word: WordTiming;
  state: "ghost" | "active" | "past";
  isPair: boolean;
  frame: number;
  fps: number;
  springStartFrame: number;
}> = ({ word, state, isPair, frame, fps, springStartFrame }) => {
  let color: string;
  let opacity: number;
  let fontWeight: string | number;
  let scale: number;
  let yOffset: number;

  if (state === "ghost") {
    color = "#94a3b8"; // slate-400
    opacity = GHOST_OPACITY;
    fontWeight = 400;
    scale = 1.0;
    yOffset = 0;
  } else if (state === "active") {
    color = "#FFD160"; // accent yellow
    opacity = 1.0;
    fontWeight = 700;
    // Spring animation for scale pop and Y lift
    const springValue = spring({
      frame: frame - springStartFrame,
      fps,
      config: { damping: 12, stiffness: 180, mass: 0.8 },
    });
    scale = 1.0 + ACTIVE_SCALE_AMOUNT * springValue;
    yOffset = -Y_LIFT_PX * springValue;
  } else {
    // past
    color = "#ffffff";
    opacity = 1.0;
    fontWeight = 500;
    scale = 1.0;
    yOffset = 0;
  }

  // Add glow to active pair
  const textShadow = isPair && state === "active"
    ? "0 0 8px rgba(255, 209, 96, 0.7)"
    : "none";

  return (
    <span
      style={{
        color,
        opacity,
        fontWeight,
        transform: `scale(${scale}) translateY(${yOffset}px)`,
        textShadow,
        display: "inline-block",
        marginRight: "4px",
        transition: "none", // Explicitly no CSS transition
      }}
    >
      {word.word}
    </span>
  );
};

/** Render a single Sentence Page with its words and transition state. */
const SentencePage: React.FC<{
  words: WordTiming[];
  isActive: boolean;
  isExiting: boolean;
  isEntering: boolean;
  frame: number;
  fps: number;
  transitionFrame: number;
}> = ({ words, isActive, isExiting, isEntering, frame, fps, transitionFrame }) => {
  const activeIndex = isActive ? findActiveWordIndex(words, (frame / fps) * 1000) : -1;

  // Entry/exit animations
  let opacity = 1;
  let yOffset: number = 0;

  if (isExiting) {
    // Slide up and fade out
    const progress = (frame - (transitionFrame - TRANSITION_FRAMES)) / TRANSITION_FRAMES;
    opacity = 1 - Math.min(progress, 1);
    yOffset = -30 * progress;
  } else if (isEntering) {
    // Slide from below and fade in
    const progress = (frame - (transitionFrame - TRANSITION_FRAMES)) / TRANSITION_FRAMES;
    opacity = Math.min(progress, 1);
    yOffset = 40 * (1 - progress);
  }

  const pageStyle: React.CSSProperties = {
    position: "absolute",
    left: "50%",
    transform: `translateX(-50%) translateY(${yOffset}px)`,
    opacity,
    width: "90%",
    textAlign: "center",
    zIndex: 1,
  };

  return (
    <AbsoluteFill style={pageStyle}>
      <div style={{ fontSize: "36px", lineHeight: "1.4", display: "inline-block", maxWidth: "90%" }}>
        {words.map((word, i) => {
          let state: "ghost" | "active" | "past" = "ghost";
          let isPair = false;

          if (!isActive) {
            state = "past";
          } else if (i < activeIndex) {
            state = "past";
          } else if (i === activeIndex) {
            state = "active";
            isPair = true;
          } else if (i === activeIndex + 1) {
            state = "active";
            isPair = true;
          }

          // Calculate the spring start frame for each active word
          const springStartFrame = Math.round((word.startMs / 1000) * fps);

          return (
            <WordSpan
              key={`${word.word}-${i}`}
              word={word}
              state={state}
              isPair={isPair}
              frame={frame}
              fps={fps}
              springStartFrame={springStartFrame}
            />
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

interface KineticTextProps {
  videoSpec: VideoSpec;
}

export const KineticText: React.FC<KineticTextProps> = ({ videoSpec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentTimeMs = (frame / fps) * 1000;
  const wordTimings = videoSpec.wordTimings;

  // Fallback: if no word timings, render static text from script
  if (!wordTimings || wordTimings.length === 0) {
    return (
      <AbsoluteFill style={{ zIndex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontSize: "48px", color: "#ffffff", fontWeight: 700, textAlign: "center", padding: "0 40px" }}>
          {videoSpec.script || videoSpec.title || "Chargement..."}
        </div>
      </AbsoluteFill>
    );
  }

  const pages = groupWordsIntoPages(wordTimings);
  const currentPageIndex = findCurrentPage(pages, currentTimeMs);

  // Detect page transition
  const isTransitioning =
    currentPageIndex > 0 &&
    frame >= (pages[currentPageIndex - 1][pages[currentPageIndex - 1].length - 1].endMs / 1000) * fps - TRANSITION_FRAMES
    && frame < (pages[currentPageIndex - 1][pages[currentPageIndex - 1].length - 1].endMs / 1000) * fps;

  const prevPageEndFrame =
    currentPageIndex > 0
      ? Math.round(
          (pages[currentPageIndex - 1][pages[currentPageIndex - 1].length - 1].endMs / 1000) *
            fps
        )
      : frame;

  return (
    <AbsoluteFill style={{ zIndex: 1, pointerEvents: "none" }}>
      {pages.map((pageWords, pageIndex) => {
        const isCurrent = pageIndex === currentPageIndex;
        const isExiting = pageIndex === currentPageIndex - 1 && isTransitioning;
        const isEntering =
          pageIndex === currentPageIndex &&
          currentPageIndex > 0 &&
          frame >= prevPageEndFrame - TRANSITION_FRAMES &&
          frame < prevPageEndFrame;
        const isPastPage = pageIndex < currentPageIndex;

        // Only render the current page (plus the previous one mid-transition).
        // Rendering all pages stacked them at full opacity — the pile-of-text bug.
        if (!isCurrent && !isExiting) return null;

        return (
          <SentencePage
            key={`page-${pageIndex}`}
            words={pageWords}
            isActive={isCurrent && !isEntering}
            isExiting={isExiting}
            isEntering={isEntering}
            frame={frame}
            fps={fps}
            transitionFrame={prevPageEndFrame}
          />
        );
      })}
    </AbsoluteFill>
  );
};
