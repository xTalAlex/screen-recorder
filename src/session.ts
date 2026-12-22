import type { ScreenCapture } from "./capture";
import { captureScreen, isCaptureCancelled } from "./capture";
import type { ActiveRecording, RecordingResult } from "./recording";
import { startRecorder } from "./recording";
import { createRecordingClock } from "./recordingClock";
import {
  resolveRecorderSettings,
  type RecorderSettingsOverrides,
} from "./settings";

/** Options passed when starting a recording session. */
export interface RecorderStartOptions {
  microphoneDeviceId?: string;
  microphoneMuted?: boolean;
}

/** Options for creating a recorder session and configuring its limits. */
export interface RecorderSessionOptions extends RecorderSettingsOverrides {
  onElapsed(ms: number): void;
  onStopped(result: RecordingResult): void;
  onError(error: unknown): void;
}

/** Handle to a screen recording session. */
export interface RecorderSession {
  start(options?: RecorderStartOptions): Promise<boolean>;
  stop(): Promise<void>;
  pause(): void;
  resume(): void;
  setMicrophoneMuted(muted: boolean): void;
  dispose(): void;
}

/** Creates a recorder session that manages capture, encoding and lifecycle. */
export function createRecorderSession(
  options: RecorderSessionOptions,
): RecorderSession {
  const settings = resolveRecorderSettings(options);
  let capture: ScreenCapture | null = null;
  let activeRecording: ActiveRecording | null = null;
  let stopping = false;
  let microphoneMuted = false;
  let paused = false;
  const clock = createRecordingClock({
    maxDurationMs: settings.maxDurationMs,
    onTick: (ms) => options.onElapsed(ms),
    onMaxDuration: () => void stop(),
  });
  function handleBeforeUnload(event: BeforeUnloadEvent): void {
    event.preventDefault();
    event.returnValue = "";
  }
  function setUnloadGuard(active: boolean): void {
    if (active) {
      window.addEventListener("beforeunload", handleBeforeUnload);
    } else {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    }
  }
  function applyMicrophoneMute(): void {
    const tracks = capture?.micStream?.getAudioTracks() ?? [];
    tracks.forEach((track) => (track.enabled = !microphoneMuted));
  }
  function pause(): void {
    if (!stopping && activeRecording !== null && !paused) {
      paused = true;
      clock.pause();
      activeRecording.pause();
    }
  }
  function resume(): void {
    if (!stopping && activeRecording !== null && paused) {
      paused = false;
      clock.resume();
      activeRecording.resume();
    }
  }
  function setMicrophoneMuted(muted: boolean): void {
    microphoneMuted = muted;
    applyMicrophoneMute();
  }
  function releaseCapture(): void {
    if (capture !== null) {
      capture.videoTrack.removeEventListener("ended", handleStopRequest);
      capture.release();
      capture = null;
    }
  }
  async function abort(error: unknown): Promise<void> {
    if (!stopping && activeRecording !== null) {
      stopping = true;
      clock.stop();
      setUnloadGuard(false);
      const currentRecording = activeRecording;
      activeRecording = null;
      await currentRecording.cancel().catch(() => {});
      releaseCapture();
      options.onError(error);
      stopping = false;
    }
  }
  async function stop(): Promise<void> {
    if (!stopping && activeRecording !== null) {
      stopping = true;
      clock.stop();
      setUnloadGuard(false);
      const currentRecording = activeRecording;
      activeRecording = null;
      try {
        const result = await currentRecording.stop();
        releaseCapture();
        options.onStopped(result);
      } catch (error) {
        console.error("Recording stop failed", error);
        releaseCapture();
        options.onError(error);
      } finally {
        stopping = false;
      }
    }
  }
  function handleStopRequest(): void {
    void stop();
  }
  async function start(
    startOptions: RecorderStartOptions = {},
  ): Promise<boolean> {
    let started = false;
    try {
      capture = await captureScreen({
        microphoneDeviceId: startOptions.microphoneDeviceId,
        frameRateFps: settings.frameRateFps,
      });
      microphoneMuted = startOptions.microphoneMuted ?? false;
      applyMicrophoneMute();
      capture.videoTrack.addEventListener("ended", handleStopRequest);
      activeRecording = await startRecorder(capture, {
        settings,
        onError: (error: unknown) => void abort(error),
        onSizeLimit: handleStopRequest,
      });
      stopping = false;
      paused = false;
      clock.start();
      setUnloadGuard(true);
      started = true;
    } catch (error) {
      releaseCapture();
      activeRecording = null;
      if (!isCaptureCancelled(error)) {
        throw error;
      }
    }
    return started;
  }
  function dispose(): void {
    clock.stop();
    setUnloadGuard(false);
    void activeRecording?.cancel().catch(() => {});
    activeRecording = null;
    releaseCapture();
  }
  return { start, stop, pause, resume, setMicrophoneMuted, dispose };
}
