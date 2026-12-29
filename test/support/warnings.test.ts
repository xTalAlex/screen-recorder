import { describe, expect, it } from "vitest";

import {
  RECORDER_WARNING_CODES,
  RECORDER_WARNING_FACTORIES,
  isRecorderWarningCode,
} from "@src/support/warnings";

describe("warning catalog", () => {
  it("lists every factory code without duplicates", () => {
    expect(new Set(RECORDER_WARNING_CODES).size).toBe(RECORDER_WARNING_CODES.length);
    expect([...RECORDER_WARNING_CODES].sort()).toEqual(
      Object.keys(RECORDER_WARNING_FACTORIES).sort(),
    );
  });

  it("accepts only supported warning codes", () => {
    RECORDER_WARNING_CODES.forEach((code) => {
      expect(isRecorderWarningCode(code)).toBe(true);
    });
    expect(isRecorderWarningCode("unknown")).toBe(false);
    expect(isRecorderWarningCode(null)).toBe(false);
  });

  it("builds dynamic warnings with causes and microphone state", () => {
    const cause = new Error("boom");

    expect(RECORDER_WARNING_FACTORIES["audio-context-resume-failed"](cause)).toMatchObject({
      code: "audio-context-resume-failed",
      cause,
    });
    expect(RECORDER_WARNING_FACTORIES["mixer-fallback"](2, cause)).toMatchObject({
      code: "mixer-fallback",
      message: expect.stringContaining("dropping 2 track(s)"),
      cause,
    });
    expect(RECORDER_WARNING_FACTORIES["microphone-fallback"](cause)).toMatchObject({
      code: "microphone-fallback",
      cause,
    });
    expect(RECORDER_WARNING_FACTORIES["silent-recording"](true).message).toBe(
      "Screen recording has no audio; the recording will be silent",
    );
    expect(RECORDER_WARNING_FACTORIES["silent-recording"](false).message).toBe(
      "Screen recording has no audio and microphone capture is disabled; the recording will be silent",
    );
  });
});
