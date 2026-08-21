/**
 * Render stills at several timestamps from the real composition + spec,
 * to visually verify KineticText page timing.
 *
 * Usage: npx tsx test_verify_frames.ts 60 240 750 1500
 */
import fs from "fs";
import path from "path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { VideoSpec } from "./src/types";
import { DIST_DIR } from "./src/config";

async function main() {
  const specPath = path.join(DIST_DIR, "event-timeline.json");
  const videoSpec = JSON.parse(fs.readFileSync(specPath, "utf-8")) as VideoSpec;
  const frames = process.argv.slice(2).map(Number);
  const outDir = "/tmp/opencode/verify";
  fs.mkdirSync(outDir, { recursive: true });

  console.log("Bundling...");
  const serveUrl = await bundle(path.resolve("src/remotion/index.tsx"));

  const composition = await selectComposition({
    serveUrl,
    id: "Main",
    inputProps: { videoSpec },
  });

  for (const frame of frames) {
    const output = path.join(outDir, `frame_${frame}.png`);
    await renderStill({ composition, serveUrl, output, frame, inputProps: { videoSpec } });
    console.log(`✅ ${output} (t=${(frame / videoSpec.fps).toFixed(1)}s)`);
  }
}

main().catch((e) => {
  console.error("Verify failed:", e.message || e);
  process.exit(1);
});
