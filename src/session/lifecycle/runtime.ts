import type { ScreenCapture } from "../../capture";
import type { RecordingClock } from "../../clock";
import type { ActiveRecording, RecordingResult } from "../../recording";
import type { UnloadGuard } from "../unloadGuard";

/** Current lifecycle state of a recorder session. */
export type SessionStatus =
  | "idle"
  | "starting"
  | "recording"
  | "paused"
  | "stopping"
  | "disposed";

/** Mutable state shared by the session lifecycle actions. */
export interface SessionRuntime {
  capture: ScreenCapture | null;
  recording: ActiveRecording | null;
  status: SessionStatus;
  microphoneMuted: boolean;
  clock: RecordingClock;
  unloadGuard: UnloadGuard;
  onTrackEnded: () => void;
  onStopped(result: RecordingResult): void;
  onError(error: unknown): void;
}
