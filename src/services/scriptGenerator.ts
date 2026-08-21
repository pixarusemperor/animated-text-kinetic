/**
 * STAGE 1: Script & Scene Generation
 *
 * Uses Gemini 2.5 Flash (via Vertex AI ADC) to convert a French topic
 * into a timed script with visual triggers.
 *
 * Output is saved to dist/event-timeline.json and returned as a partial VideoSpec.
 */
import path from "path";
import fs from "fs";
import { getGeminiClient } from "../geminiClient";
import { VideoSpec } from "../types";
import { DIST_DIR, GEMINI_MODEL } from "../config";

/**
 * Generate a French script with visual triggers from a topic using Gemini.
 *
 * @param topic - The French topic or concept for the video.
 * @returns A partial VideoSpec containing the script, sections, and visual triggers.
 */
export async function generateScript(topic: string): Promise<Partial<VideoSpec>> {
  const systemInstruction = `You are a direct-response VSL copywriter and video director. 
The script MUST be written in French. Create a compelling, energetic script with natural sentence breaks and visual cue triggers.`;

  const prompt = `
Transform the following topic into a structured video script in French with visual triggers.

TOPIC: ${topic}

Requirements:
- Write the script ENTIRELY in French
- Create 4 to 8 natural sentence sections
- Each sentence is a "page" — use punctuation (. ? !) to create natural breaks
- Generate visual triggers for keyword moments (e.g., "card_title" for key phrases, "image_pop" for concepts, "lower_third" for speaker labels)
- Assign timestamps to visual triggers based on estimated word timing

Output a JSON object with this exact schema:
{
  "title": "A catchy French title",
  "language": "fr",
  "script": "The full French script text (all sections concatenated)",
  "sections": [
    {
      "id": "section_1",
      "order": 1,
      "label": "Introduction",
      "text": "Full sentence(s) in French for this section",
      "visualTriggers": [
        {
          "timestampMs": 0,
          "type": "card_title",
          "data": { "title": "Titre Clé", "subtitle": "Sous-titre" }
        }
      ]
    }
  ],
  "visualTriggers": [
    {
      "timestampMs": 1500,
      "type": "image_pop",
      "data": { "imageSrc": "https://example.com/image.png", "title": "Concept" }
    }
  ]
}

Return ONLY raw JSON, no markdown blocks or surrounding ticks.
`;

  console.log("  → Appel Gemini Vertex AI pour la génération du script...");

  const client = getGeminiClient();
  const response = await client.models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
    config: {
      temperature: 0.7,
      systemInstruction,
      responseMimeType: "application/json",
    },
  });

  const responseText = (response.text ?? "").replace(/```json/g, "").replace(/```/g, "").trim();

  if (!responseText) {
    throw new Error("Empty response from Gemini");
  }

  let scriptSpec: Partial<VideoSpec>;
  try {
    scriptSpec = JSON.parse(responseText) as Partial<VideoSpec>;
  } catch (e) {
    throw new Error(
      `Failed to parse Gemini script response as JSON:\n${responseText.slice(0, 500)}`
    );
  }

  // Validate required fields
  if (!scriptSpec.title || !scriptSpec.script || !scriptSpec.sections) {
    throw new Error("Gemini response missing required fields (title, script, sections)");
  }

  // Ensure language is French
  scriptSpec.language = "fr";

  // Save to dist/event-timeline.json
  const outputPath = path.join(DIST_DIR, "event-timeline.json");
  fs.mkdirSync(DIST_DIR, { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(scriptSpec, null, 2), "utf-8");

  console.log(`  → Script sauvegardé: ${outputPath}`);
  console.log(`  → Sections: ${scriptSpec.sections?.length}, Triggers: ${scriptSpec.visualTriggers?.length}`);

  return scriptSpec;
}
