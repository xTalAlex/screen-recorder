// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { isRecordingSupported } from "@src/support";

function stubMediaRecorder(supported: boolean): void {
  const MediaRecorderStub = Object.assign(vi.fn(), {
    isTypeSupported: vi.fn(() => supported),
  });
  vi.stubGlobal("MediaRecorder", MediaRecorderStub);
}

describe("recording support", () => {
  beforeEach(() => {
    vi.stubGlobal("navigator", {
      mediaDevices: { getDisplayMedia: vi.fn() },
    });
    vi.stubGlobal("VideoEncoder", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("supports recording with WebCodecs", () => {
    expect(isRecordingSupported()).toBe(true);
  });

  it("supports recording with MediaRecorder fallback", () => {
    vi.stubGlobal("VideoEncoder", undefined);
    stubMediaRecorder(true);

    expect(isRecordingSupported()).toBe(true);
  });

  it("supports MediaRecorder even when no MIME type is reported as supported", () => {
    vi.stubGlobal("VideoEncoder", undefined);
    stubMediaRecorder(false);

    expect(isRecordingSupported()).toBe(true);
  });

  it("rejects insecure contexts and missing display media", () => {
    vi.stubGlobal("isSecureContext", false);
    expect(isRecordingSupported()).toBe(false);

    vi.stubGlobal("isSecureContext", true);
    vi.stubGlobal("navigator", { mediaDevices: {} });
    expect(isRecordingSupported()).toBe(false);
  });
});
