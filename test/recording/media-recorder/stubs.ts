import { vi } from "vitest";

import { FakeMediaRecorder } from "./helpers";

/** Installs fake MediaRecorder and MediaStream globals with fake timers. */
export function installMediaRecorderStubs(): void {
  FakeMediaRecorder.instances = [];
  vi.useFakeTimers();
  vi.stubGlobal("MediaRecorder", FakeMediaRecorder);
  vi.stubGlobal(
    "MediaStream",
    class {
      constructor(public tracks: unknown[]) {}
      getTracks() {
        return this.tracks;
      }
    },
  );
}
