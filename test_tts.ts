import { generateVoiceAndTiming } from "./src/services/ttsEngine";
import { VideoSpec } from "./src/types";

async function main() {
  const scriptSpec: Partial<VideoSpec> = {
    title: "Test IA Éducation",
    language: "fr",
    script: "Bonjour, l'intelligence artificielle va transformer l'éducation.",
    sections: [
      {
        id: "section_1",
        order: 1,
        label: "Intro",
        text: "Bonjour, l'intelligence artificielle va transformer l'éducation.",
        visualTriggers: [],
      },
    ],
  };

  console.log("Testing TTS + WhisperX pipeline...");
  const result = await generateVoiceAndTiming(scriptSpec, "Kore");
  console.log("TTS result:", JSON.stringify(result, null, 2));
}

main().catch(console.error);
