import { describe, expect, it, vi } from "vitest";

import { pickEncoderPlan } from "@src/encoding";
import { createMediabunny } from "./helpers/mediabunnyFixture";

describe("pickEncoderPlan", () => {
  it("prefers WebM with Opus audio when available", async () => {
    const mediabunny = createMediabunny();

    const plan = await pickEncoderPlan(mediabunny, 640, 360, true);

    expect(plan).toEqual({
      container: "webm",
      videoCodec: "vp9",
      audioCodec: "opus",
    });
  });

  it("omits the audio codec when there is no audio", async () => {
    const mediabunny = createMediabunny();

    const plan = await pickEncoderPlan(mediabunny, 640, 360, false);

    expect(plan).toEqual({
      container: "webm",
      videoCodec: "vp9",
      audioCodec: null,
    });
  });

  it("falls back to MP4 when WebM video is unsupported", async () => {
    const mediabunny = createMediabunny({
      getFirstEncodableVideoCodec: vi.fn(async (codecs: string[]) =>
        codecs.includes("avc") ? "avc" : null,
      ),
    });

    const plan = await pickEncoderPlan(mediabunny, 640, 360, true);

    expect(plan).toEqual({
      container: "mp4",
      videoCodec: "avc",
      audioCodec: "aac",
    });
  });
});
