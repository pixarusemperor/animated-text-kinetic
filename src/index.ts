/**
 * CLI Orchestrator for the animated-text pipeline.
 *
 * Runs all 3 stages sequentially:
 *   Stage 1: Script Generation (Gemini Vertex AI)
 *   Stage 2: Voice + Alignment (Vertex AI TTS + WhisperX)
 *   Stage 3: Video Rendering (Remotion)
 *
 * Usage:
 *   npx tsx src/index.ts --topic "L'Ascension d'IA Coding Assistants" --output "dist/jensen.mp4"
 */
import { Command } from "commander";
import path from "path";
import fs from "fs";
import { execFileSync } from "child_process";
import { generateScript } from "./services/scriptGenerator";
import { generateVoiceAndTiming } from "./services/ttsEngine";
import { generateVideo } from "./services/renderer";
import { VideoSpec } from "./types";
import { DEFAULT_FPS, DEFAULT_TTS_VOICE, DIST_DIR } from "./config";

const program = new Command();

program
  .name("autovideo")
  .description("Automated French motion graphics video generator (Remotion + WhisperX + Gemini Vertex AI TTS)")
  .argument("<topic>", "French topic or concept for the video")
  .option("-o, --output <path>", "Output MP4 path", "dist/output.mp4")
  .option("--voice <voice>", "TTS voice name", DEFAULT_TTS_VOICE)
  .option("--lang <lang>", "Script language", "fr")
  .option("--fps <fps>", "Video frames per second", String(DEFAULT_FPS))
  .option("--scale <n>", "Render scale factor (0.5 = 540x960, faster)", "1")
  .option("--engine <engine>", "Renderer: libass (fast) or remotion", "libass")
  .action(async (topic, options) => {
    const fps = parseInt(options.fps, 10);
    const scale = parseFloat(options.scale);
    const concurrency = options.concurrency
      ? parseInt(options.concurrency, 10)
      : undefined;

    console.log("\n🎬 Animated-Text Pipeline — One-Shot French Motion Graphics Generator");
    console.log(`   Topic: ${topic}`);
    console.log(`   Output: ${options.output}`);
    console.log(`   FPS: ${fps}`);
    console.log(`   Scale: ${scale}`);
    console.log("");

    // Ensure output directory exists
    const outputDir = path.dirname(options.output);
    fs.mkdirSync(outputDir, { recursive: true });

    // --- Stage 1: Script Generation ---
    console.log("📝 [Stage 1/3] Script & Scene Generation");
    const scriptSpec = await generateScript(topic);

    // --- Stage 2: Voice + Alignment ---
    console.log("\n🎤 [Stage 2/3] Voice Generation & Word Alignment");
    const { audioPath, wordTimings } = await generateVoiceAndTiming(scriptSpec, options.voice);

    // Calculate duration from audio (Node-side, via ffprobe)
    const audioDuration = getAudioDurationSeconds(audioPath);
    const durationInFrames = Math.ceil(audioDuration * fps);

    // Assemble full VideoSpec
    const videoSpec: VideoSpec = {
      topic,
      title: scriptSpec.title || topic,
      language: scriptSpec.language || "fr",
      script: scriptSpec.script || "",
      sections: scriptSpec.sections || [],
      audioPath,
      wordTimings,
      visualTriggers: scriptSpec.visualTriggers || [],
      durationInFrames,
      fps,
    };

    // Save the complete spec
    const specPath = path.join(DIST_DIR, "event-timeline.json");
    fs.writeFileSync(specPath, JSON.stringify(videoSpec, null, 2), "utf-8");

    // --- Stage 3: Video Rendering ---
    console.log("\n🎞️ [Stage 3/3] Programmatic Video Rendering");
    if (options.engine === "libass") {
      const { renderWithLibass } = await import("./services/assRenderer");
      renderWithLibass(videoSpec, options.output);
    } else {
      await generateVideo(videoSpec, options.output, { scale, concurrency });
    }

    console.log(`\n✅ Pipeline complete: ${options.output}`);
    console.log(`   Audio: ${audioPath}`);
    console.log(`   Word timings: ${wordTimings.length} words`);
    console.log(`   Video duration: ${(audioDuration).toFixed(1)}s`);
  });

program.parse(process.argv);

/**
 * Read the duration of an audio/video file using ffprobe (Node-safe).
 * Remotion's getAudioDurationInSeconds() is browser-only, and
 * getVideoMetadata() rejects audio-only files.
 */
function getAudioDurationSeconds(audioPath: string): number {
  const out = execFileSync(
    "ffprobe",
    [
      "-v", "error",
      "-show_entries", "format=duration",
      "-of", "default=noprint_wrappers=1:nokey=1",
      audioPath,
    ],
    { encoding: "utf-8" }
  );
  const seconds = parseFloat(out.trim());
  if (Number.isNaN(seconds)) {
    throw new Error(`Could not determine duration of ${audioPath}`);
  }
  return seconds;
}
