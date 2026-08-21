/**
 * STAGE 2: Voice Generation + Forced Alignment
 *
 * Generates audio via Gemini Vertex AI TTS (provider-agnostic config),
 * then runs WhisperX on the resulting audio to extract word-level timestamps.
 *
 * TTS Provider Logic:
 * - Default: "vertexai" — uses Google Cloud Vertex AI with ADC (no API key needed)
 * - Fallback: "api_key" — uses GEMINI_API_KEY (added later when available)
 */
import path from "path";
import fs from "fs";
import { getGeminiClient } from "../geminiClient";
import { transcribeWithWhisperX } from "./whisperx";
import { VideoSpec, WordTiming } from "../types";
import { ASSETS_DIR, TTS_MODEL, DEFAULT_TTS_VOICE, TTS_PROVIDER } from "../config";

/**
 * Generate voice audio and extract word-level timestamps.
 *
 * @param scriptSpec - Partial spec containing sections and language
 * @param voice - TTS voice name (default: "Kore")
 * @returns { audioPath, wordTimings } ready for the renderer
 */
export async function generateVoiceAndTiming(
  scriptSpec: Partial<VideoSpec>,
  voice: string = DEFAULT_TTS_VOICE
): Promise<{ audioPath: string; wordTimings: WordTiming[] }> {
  // Concatenate all section text into one string for TTS
  const sections = scriptSpec.sections || [];
  const fullText = sections.map((s) => s.text).join(" ") || scriptSpec.script || "";

  if (!fullText.trim()) {
    throw new Error("No script text available for TTS generation.");
  }

  console.log(`  → Génération de la voix (TTS provider: ${TTS_PROVIDER}, voice: ${voice})...`);
  console.log(`  → Texte: ${fullText.slice(0, 100)}...`);

  // Generate audio via Gemini TTS
  const audioPath = await generateTTSAudio(fullText, voice);

  // Transcribe with WhisperX to get word-level timestamps
  console.log("  → Transcription WhisperX pour l'alignement mot à mot...");
  const wordTimings = transcribeWithWhisperX(audioPath, scriptSpec.language || "fr");

  return { audioPath, wordTimings };
}

/**
 * Generate audio from text using Gemini TTS.
 * Uses Vertex AI ADC by default (no API key required).
 * Falls back to API key if TTS_PROVIDER is "api_key".
 */
async function generateTTSAudio(text: string, voice: string): Promise<string> {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });

  const client = getGeminiClient();

  try {
    const response = await client.models.generateContent({
      model: TTS_MODEL,
      contents: text,
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: voice,
            },
          },
        },
      },
    });

    // Extract audio data from the response (base64-encoded inline data)
    const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (!inlineData?.data) {
      throw new Error("No audio data in Gemini TTS response.");
    }

    const raw = Buffer.from(inlineData.data, "base64");
    const mimeType = (inlineData.mimeType ?? "").toLowerCase();

    // Gemini native audio returns raw PCM (s16le mono), which needs a WAV
    // header before ffprobe/Remotion/faster-whisper can read it.
    let audioBuffer: Buffer;
    if (mimeType.includes("wav")) {
      audioBuffer = raw;
    } else {
      const rate =
        parseInt(mimeType.match(/rate=(\d+)/)?.[1] ?? "24000", 10) || 24000;
      audioBuffer = wrapPcmInWav(raw, rate);
    }

    const outputPath = path.join(ASSETS_DIR, "audio.wav");
    fs.writeFileSync(outputPath, audioBuffer);

    console.log(`  → Audio sauvegardé: ${outputPath} (${(audioBuffer.length / 1024).toFixed(0)} KB)`);
    return outputPath;
  } catch (e: any) {
    if (e.message?.includes("api_key") || e.message?.includes("credentials")) {
      console.error("  ✗ Échec TTS: Credentials manquantes.");
      console.error("  → Assurez-vous d'avoir exécuté: gcloud auth application-default login");
      throw e;
    }
    throw e;
  }
}

/**
 * Wrap raw PCM samples (s16le mono) in a minimal 44-byte WAV header.
 */
function wrapPcmInWav(pcm: Buffer, sampleRate: number): Buffer {
  const channels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * channels * (bitsPerSample / 8);
  const blockAlign = channels * (bitsPerSample / 8);
  const dataSize = pcm.length;

  const wav = Buffer.alloc(44 + dataSize);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + dataSize, 4);
  wav.write("WAVE", 8);
  wav.write("fmt ", 12);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); // PCM
  wav.writeUInt16LE(channels, 22);
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(byteRate, 28);
  wav.writeUInt16LE(blockAlign, 32);
  wav.writeUInt16LE(bitsPerSample, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(dataSize, 40);
  pcm.copy(wav, 44);
  return wav;
}
