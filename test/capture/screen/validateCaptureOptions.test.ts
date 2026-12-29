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

  it("accepts valid numeric ranges and arrays but rejects invalid typed values and cycles", () => {
    expect(() =>
      assertCaptureOptions({
        microphoneConstraints: {
          sampleRate: { ideal: 48000, min: 44100 },
          deviceId: { exact: ["mic-1", "mic-2"] },
          advanced: undefined,
        },
      }),
    ).not.toThrow();
    expect(() =>
      assertCaptureOptions({
        microphoneConstraints: { echoCancellation: undefined, deviceId: undefined },
      }),
    ).not.toThrow();
    expect(() =>
      assertCaptureOptions({ microphoneConstraints: { latency: "fast" } as never }),
    ).toThrow(TypeError);
    expect(() =>
      assertCaptureOptions({ microphoneConstraints: { echoCancellation: [] as never } }),
    ).toThrow(TypeError);
    expect(() =>
      assertCaptureOptions({ microphoneConstraints: { deviceId: [undefined] } as never }),
    ).toThrow(TypeError);
    expect(() =>
      assertCaptureOptions({ microphoneConstraints: { sampleRate: { min: 50000, max: 40000 } } }),
    ).toThrow(TypeError);
    expect(() => assertCaptureOptions({ microphoneConstraints: { sampleRate: -1 } })).toThrow(
      TypeError,
    );
    const cyclic: Record<string, unknown> = {};
    cyclic.advanced = [cyclic];
    expect(() => assertCaptureOptions({ microphoneConstraints: cyclic as never })).toThrow(
      "cyclic",
    );
  });
});
