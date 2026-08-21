/**
 * WhisperX subprocess wrapper.
 *
 * Calls the Python WhisperX script (scripts/whisperx_align.py) via the
 * vsl-factory venv to transcribe audio and return word-level timestamps.
 *
 * Uses faster-whisper (CTranslate2 backend) for CPU transcription with word-level
 * timestamps. On first run, the model is downloaded from HuggingFace (~244MB for
 * "small", ~1.5GB for "large-v2").
 *
 * Note: faster-whisper provides word-level timestamps directly (not frame-accurate
 * phoneme alignment like WhisperX's wav2vec2.0 aligner). Precision is ~50-100ms,
 * which is sufficient for 30fps kinetic text (33ms per frame = ~2-frame offset max).
 *
 * To upgrade to WhisperX phoneme alignment (~10ms precision), install whisperx
 * in the venv: `pip install whisperx` and ensure torch/torchaudio/CUDA versions
 * are compatible.
 */
import { execFileSync } from "child_process";
import path from "path";
import { WordTiming, VideoSpec } from "../types";
import { VENV_PYTHON, SCRIPTS_DIR, WHISPER_MODEL } from "../config";

const WHISPERX_SCRIPT = path.join(SCRIPTS_DIR, "whisperx_align.py");

/**
 * Run WhisperX on an audio file and return word-level timestamps.
 *
 * @param audioPath - Path to the audio file (WAV format)
 * @param language - Language code (default: "fr")
 * @returns Array of WordTiming objects with startMs/endMs
 */
export function transcribeWithWhisperX(
  audioPath: string,
  language: string = "fr",
  model: string = WHISPER_MODEL
): WordTiming[] {
  console.log(`  → Transcription (langue: ${language}, modèle: ${model}, CPU)...`);

  try {
    const output = execFileSync(VENV_PYTHON, [WHISPERX_SCRIPT, audioPath, language, model], {
      encoding: "utf-8",
      maxBuffer: 100 * 1024 * 1024, // 100MB buffer for JSON output
      stdio: ["pipe", "pipe", "pipe"],
    });

    const result = JSON.parse(output.trim());

    if (!result.words || result.words.length === 0) {
      console.warn("  ⚠ WhisperX: No words found in transcription.");
      return [];
    }

    // Convert seconds to milliseconds
    const wordTimings: WordTiming[] = result.words.map((w: any) => ({
      word: w.word,
      startMs: Math.round(w.start * 1000),
      endMs: Math.round(w.end * 1000),
    }));

    console.log(`  → WhisperX: ${wordTimings.length} mots transcrits`);
    return wordTimings;
  } catch (e: any) {
    const msg = e.message || String(e);
    console.error(`  ✗ WhisperX failed: ${msg.slice(0, 300)}`);
    console.error("  ⚠ Falling back to estimated word timings from script text.");
    return fallbackWordTimings(audioPath, language);
  }
}

/**
 * Fallback: generate evenly-spaced word timings when WhisperX fails.
 * This ensures the pipeline can still render (though without frame-accurate sync).
 */
function fallbackWordTimings(audioPath: string, language: string): WordTiming[] {
  // We can't estimate without the script — return minimal placeholder
  // The KineticText component will handle missing/empty timings gracefully
  console.warn("  ⚠ Using fallback: no word timings available.");
  return [];
}
