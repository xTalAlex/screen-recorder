import type { ScreenCapture } from "@src/capture/screen";
import { startRecorder } from "@src/recording";
import type { RecorderSettings } from "@src/settings";
import type { RecorderStartOptions } from "@src/session/types";
import { endSession } from "@src/session/lifecycle/end/endSession";
import { failSession } from "@src/session/lifecycle/end/failSession";
import { transitionSessionStatus } from "@src/session/status";
import { applyMicrophoneMute, type SessionState } from "@src/session/lifecycle/state";
import { deferAction } from "@src/support/defer";
import {
  isCurrentStartAttempt,
  releaseAttemptCapture,
} from "@src/session/lifecycle/begin/startAttempt";

/** Runs capture setup and recorder startup for one owned start attempt. */
export async function runStartAttempt(
  state: SessionState,
  capture: ScreenCapture,
  controller: AbortController,
  settings: RecorderSettings,
  startOptions: RecorderStartOptions,
): Promise<boolean> {
  const onTrackEnded = (): void => {
    if (isCurrentStartAttempt(state, controller)) void endSession(state);
  };
  state.capture = capture;
  state.onTrackEnded = onTrackEnded;
  state.microphoneMuted = startOptions.microphoneMuted ?? false;
  applyMicrophoneMute(state);
  capture.videoTrack.addEventListener("ended", onTrackEnded);
  let started = false;
  let pendingSizeLimit = false;
  try {
    const recording = await startRecorder(capture, {
      settings,
      onError: (error) => {
        if (isCurrentStartAttempt(state, controller)) {
          deferAction(() => {
            if (isCurrentStartAttempt(state, controller)) void failSession(state, error);
          });
        }
      },
      onSizeLimit: () => {
        if (isCurrentStartAttempt(state, controller)) {
          if (state.status === "beginning") {
            pendingSizeLimit = true;
          } else if (state.status === "recording" || state.status === "paused") {
            deferAction(() => {
              const active = state.status === "recording" || state.status === "paused";
              if (isCurrentStartAttempt(state, controller) && active) void endSession(state);
            });
          }
        }
      },
      onWarning: state.onWarning,
    });
    if (isCurrentStartAttempt(state, controller) && state.status === "beginning") {
      state.recording = recording;
      state.clock.start();
      state.unloadGuard.activate();
      transitionSessionStatus(state, "recording");
      started = true;
      if (pendingSizeLimit) void endSession(state);
    } else {
      await recording.cancel().catch(() => {});
      releaseAttemptCapture(state, capture, onTrackEnded);
    }
  } catch (error) {
    releaseAttemptCapture(state, capture, onTrackEnded);
    throw error;
  }
  return started;
}
