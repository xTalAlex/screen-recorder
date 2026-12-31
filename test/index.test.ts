import { describe, expect, it } from "vitest";

import * as publicApi from "@src/index";
import {
  AUTO_STOP_SIZE_RATIO,
  DEFAULT_AUDIO_BITRATE_BPS,
  DEFAULT_AUDIO_GAIN,
  DEFAULT_AUDIO_OUTPUT_STEREO,
  DEFAULT_FALLBACK_VIDEO_BITRATE_BPS,
  DEFAULT_FRAME_RATE_FPS,
  DEFAULT_MAX_DURATION_MS,
  DEFAULT_MAX_VIDEO_HEIGHT,
  DEFAULT_MAX_VIDEO_WIDTH,
  DEFAULT_RECORDER_SETTINGS,
  DEFAULT_SIZE_BUDGET_BYTES,
  DEFAULT_VIDEO_KEYFRAME_INTERVAL_SECONDS,
} from "@src/index";
const EXPECTED_RUNTIME_EXPORTS = [
  "AUTO_STOP_SIZE_RATIO",
  "DEFAULT_AUDIO_BITRATE_BPS",
  "DEFAULT_AUDIO_GAIN",
  "DEFAULT_AUDIO_OUTPUT_STEREO",
  "DEFAULT_FALLBACK_VIDEO_BITRATE_BPS",
  "DEFAULT_FRAME_RATE_FPS",
  "DEFAULT_MAX_DURATION_MS",
  "DEFAULT_MAX_VIDEO_HEIGHT",
  "DEFAULT_MAX_VIDEO_WIDTH",
  "DEFAULT_RECORDER_SETTINGS",
  "DEFAULT_SIZE_BUDGET_BYTES",
  "DEFAULT_VIDEO_KEYFRAME_INTERVAL_SECONDS",
  "configureDiagnostics",
  "createRecorderController",
  "createRecorderSession",
  "getRecorderErrorCode",
  "isRecordingSupported",
  "listMicrophones",
  "resetDiagnostics",
  "resolveRecorderSettings",
  "toRecorderError",
].sort();

describe("public API contract", () => {
  it("exports only the documented runtime API", () => {
    expect(Object.keys(publicApi).sort()).toEqual(EXPECTED_RUNTIME_EXPORTS);
  });

  it("keeps documented default settings stable and frozen", () => {
    expect(DEFAULT_RECORDER_SETTINGS).toEqual({
      maxDurationMs: DEFAULT_MAX_DURATION_MS,
      sizeBudgetBytes: DEFAULT_SIZE_BUDGET_BYTES,
      frameRateFps: DEFAULT_FRAME_RATE_FPS,
      maxVideoWidth: DEFAULT_MAX_VIDEO_WIDTH,
      maxVideoHeight: DEFAULT_MAX_VIDEO_HEIGHT,
      audioBitrateBps: DEFAULT_AUDIO_BITRATE_BPS,
      audioGain: DEFAULT_AUDIO_GAIN,
      audioOutputStereo: DEFAULT_AUDIO_OUTPUT_STEREO,
      fallbackVideoBitrateBps: DEFAULT_FALLBACK_VIDEO_BITRATE_BPS,
      videoKeyframeIntervalSeconds: DEFAULT_VIDEO_KEYFRAME_INTERVAL_SECONDS,
    });
    expect(DEFAULT_MAX_DURATION_MS).toBe(10 * 60 * 1000);
    expect(DEFAULT_SIZE_BUDGET_BYTES).toBe(50 * 1024 * 1024);
    expect(AUTO_STOP_SIZE_RATIO).toBe(0.9);
    expect(DEFAULT_AUDIO_BITRATE_BPS).toBe(128_000);
    expect(DEFAULT_AUDIO_GAIN).toBe(0.7);
    expect(DEFAULT_AUDIO_OUTPUT_STEREO).toBe(true);
    expect(Object.isFrozen(DEFAULT_RECORDER_SETTINGS)).toBe(true);
  });
});
