/**
 * STAGE 3: Programmatic Video Rendering
 *
 * Uses Remotion's headless Chrome renderer to compile the React composition
 * into a final MP4 with kinetic text, motion graphics, and audio.
 *
 * The Remotion entry point (src/remotion/index.tsx) is bundled via
 * @remotion/bundler, then @remotion/renderer extracts frames and encodes
 * the final video with H.264.
 */
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { VideoSpec } from "../types";
import { ANIMATED_TEXT_ROOT } from "../config";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REMOTION_ENTRY = path.resolve(__dirname, "../remotion/index.tsx");

export interface RenderOptions {
  /** Output scale factor (e.g. 0.5 → 540×960). Lower = faster preview. */
  scale?: number;
  /** Number of parallel render workers. Defaults to Remotion's auto value. */
  concurrency?: number;
}

/**
 * Render the final MP4 from a complete VideoSpec.
 *
 * @param videoSpec - Full specification including script, audio path, word timings, triggers
 * @param outputPath - Where to write the output MP4
 * @param options - Optional scale/concurrency to speed up rendering
 */
export async function generateVideo(
  videoSpec: VideoSpec,
  outputPath: string,
  options: RenderOptions = {}
): Promise<void> {
  console.log("  → Bundling Remotion composition...");

  // 0. Copy audio file to the public/ directory for the Remotion dev server
  const publicDir = path.join(ANIMATED_TEXT_ROOT, "public");
  fs.mkdirSync(publicDir, { recursive: true });
  const publicAudioPath = path.join(publicDir, "audio.wav");
  fs.copyFileSync(videoSpec.audioPath, publicAudioPath);
  console.log(`  → Audio copied to public/: ${publicAudioPath}`);

  // 1. Bundle the Remotion React entry point into a browser-executable bundle
  const bundleLocation = await bundle(REMOTION_ENTRY, (v) => console.log(`  → Bundle: ${v}%`));

  console.log("  → Selecting composition...");

  // 2. Select the composition & inject props
  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: "MainComposition",
    inputProps: { videoSpec },
  });

  console.log(`  → Rendering video (${videoSpec.durationInFrames} frames @ ${videoSpec.fps}fps)...`);

  // 3. Render the MP4 file
  const scale = options.scale ?? 1;
  const concurrency = options.concurrency ?? null;

  await renderMedia({
    composition: {
      ...composition,
      durationInFrames: videoSpec.durationInFrames,
      fps: videoSpec.fps,
    },
    serveUrl: bundleLocation,
    outputLocation: outputPath,
    codec: "h264",
    inputProps: { videoSpec },
    jpegQuality: 80,
    scale,
    concurrency,
    onProgress: ({ renderedFrames, progress }) => {
      console.log(
        `  → Render: ${renderedFrames}/${videoSpec.durationInFrames} frames (${(progress * 100).toFixed(1)}%)`
      );
    },
  });

  console.log(`  → Vidéo rendue: ${outputPath}`);
}
