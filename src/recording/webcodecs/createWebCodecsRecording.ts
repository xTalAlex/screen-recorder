import type { ScreenCapture } from "@src/capture/screen";
import { getScaledVideoSize, pickEncoderPlan } from "@src/encoding";
import { resolveRecorderSettings } from "@src/settings";
import { createElapsedStopwatch } from "@src/clock";
import type { ActiveRecording, RecorderOptions } from "@src/recording/types";
import { createRecordingOutput } from "@src/recording/webcodecs/output/createRecordingOutput";
import { createWebCodecsControls } from "@src/recording/webcodecs/createWebCodecsControls";
import { START_TIMEOUT_MS } from "@src/recording/timeouts";
import { withTimeout } from "@src/support/withTimeout";

type Mediabunny = typeof import("mediabunny");

/** Returns the remaining startup budget, clamped to zero. */
function remainingTimeout(deadline: number): number {
  return Math.max(0, deadline - Date.now());
}

/** Builds an ActiveRecording backed by WebCodecs sources from mediabunny. */
export async function createWebCodecsRecording(
  capture: ScreenCapture,
  options: RecorderOptions = {},
): Promise<ActiveRecording | null> {
  const settings = resolveRecorderSettings(options.settings);
  const deadline = Date.now() + START_TIMEOUT_MS;
  const mediabunny: Mediabunny = await withTimeout(
    import("mediabunny"),
    remainingTimeout(deadline),
    "Timed out loading WebCodecs encoder",
  );
  const { width, height } = getScaledVideoSize(capture.videoTrack, settings);
  const hasAudio = capture.audioTrack !== null;
  const plan = await withTimeout(
    pickEncoderPlan(mediabunny, width, height, hasAudio, settings),
    remainingTimeout(deadline),
    "Timed out probing WebCodecs codecs",
  );
  let recording: ActiveRecording | null = null;
  if (plan !== null) {
    const output = await createRecordingOutput(mediabunny, capture, plan, {
      width,
      height,
      hasAudio,
      settings,
      recorderOptions: options,
      startTimeoutMs: remainingTimeout(deadline),
    });
    const controls = createWebCodecsControls({
      ...output,
      elapsed: createElapsedStopwatch(),
    });
    recording = { mode: "webcodecs", ...controls };
  }
  return recording;
}
