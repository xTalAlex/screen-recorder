import type { ScreenCapture } from "../../capture";
import { getScaledVideoSize, pickEncoderPlan } from "../../encoding";
import { resolveRecorderSettings } from "../../settings";
import { createElapsedStopwatch } from "../core/stopwatch";
import type { ActiveRecording, RecorderOptions } from "../core/types";
import { createRecordingOutput } from "./createRecordingOutput";
import { createWebCodecsControls } from "./createWebCodecsControls";

type Mediabunny = typeof import("mediabunny");

/** Builds an ActiveRecording backed by WebCodecs sources from mediabunny. */
export async function createWebCodecsRecording(
  capture: ScreenCapture,
  options: RecorderOptions = {},
): Promise<ActiveRecording | null> {
  const settings = resolveRecorderSettings(options.settings);
  const mediabunny: Mediabunny = await import("mediabunny");
  const { width, height } = getScaledVideoSize(capture.videoTrack, settings);
  const hasAudio = capture.audioTrack !== null;
  const plan = await pickEncoderPlan(
    mediabunny,
    width,
    height,
    hasAudio,
    settings,
  );
  if (plan === null) return null;

  const output = await createRecordingOutput(mediabunny, capture, plan, {
    width,
    height,
    hasAudio,
    settings,
    recorderOptions: options,
  });
  const controls = createWebCodecsControls({
    ...output,
    elapsed: createElapsedStopwatch(),
  });
  return { mode: "webcodecs", ...controls };
}
