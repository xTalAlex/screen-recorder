import { vi } from "vitest";

import { createRecorderSession } from "@src/session";
import type { RecorderSettingsOverrides } from "@src/settings";
import { createFakeCapture } from "./fakeCapture";
import { createRecordingResult } from "./recordingResultFixture";
import { captureMocks, pipelineMocks } from "./sessionMocks";

/** Configures mocked capture and recorder dependencies for a session test. */
export function installSessionHarness(settings: RecorderSettingsOverrides = {}) {
  const fakeCapture = createFakeCapture();
  const stopMock = vi.fn().mockResolvedValue(createRecordingResult());
  const cancelMock = vi.fn().mockResolvedValue(undefined);
  const pauseMock = vi.fn();
  const resumeMock = vi.fn();
  const onElapsed = vi.fn();
  const onStopped = vi.fn();
  const onError = vi.fn();
  const onStateChange = vi.fn();
  captureMocks.captureScreen.mockResolvedValue(fakeCapture.capture);
  captureMocks.isCaptureCancelled.mockReturnValue(false);
  pipelineMocks.startRecorder.mockResolvedValue({
    mode: "webcodecs",
    stop: stopMock,
    cancel: cancelMock,
    pause: pauseMock,
    resume: resumeMock,
  });
  const session = createRecorderSession({
    ...settings,
    onElapsed,
    onStopped,
    onError,
    onStateChange,
  });
  return {
    fakeCapture,
    stopMock,
    cancelMock,
    pauseMock,
    resumeMock,
    onElapsed,
    onStopped,
    onError,
    onStateChange,
    session,
  };
}
