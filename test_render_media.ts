/**
 * Test renderMedia with 3 frames and detailed progress logging.
 */
import path from "path";
import fs from "fs";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { VideoSpec, ScriptSection, VisualTrigger } from "./src/types";
import { ANIMATED_TEXT_ROOT } from "./src/config";

const ENTRY = path.resolve(ANIMATED_TEXT_ROOT, "src/remotion/index.tsx");

async function main() {
  // Copy the existing valid WAV file
  const publicDir = path.join(ANIMATED_TEXT_ROOT, "public");
  fs.mkdirSync(publicDir, { recursive: true });
  const srcAudio = "/home/stevenjossu/vsl-factory/output/voiceover.wav";
  fs.copyFileSync(srcAudio, path.join(publicDir, "audio.wav"));
  console.log("✓ Audio file copied to public/");

  const wordTimings = [
    { word: "Bonjour", startMs: 0, endMs: 200 },
    { word: "le", startMs: 200, endMs: 300 },
    { word: "monde", startMs: 300, endMs: 500 },
  ];

  const sections: ScriptSection[] = [
    {
      id: "section_1",
      order: 1,
      label: "Introduction",
      text: "Bonjour le monde",
      visualTriggers: [],
    },
  ];

  const videoSpec: VideoSpec = {
    topic: "Test",
    title: "Test Vidéo",
    language: "fr",
    script: "Bonjour le monde",
    sections,
    audioPath: srcAudio,
    wordTimings,
    visualTriggers: [],
    durationInFrames: 3,
    fps: 30,
  };

  console.log("Bundling...");
  const bundleLocation = await bundle(ENTRY, (v) => console.log(`  Bundle: ${v}%`));

  console.log("Selecting composition...");
  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: "MainComposition",
    inputProps: { videoSpec },
  });

  console.log(`Rendering ${videoSpec.durationInFrames} frames...`);
  const startTime = Date.now();
  let frameCount = 0;

  await renderMedia({
    composition,
    serveUrl: bundleLocation,
    outputLocation: "/tmp/remotion-test/test-3frames.mp4",
    codec: "h264",
    inputProps: { videoSpec },
    jpegQuality: 50,
    onProgress: ({ renderedFrames, progress }) => {
      frameCount++;
      if (frameCount % 5 === 0 || frameCount <= 10) {
        console.log(`  → Frame ${renderedFrames}, progress: ${(progress * 100).toFixed(1)}%`);
      }
    },
  });

  const elapsed = (Date.now() - startTime) / 1000;
  console.log(`✅ Render complete in ${elapsed.toFixed(1)}s!`);
  const stats = fs.statSync("/tmp/remotion-test/test-3frames.mp4");
  console.log(`File: /tmp/remotion-test/test-3frames.mp4 (${(stats.size / 1024).toFixed(0)} KB)`);
}

main().catch((e) => {
  console.error("Test failed:", e.message || String(e));
  process.exit(1);
});
