/** Resolved settings used by the capture and encoding pipeline. */
export interface RecorderSettings {
  maxDurationMs: number;
  sizeBudgetBytes: number;
  frameRateFps: number;
  maxVideoWidth: number;
  maxVideoHeight: number;
  audioBitrateBps: number;
  /** Linear master gain applied to the captured audio before limiting and encoding. */
  audioGain: number;
  /** Encode stereo audio; set false to downmix to mono in Web Audio. */
  audioOutputStereo: boolean;
  fallbackVideoBitrateBps: number;
  videoKeyframeIntervalSeconds: number;
}

/** Optional overrides accepted when configuring a recorder session. */
export type RecorderSettingsOverrides = Partial<RecorderSettings>;
