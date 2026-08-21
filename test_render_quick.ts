/**
 * Quick test: render a very short video (30 frames = 1 second) to verify
 * the Remotion pipeline works end-to-end.
 */
import { generateVideo } from "./src/services/renderer";
import { VideoSpec, ScriptSection, VisualTrigger } from "./src/types";

async function main() {
  const audioPath = "/home/stevenjossu/vsl-factory/output/voiceover.wav";

  // Word timings: spread out over ~1 second so there are multiple pages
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
      visualTriggers: [],
    },
  ];

  const triggers: VisualTrigger[] = [
    {
      timestampMs: 500,
      type: "card_title",
      data: { title: "L'IA Éducatrice", subtitle: "Le futur de l'apprentissage" },
    },
  ];

  const videoSpec: VideoSpec = {
    topic: "L'IA Éducatrice",
    title: "L'IA Éducatrice",
    language: "fr",
    script: "Bonjour le monde de l'IA est lumineuse",
    sections,
    audioPath,
    wordTimings,
    visualTriggers: triggers,
    durationInFrames: 5, // 5 frames test
    fps: 30,
  };

  console.log("Rendering 60 frames (2 seconds)...");
  const output = "/tmp/test-render-quick.mp4";
  await generateVideo(videoSpec, output);

  // Verify the file exists
  const fs = await import("fs");
  if (fs.existsSync(output)) {
    const stats = fs.statSync(output);
    console.log(`✅ Render successful! File: ${output} (${(stats.size / 1024).toFixed(0)} KB)`);
  } else {
    console.log("❌ Render failed — no output file");
  }
}

main().catch((e) => {
  console.error("Test failed:", e.message || e);
  process.exit(1);
});
