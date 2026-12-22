/** Resolved settings used by the capture and encoding pipeline. */
export interface RecorderSettings {
  maxDurationMs: number;
  sizeBudgetBytes: number;
  frameRateFps: number;
  maxVideoWidth: number;
  maxVideoHeight: number;
  audioBitrateBps: number;
  fallbackVideoBitrateBps: number;
  videoKeyframeIntervalSeconds: number;
}

/** Optional overrides accepted when configuring a recorder session. */
export type RecorderSettingsOverrides = Partial<RecorderSettings>;
