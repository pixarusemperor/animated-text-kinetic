/**
 * Test the Remotion rendering pipeline with the existing voiceover.wav
 * and WhisperX transcription results.
 */
import { generateVideo } from "./src/services/renderer";
import { VideoSpec, ScriptSection, VisualTrigger } from "./src/types";

async function main() {
  // Use the existing voiceover.wav (already transcribed by WhisperX)
  const audioPath = "/home/stevenjossu/vsl-factory/output/voiceover.wav";

  // Hardcoded word timings from WhisperX transcription
  const wordTimings = [
    { word: "Sous", startMs: 10580, endMs: 11980 },
    { word: "-titres", startMs: 11980, endMs: 11980 },
    { word: "réalisés", startMs: 11980, endMs: 11980 },
    { word: "par", startMs: 11980, endMs: 11980 },
    { word: "la", startMs: 11980, endMs: 11980 },
    { word: "communauté", startMs: 11980, endMs: 11980 },
    { word: "d", startMs: 11980, endMs: 11980 },
    { word: "'Amara", startMs: 11980, endMs: 11980 },
    { word: ".org", startMs: 11980, endMs: 11980 },
  ];

  const sections: ScriptSection[] = [
    {
      id: "section_1",
      order: 1,
      label: "Introduction",
      text: "Sous-titres réalisés par la communauté d'Amara.org",
      visualTriggers: [],
    },
  ];

  const triggers: VisualTrigger[] = [
    {
      timestampMs: 5000,
      type: "image_pop",
      data: {
        imageSrc: "https://placehold.co/400x300?text=Subtitles",
        title: "Sous-titres collaboratifs",
      },
    },
  ];

  const videoSpec: VideoSpec = {
    topic: "Sous-titres collaboratifs",
    title: "Sous-titres réalisés par la communauté d'Amara.org",
    language: "fr",
    script: "Sous-titres réalisés par la communauté d'Amara.org",
    sections,
    audioPath,
    wordTimings,
    visualTriggers: triggers,
    durationInFrames: 360, // 12 seconds at 30fps
    fps: 30,
  };

  console.log("Testing Remotion rendering with sample data...");
  console.log(`Audio: ${audioPath}`);
  console.log(`Words: ${wordTimings.length}`);
  console.log(`Duration: ${videoSpec.durationInFrames / 30}s`);

  await generateVideo(videoSpec, "/tmp/test-render.mp4");
  console.log("✅ Render test complete!");
}

main().catch((e) => {
  console.error("Test failed:", e);
  process.exit(1);
});
