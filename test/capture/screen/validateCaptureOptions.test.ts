import { describe, expect, it } from "vitest";

import { assertCaptureOptions } from "@src/capture/screen/validateCaptureOptions";

describe("assertCaptureOptions runtime validation", () => {
  it("rejects non-boolean capture flags", () => {
    expect(() => assertCaptureOptions({ microphone: "yes" as never })).toThrow(TypeError);
    expect(() => assertCaptureOptions({ systemAudio: 1 as never })).toThrow(TypeError);
    expect(() => assertCaptureOptions({ requireMicrophone: null as never })).toThrow(TypeError);
  });

  it("rejects invalid device ids, constraints and callbacks", () => {
    expect(() => assertCaptureOptions({ microphoneDeviceId: 1 as never })).toThrow(TypeError);
    expect(() => assertCaptureOptions({ microphoneConstraints: [] as never })).toThrow(TypeError);
    expect(() => assertCaptureOptions({ onWarning: "warn" as never })).toThrow(TypeError);
    expect(() => assertCaptureOptions({ onMicrophoneError: {} as never })).toThrow(TypeError);
  });

  it("rejects invalid nested microphone constraints", () => {
    expect(() =>
      assertCaptureOptions({
        microphoneConstraints: { echoCancellation: { ideal: "yes" as never } },
      }),
    ).toThrow(TypeError);
    expect(() =>
      assertCaptureOptions({
        microphoneConstraints: { deviceId: { unknown: "mic-1" } as never },
      }),
    ).toThrow(TypeError);
  });
});
