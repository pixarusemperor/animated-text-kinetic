/**
 * Remotion Configuration
 *
 * In Remotion 4.x, headless rendering is done via @remotion/bundler's bundle()
 * and @remotion/renderer's renderMedia() — both configured programmatically
 * in src/services/renderer.ts. The webpack override is applied there via the
 * `webpackOverride` parameter to bundle().
 *
 * This file is used by `remotion studio` (preview mode) which requires
 * @remotion/cli to be installed. It sets the default composition dimensions.
 *
 * To enable studio preview:
 *   npm install -D @remotion/cli
 *   npx remotion studio
 */

// Webpack override for bundling (mirrors the config in renderer.ts)
// This is applied when using `remotion studio` for preview
export const webpackOverride = (config: any) => {
  config.module = config.module || { rules: [] };
  config.module.rules = [
    ...(config.module.rules || []),
    {
      test: /\.(mp3|wav|mp4|webm|ogg)$/,
      type: "asset/resource",
    },
  ];
  return config;
};

// Default composition settings
export const compositionSettings = {
  width: 1080,
  height: 1920,
  fps: 30,
};
