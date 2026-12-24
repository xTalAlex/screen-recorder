import { describe, expect, it, vi } from "vitest";

import { DEFAULT_RECORDER_SETTINGS } from "@src/settings";
import { buildCaptureOptions } from "@src/session/lifecycle/begin/captureOptions";

describe("session capture options", () => {
  it("normalizes optional microphone errors into RecorderError", () => {
    const onMicrophoneError = vi.fn();
    const options = buildCaptureOptions(DEFAULT_RECORDER_SETTINGS, {
      microphoneDeviceId: "mic-1",
      requireMicrophone: false,
      onMicrophoneError,
    });
    const error = new Error("Mic denied");
    error.name = "NotAllowedError";

    options.onMicrophoneError?.(error);

    expect(onMicrophoneError).toHaveBeenCalledWith({
      code: "permission-denied",
      message: "Mic denied",
      cause: error,
    });
  });
});
