/**
 * Remotion Composition Registry & Root Registration.
 *
 * This is the entry point bundled by @remotion/bundler for both
 * `remotion studio` (preview) and headless rendering via @remotion/renderer.
 *
 * `registerRoot` is required by Remotion 4.x — it tells the Remotion CLI
 * and the bundler which component to use as the root of the video tree.
 *
 * The durationInFrames is set to a large placeholder — the actual duration
 * is determined at render time from the audio length passed via inputProps.
 */
import { Composition, registerRoot } from "remotion";
import type { CalculateMetadataFunction } from "remotion";
import { MainComposition } from "./MainComposition";
import type { VideoSpec } from "../types";

// Derive the real duration/fps from the video spec passed via inputProps,
// instead of the 99999-frame placeholder (which caused renderMedia to try to
// render ~55 minutes of video).
const calculateMetadata: CalculateMetadataFunction<Record<string, unknown>> = ({
  props,
}) => {
  const spec = props.videoSpec as VideoSpec | undefined;
  return {
    durationInFrames: spec?.durationInFrames ?? 99999,
    fps: spec?.fps ?? 30,
  };
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MainComposition"
        component={MainComposition as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={99999} // Placeholder — overridden by calculateMetadata
        fps={30}
        width={1080}
        height={1920}
        calculateMetadata={calculateMetadata}
      />
    </>
  );
};

registerRoot(RemotionRoot);
export default RemotionRoot;
