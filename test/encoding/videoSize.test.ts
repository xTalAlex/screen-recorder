import { describe, expect, it } from "vitest";

import { getScaledVideoSize } from "@src/encoding";
import { DEFAULT_RECORDER_SETTINGS } from "@src/settings";

function createTrack(width?: number, height?: number): MediaStreamTrack {
  return {
    getSettings: () => ({ width, height }),
  } as unknown as MediaStreamTrack;
}

describe("getScaledVideoSize", () => {
  it("keeps small sources unchanged and even", () => {
    expect(getScaledVideoSize(createTrack(640, 360))).toEqual({
      width: 640,
      height: 360,
    });
  });

  it("scales large sources down to the configured bounds", () => {
    expect(getScaledVideoSize(createTrack(1920, 1080))).toEqual({
      width: 1280,
      height: 720,
    });
  });

  it("rounds odd dimensions to even values", () => {
    expect(
      getScaledVideoSize(createTrack(641, 361), {
        ...DEFAULT_RECORDER_SETTINGS,
        maxVideoWidth: 1000,
        maxVideoHeight: 1000,
      }),
    ).toEqual({ width: 642, height: 362 });
  });

  it("falls back to the max bounds when settings are missing", () => {
    const size = getScaledVideoSize(createTrack());

    expect(size.width).toBe(DEFAULT_RECORDER_SETTINGS.maxVideoWidth);
    expect(size.height).toBe(DEFAULT_RECORDER_SETTINGS.maxVideoHeight);
  });

  it("never returns dimensions below 2 pixels", () => {
    const size = getScaledVideoSize(createTrack(1, 1));

    expect(size).toEqual({ width: 2, height: 2 });
  });
});

describe("getScaledVideoSize guards", () => {
  it("avoids stretching when only one source dimension is reported", () => {
    expect(getScaledVideoSize(createTrack(1920))).toEqual({
      width: DEFAULT_RECORDER_SETTINGS.maxVideoWidth,
      height: DEFAULT_RECORDER_SETTINGS.maxVideoHeight,
    });
  });

  it("never exceeds an odd maximum bound when rounding", () => {
    const size = getScaledVideoSize(createTrack(1000, 1000), {
      ...DEFAULT_RECORDER_SETTINGS,
      maxVideoWidth: 999,
      maxVideoHeight: 999,
    });

    expect(size.width).toBeLessThanOrEqual(999);
    expect(size.height).toBeLessThanOrEqual(999);
    expect(size.width % 2).toBe(0);
    expect(size.height % 2).toBe(0);
  });
});
