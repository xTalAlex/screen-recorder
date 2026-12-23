import {
  DEFAULT_RECORDER_SETTINGS,
  type RecorderSettings,
} from "@src/settings";

/** Computes even target dimensions within the configured video bounds. */
export function getScaledVideoSize(
  videoTrack: MediaStreamTrack,
  settings: RecorderSettings = DEFAULT_RECORDER_SETTINGS,
): {
  width: number;
  height: number;
} {
  const videoSettings = videoTrack.getSettings();
  const sourceWidth = videoSettings.width ?? settings.maxVideoWidth;
  const sourceHeight = videoSettings.height ?? settings.maxVideoHeight;
  const scale = Math.min(
    1,
    settings.maxVideoWidth / sourceWidth,
    settings.maxVideoHeight / sourceHeight,
  );
  return {
    width: Math.max(2, Math.round((sourceWidth * scale) / 2) * 2),
    height: Math.max(2, Math.round((sourceHeight * scale) / 2) * 2),
  };
}
