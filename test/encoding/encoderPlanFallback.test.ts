import { describe, expect, it, vi } from "vitest";

import { pickEncoderPlan } from "../../src/encoding";
import { DEFAULT_RECORDER_SETTINGS } from "../../src/settings";
import { createMediabunny } from "./encoderFixture";

describe("pickEncoderPlan fallbacks", () => {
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
