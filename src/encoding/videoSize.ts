import { DEFAULT_RECORDER_SETTINGS, type RecorderSettings } from "@src/settings";

/** Checks whether a track-reported dimension is usable. */
function isUsableDimension(value: number | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

/** Rounds to an even size that never exceeds the configured bound. */
function evenWithinBound(value: number, bound: number): number {
  const even = Math.round(value / 2) * 2;
  const maxEven = Math.max(2, Math.floor(bound / 2) * 2);
  return Math.max(2, Math.min(even, maxEven));
}

/** Computes even target dimensions within the configured video bounds. */
export function getScaledVideoSize(
  videoTrack: MediaStreamTrack,
  settings: RecorderSettings = DEFAULT_RECORDER_SETTINGS,
): {
  width: number;
  height: number;
} {
  const videoSettings = videoTrack.getSettings();
  const sourceWidth = videoSettings.width;
  const sourceHeight = videoSettings.height;
  const hasSize = isUsableDimension(sourceWidth) && isUsableDimension(sourceHeight);
  let width = settings.maxVideoWidth;
  let height = settings.maxVideoHeight;
  if (hasSize) {
    const scale = Math.min(
      1,
      settings.maxVideoWidth / sourceWidth,
      settings.maxVideoHeight / sourceHeight,
    );
    width = evenWithinBound(sourceWidth * scale, settings.maxVideoWidth);
    height = evenWithinBound(sourceHeight * scale, settings.maxVideoHeight);
  }
  return {
    width: evenWithinBound(width, settings.maxVideoWidth),
    height: evenWithinBound(height, settings.maxVideoHeight),
  };
}
