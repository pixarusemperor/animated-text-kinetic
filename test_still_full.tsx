/**
 * Test single-frame render of the actual MainComposition.
 * Uses renderStill to render one frame and check for JS errors.
 */
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { VideoSpec, ScriptSection, VisualTrigger } from "./src/types";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENTRY = path.resolve(__dirname, "src/remotion/index.tsx");

async function main() {
  // Create a sample audio file in public/
  const publicDir = path.join(__dirname, "public");
  fs.mkdirSync(publicDir, { recursive: true });
  // Copy existing voiceover.wav if available
  const srcAudio = "/home/stevenjossu/vsl-factory/output/voiceover.wav";
  if (fs.existsSync(srcAudio)) {
    fs.copyFileSync(srcAudio, path.join(publicDir, "audio.wav"));
    console.log("✓ Audio file copied to public/");
  } else {
    console.log("⚠ No audio file found, creating silent placeholder...");
    // Create a minimal WAV header (silent 1s mono 44.1kHz)
    const silentWav = Buffer.alloc(44108, 0);
    // WAV header
    silentWav.write("RIFF", 0);
    silentWav.writeUInt32LE(44100, 0); // file size - 8
    silentWav.write("WAVE", 8);
    silentWav.write("fmt ", 12);
    silentWav.writeUInt32LE(16, 16); // fmt chunk size
    silentWav.writeUInt16LE(1, 20); // PCM
    silentWav.writeUInt16LE(1, 22); // mono
    silentWav.writeUInt32LE(44100, 24); // sample rate
    silentWav.writeUInt32LE(88200, 28); // byte rate
    silentWav.writeUInt16LE(2, 32); // block align
    silentWav.writeUInt16LE(16, 34); // bits per sample
    silentWav.write("data", 36);
    silentWav.writeUInt32LE(44100, 40); // data size
    fs.writeFileSync(path.join(publicDir, "audio.wav"), silentWav);
  }

  // Sample video spec
  const wordTimings = [
    { word: "Bonjour", startMs: 0, endMs: 500 },
    { word: "le", startMs: 500, endMs: 600 },
    { word: "monde", startMs: 600, endMs: 1000 },
    { word: "de", startMs: 1200, endMs: 1300 },
    { word: "l", startMs: 1300, endMs: 1350 },
    { word: "IA", startMs: 1350, endMs: 1500 },
    { word: "est", startMs: 1500, endMs: 1600 },
    { word: "lumineuse", startMs: 1600, endMs: 2000 },
  ];

  const sections: ScriptSection[] = [
    {
      id: "section_1",
      order: 1,
      label: "Introduction",
      text: "Bonjour le monde de l'IA est lumineuse",
      visualTriggers: [
        { timestampMs: 500, type: "card_title", data: { title: "L'IA Éducatrice" } },
      ],
    },
  ];

  const triggers: VisualTrigger[] = [
    {
      timestampMs: 500,
      type: "image_pop",
      data: { imageSrc: "https://placehold.co/300x200?text=AI", title: "IA Éducative" },
    },
  ];

  const videoSpec: VideoSpec = {
    topic: "L'IA Éducatrice",
    title: "L'IA Éducatrice",
    language: "fr",
    script: "Bonjour le monde de l'IA est lumineuse",
    sections,
    audioPath: "/home/stevenjossu/vsl-factory/output/voiceover.wav",
    wordTimings,
    visualTriggers: triggers,
    durationInFrames: 60,
    fps: 30,
  };

  console.log("Bundling...");
  const bundleLocation = await bundle(ENTRY, (v) => console.log(`  Bundle: ${v}%`));
  console.log("Bundle location:", bundleLocation);

  console.log("Selecting composition...");
  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: "MainComposition",
    inputProps: { videoSpec },
  });

  console.log("Rendering still (frame 15)...");
  const output = "/tmp/remotion-test/main-still.png";
  await renderStill({
    composition,
    serveUrl: bundleLocation,
    output,
    frame: 15,
    width: 1080,
    height: 1920,
    inputProps: { videoSpec },
    onBrowserDownload: () => console.log("  Downloading Chrome..."),
  });

  console.log("✅ Still render complete!");
  const stats = fs.statSync(output);
  console.log(`File: ${output} (${(stats.size / 1024).toFixed(0)} KB)`);
}

main().catch((e) => {
  console.error("Test failed:", e.message || String(e));
  if (e.cause) console.error("Cause:", e.cause);
  process.exit(1);
});
