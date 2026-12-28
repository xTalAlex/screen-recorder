import { describe, expect, it } from "vitest";

import { validateCapture } from "@src/recording/validateCapture";

function createCapture(video: Partial<MediaStreamTrack>, audio: MediaStreamTrack | null = null) {
  return {
    videoTrack: { kind: "video", readyState: "live", ...video },
    audioTrack: audio,
  } as never;
}

describe("validateCapture", () => {
  it("accepts live video and optional live audio tracks", () => {
    expect(() => validateCapture(createCapture({}))).not.toThrow();
  });

  it("rejects ended or wrong-kind tracks", () => {
    expect(() => validateCapture(createCapture({ readyState: "ended" }))).toThrow(
      "Screen capture tracks are not live",
    );
    expect(() => validateCapture(createCapture({ kind: "audio" }))).toThrow(
      "Screen capture tracks are not live",
    );
  });
});
