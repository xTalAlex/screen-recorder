import { describe, expect, it, vi } from "vitest";

import { pickEncoderPlan } from "../../src/encoding";
import { DEFAULT_RECORDER_SETTINGS } from "../../src/settings";

function createMediabunny(overrides: Record<string, unknown> = {}) {
  return {
    Quality: class {
      constructor(public options: unknown) {}
    },
    getFirstEncodableVideoCodec: vi.fn(async (codecs: string[]) =>
      codecs[0] ?? null,
    ),
    getFirstEncodableAudioCodec: vi.fn(async (codecs: string[]) =>
      codecs[0] ?? null,
    ),
    ...overrides,
  } as unknown as typeof import("mediabunny");
}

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

  it("returns null when no container can encode audio and video", async () => {
    const mediabunny = createMediabunny({
      getFirstEncodableVideoCodec: vi.fn(async () => null),
    });

    await expect(
      pickEncoderPlan(mediabunny, 640, 360, true),
    ).resolves.toBeNull();
  });

  it("passes the configured audio bitrate to the audio quality", async () => {
    const qualities: unknown[] = [];
    const mediabunny = createMediabunny({
      Quality: class {
        constructor(options: unknown) {
          qualities.push(options);
        }
      },
    });

    await pickEncoderPlan(mediabunny, 640, 360, true, {
      ...DEFAULT_RECORDER_SETTINGS,
      audioBitrateBps: 64_000,
    });

    expect(qualities).toContainEqual({ bitrate: 64_000 });
  });
});
