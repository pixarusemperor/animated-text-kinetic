/**
 * Central configuration for the animated-text pipeline.
 * Mirrors the dual-backend pattern from the existing vsl-factory modules/config.py
 * and modules/gemini_client.py.
 */
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

// ESM-compatible __dirname (not available in ES modules)
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load .env from the vsl-factory root
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

// Resolve paths relative to the project root (two levels up from src/)
export const PROJECT_ROOT = path.resolve(__dirname, "../..");
export const ANIMATED_TEXT_ROOT = path.resolve(__dirname, "..");
export const ASSETS_DIR = path.join(ANIMATED_TEXT_ROOT, "assets");
export const DIST_DIR = path.join(ANIMATED_TEXT_ROOT, "dist");
export const SCRIPTS_DIR = path.join(ANIMATED_TEXT_ROOT, "scripts");
export const VENV_PYTHON = path.join(PROJECT_ROOT, "venv", "bin", "python3");

// --- Gemini / Vertex AI Configuration ---
// Vertex AI uses Application Default Credentials (ADC) — no API key needed.
// GEMINI_API_KEY provides an optional fallback path (added later).
export const USE_VERTEXAI =
  process.env.GOOGLE_GENAI_USE_VERTEXAI?.toLowerCase() === "true" ||
  process.env.GOOGLE_GENAI_USE_VERTEXAI === undefined; // Vertex AI is the default

export const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
export const GOOGLE_CLOUD_PROJECT = process.env.GOOGLE_CLOUD_PROJECT || "";
export const GOOGLE_CLOUD_LOCATION =
  process.env.GOOGLE_CLOUD_LOCATION || "us-central1";
export const GEMINI_MODEL = "gemini-2.5-flash";

// Model used specifically for TTS (native audio). On Vertex AI this is the
// dedicated TTS model, distinct from the text model used for script generation.
export const TTS_MODEL = process.env.TTS_MODEL || "gemini-2.5-flash-tts";

// TTS provider selection — defaults to "vertexai" (works with ADC, no key needed)
export const TTS_PROVIDER =
  (process.env.TTS_PROVIDER || "vertexai").toLowerCase();

// Default Whisper model for transcription (large-v2 = ~1.5GB, best quality)
// Alternatives: "small" (~244MB), "medium" (~466MB), "large-v3" (~1.6GB)
export const WHISPER_MODEL = process.env.WHISPER_MODEL || "large-v2";
export const DEFAULT_LANGUAGE = process.env.VSL_DEFAULT_LANGUAGE || "fr";
export const DEFAULT_RATIO = process.env.VSL_DEFAULT_RATIO || "9:16";
export const DEFAULT_FPS = 30;
export const DEFAULT_TTS_VOICE = "Kore";

// Aspect ratio presets
export const ASPECT_RATIOS: Record<string, { w: number; h: number; name: string }> = {
  "9:16": { w: 1080, h: 1920, name: "Vertical (TikTok/Reels)" },
  "16:9": { w: 1920, h: 1080, name: "Horizontal (YouTube)" },
  "1:1": { w: 1080, h: 1080, name: "Square (Instagram)" },
};

export function getRatioConfig(ratioStr: string) {
  return ASPECT_RATIOS[ratioStr] || ASPECT_RATIOS["9:16"];
}
