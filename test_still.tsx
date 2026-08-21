/**
 * Minimal test: render a single frame with a simple component.
 * Tests that the Remotion pipeline + headless browser work.
 */
import path from "path";
import fs from "fs";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const tmpDir = "/tmp/remotion-test";

async function main() {
  fs.mkdirSync(tmpDir, { recursive: true });

  // Write a minimal entry file with registerRoot()
  fs.writeFileSync(`${tmpDir}/index.tsx`, `
import { Composition, AbsoluteFill, registerRoot } from "remotion";
import React from "react";

const TestComp = ({ videoSpec }) =>
  React.createElement(AbsoluteFill, { style: { background: "#000000", display: "flex", alignItems: "center", justifyContent: "center" } },
    React.createElement("div", { style: { color: "#FFFFFF", fontSize: "48px" } },
      videoSpec ? videoSpec.title : "Hello Remotion!"
    )
  );

const RemotionRoot = () =>
  React.createElement(Composition, {
    id: "TestComp",
    component: TestComp,
    durationInFrames: 5,
    fps: 30,
    width: 1080,
    height: 1920,
    defaultProps: { videoSpec: { title: "Hello Remotion!" } },
  });

registerRoot(RemotionRoot);
export default RemotionRoot;
`);

  console.log("Bundling...");
  const bundleLocation = await bundle(`${tmpDir}/index.tsx`);
  console.log("Bundle location:", bundleLocation);

  console.log("Selecting composition...");
  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: "TestComp",
  });

  console.log("Rendering still (frame 0)...");
  await renderStill({
    composition,
    serveUrl: bundleLocation,
    output: `${tmpDir}/test-still.png`,
    frame: 0,
    width: 1080,
    height: 1920,
  });

  console.log("✅ Still render complete!");
  const stats = fs.statSync(`${tmpDir}/test-still.png`);
  console.log(`File: ${tmpDir}/test-still.png (${(stats.size / 1024).toFixed(0)} KB)`);
}

main().catch((e) => {
  console.error("Test failed:", e.message || String(e));
  process.exit(1);
});
