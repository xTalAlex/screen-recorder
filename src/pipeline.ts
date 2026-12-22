import type { ScreenCapture } from "./capture";
import { createMediaRecorderRecording } from "./fallbackRecorder";
import type { RecorderSettingsOverrides } from "./settings";
import { createWebCodecsRecording } from "./webCodecsRecorder";

/** Result of a completed screen recording. */
export interface RecordingResult {
  blob: Blob;
  mimeType: string;
  durationMs: number;
}

/** Callbacks and settings used by the recording pipeline. */
export interface RecorderOptions {
  settings?: RecorderSettingsOverrides;
  /** Called when encoding fails; the caller should stop/cancel the recording. */
  onError?: (error: Error) => void;
  /** Called once when the encoded output reaches the size budget threshold. */
  onSizeLimit?: () => void;
}

/** Handle to an active recording that can be stopped or cancelled. */
export interface ActiveRecording {
  mode: "webcodecs" | "mediarecorder";
  stop(): Promise<RecordingResult>;
  cancel(): Promise<void>;
  pause(): void;
  resume(): void;
}

/** Starts recording with WebCodecs when available, otherwise MediaRecorder. */
export async function startRecorder(
  capture: ScreenCapture,
  options: RecorderOptions = {},
): Promise<ActiveRecording> {
  const hasWebCodecs =
    typeof globalThis !== "undefined" &&
    "VideoEncoder" in globalThis &&
    (capture.audioTrack === null || "AudioEncoder" in globalThis);
  let recording: ActiveRecording | null = null;

  if (hasWebCodecs) {
    try {
      recording = await createWebCodecsRecording(capture, options);
    } catch (error) {
      console.warn("WebCodecs recording failed, using fallback", error);
      recording = null;
    }
  }

  if (recording === null) {
    recording = createMediaRecorderRecording(capture, options);
  }

  return recording;
}
