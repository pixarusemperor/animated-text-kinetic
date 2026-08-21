/**
 * libass renderer — replaces the Remotion Stage 3.
 *
 * Generates an ASS subtitle file from the VideoSpec (word-timed karaoke
 * kinetic text + card-title overlays) and renders it with ffmpeg's `ass`
 * filter over a dark background, muxing the TTS audio.
 *
 * ~10-20x faster than Remotion on CPU-only machines (no headless Chrome).
 */
import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import { VideoSpec } from "../types";

// ffmpeg binary that ships the libass `ass` filter (the system 6.1.1 build
// has drawtext but no ass; this one has both checked at setup time).
const FFMPEG = process.env.FFMPEG_BIN || `${process.env.HOME}/bin/ffmpeg`;

const PAGE_GAP_MS = 400; // same page-grouping rule as the old KineticText
const BG_COLOR = "0x0a0a12";
const ACCENT = "&H0000D6FF&"; // ASS is &HAABBGGRR; #FFD160 yellow
const GHOST = "&H00B8A894&"; // slate-ish gray for unspoken words

/** Group words into pages split on silent gaps > PAGE_GAP_MS. */
function groupPages(words: VideoSpec["wordTimings"]): VideoSpec["wordTimings"][] {
  const pages: VideoSpec["wordTimings"][][] = [];
  let cur: VideoSpec["wordTimings"] = [];
  for (const w of words) {
    if (cur.length && w.startMs - cur[cur.length - 1].endMs > PAGE_GAP_MS) {
      pages.push(cur);
      cur = [];
    }
    cur.push(w);
  }
  if (cur.length) pages.push(cur);
  return pages;
}

/** Milliseconds → ASS timestamp H:MM:SS.cc */
function ts(ms: number): string {
  const cs = Math.round(ms / 10);
  const [m, s] = [Math.floor(cs / 60000), Math.floor((cs % 60000) / 100)];
  const pad = (n: number, l = 2) => String(n).padStart(l, "0");
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}:${pad(s)}.${pad(cs % 100)}`;
}

function escapeText(t: string): string {
  return t.replace(/[{}]/g, "").replace(/\n/g, "\\N");
}

/**
 * Build karaoke Dialogue lines. Each page = one event; each word gets a
 * {\k} tag in centiseconds spanning until the next word starts, so the
 * accent color sweeps across words exactly on the whisper timing.
 */
function buildDialogue(spec: VideoSpec): string {
  const lines: string[] = [];
  for (const page of groupPages(spec.wordTimings)) {
    const start = page[0].startMs;
    const end = page[page.length - 1].endMs;
    const parts = page.map((w, i) => {
      const nextStart = i < page.length - 1 ? page[i + 1].startMs : w.endMs;
      const k = Math.max(1, Math.round((nextStart - w.startMs) / 10));
      return `{\\k${k}}${escapeText(w.word)}`;
    });
    // \fad(200,200) fade in/out per page
    lines.push(
      `Dialogue: 0,${ts(start)},${ts(end)},Main,,0,0,0,,{\\fad(200,200)}${parts.join(" ")}`
    );
  }
  return lines.join("\n");
}

/** Card titles/subtitles as fading overlay events (4s or until next trigger). */
function buildTriggers(spec: VideoSpec): string {
  const triggers = spec.visualTriggers.filter((t) => t.type === "card_title" && t.data.title);
  return triggers
    .map((t, i) => {
      const next = triggers[i + 1]?.timestampMs ?? t.timestampMs + 4000;
      const end = Math.min(next - 100, t.timestampMs + 4000);
      const sub = t.data.subtitle ? `\\N{\\fs44\\c${GHOST}}${escapeText(t.data.subtitle)}` : "";
      return `Dialogue: 1,${ts(t.timestampMs)},${ts(end)},Title,,0,0,0,,{\\fad(300,300)}${escapeText(t.data.title)}${sub}`;
    })
    .join("\n");
}

export function generateAss(spec: VideoSpec, outPath: string): string {
  const width = 1080;
  const height = 1920;
  const ass = `[Script Info]
ScriptType: v4.00+
PlayResX: ${width}
PlayResY: ${height}
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Main,DejaVu Serif,64,${ACCENT},${GHOST},&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,3,2,5,80,80,80,1
Style: Title,DejaVu Serif,72,&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,3,2,8,80,80,160,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${buildTriggers(spec)}
${buildDialogue(spec)}
`;
  fs.writeFileSync(outPath, ass, "utf-8");
  return outPath;
}

/**
 * Render the video: dark background + ASS overlay + TTS audio → H.264 MP4.
 * Returns the output path.
 */
export function renderWithLibass(spec: VideoSpec, outputPath: string): string {
  fs.mkdirSync(path.dirname(path.resolve(outputPath)), { recursive: true });
  const durationSec = spec.durationInFrames / spec.fps;
  const assPath = outputPath.replace(/\.mp4$/, ".ass");
  generateAss(spec, assPath);

  execFileSync(FFMPEG, [
    "-y", "-v", "error",
    "-f", "lavfi", "-i", `color=c=${BG_COLOR}:s=1080x1920:r=${spec.fps}:d=${durationSec.toFixed(3)}`,
    "-i", spec.audioPath,
    "-vf", `ass=${assPath}`,
    "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "128k",
    "-shortest",
    outputPath,
  ], { stdio: "inherit" });
  return outputPath;
}
