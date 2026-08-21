/**
 * Fast render test: loads the already-generated dist/event-timeline.json and
 * renders at reduced scale to verify the full video quickly (skips Stage 1+2).
 *
 * Usage:
 *   npx tsx test_render_fast.ts [scale] [output]
 *   npx tsx test_render_fast.ts 0.5 /tmp/final-fast.mp4
 */
import fs from "fs";
import path from "path";
import { generateVideo } from "./src/services/renderer";
import { VideoSpec } from "./src/types";
import { DIST_DIR } from "./src/config";

async function main() {
  const specPath = path.join(DIST_DIR, "event-timeline.json");
  const videoSpec = JSON.parse(fs.readFileSync(specPath, "utf-8")) as VideoSpec;

  const scale = parseFloat(process.argv[2] ?? "0.5");
  const output = process.argv[3] ?? "/tmp/final-fast.mp4";

  console.log(
    `Rendering ${videoSpec.durationInFrames} frames @ scale ${scale} → ${output}`
  );
  const start = Date.now();
  await generateVideo(videoSpec, output, { scale });
  const elapsed = ((Date.now() - start) / 1000).toFixed(1);
  console.log(`✅ Done in ${elapsed}s → ${output}`);
}

main().catch((e) => {
  console.error("Fast render failed:", e.message || e);
  process.exit(1);
});
