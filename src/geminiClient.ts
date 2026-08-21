/**
 * Gemini client initialization with dual-backend support.
 * Mirrors the pattern from vsl-factory/modules/gemini_client.py.
 *
 * - If GOOGLE_GENAI_USE_VERTEXAI is "true" (default), uses Vertex AI via ADC.
 * - Otherwise, falls back to GEMINI_API_KEY (added later).
 *
 * The singleton is created lazily on first use, so configuration errors
 * only surface when Gemini is actually called.
 */
import { GoogleGenAI } from "@google/genai";
import {
  USE_VERTEXAI,
  GEMINI_API_KEY,
  GOOGLE_CLOUD_PROJECT,
  GOOGLE_CLOUD_LOCATION,
  TTS_PROVIDER,
} from "./config";

let _client: GoogleGenAI | null = null;

/**
 * Returns the singleton Gemini client.
 * Uses Vertex AI (ADC) by default, or falls back to API key if configured.
 */
export function getGeminiClient(): GoogleGenAI {
  if (_client) return _client;

  if (USE_VERTEXAI && TTS_PROVIDER === "vertexai") {
    console.log(
      `  → Initialisation Gemini Vertex AI (project: ${GOOGLE_CLOUD_PROJECT}, location: ${GOOGLE_CLOUD_LOCATION})`
    );
    _client = new GoogleGenAI({
      vertexai: true,
      project: GOOGLE_CLOUD_PROJECT,
      location: GOOGLE_CLOUD_LOCATION,
    });
  } else if (GEMINI_API_KEY) {
    console.log("  → Initialisation Gemini via API Key");
    _client = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
  } else {
    throw new Error(
      "No Gemini credentials found. Set GOOGLE_CLOUD_PROJECT for Vertex AI " +
        "(recommended, uses ADC), or set GEMINI_API_KEY for API Key fallback."
    );
  }

  return _client;
}
