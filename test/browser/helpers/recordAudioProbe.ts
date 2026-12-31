export interface AudioQualityOptions {
  settings?: Record<string, number | boolean>;
  durationMs?: number;
}

export interface AudioProbeResult {
  warnings: string[];
  error: string | null;
  mimeType: string | null;
  channels: number;
  sampleRate: number;
}

interface StoredAudioData {
  channels: Float32Array[];
  sampleRate: number;
}

/** Records fake tones with the session API and stores decoded PCM on the page. */
export async function recordAudioProbe(config: AudioQualityOptions): Promise<AudioProbeResult> {
  const modulePath = "/dist/index.mjs";
  const api = (await import(modulePath)) as {
    createRecorderSession(input: Record<string, unknown>): {
      start(options?: Record<string, unknown>): Promise<boolean>;
      stop(): Promise<void>;
      dispose(): void;
    };
  };
  const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
  const warnings: string[] = [];
  let error: string | null = null;
  let result: { blob: Blob; mimeType: string } | null = null;
  let settle = () => {};
  const completed = new Promise<void>((resolve) => {
    settle = resolve;
  });
  const session = api.createRecorderSession({
    ...(config.settings ?? {}),
    onElapsed: () => {},
    onWarning: (warning: { code: string }) => warnings.push(warning.code),
    onError: (caught: { message?: string }) => {
      error = caught.message ?? "Recorder error";
      settle();
    },
    onStopped: (recording: { blob: Blob; mimeType: string }) => {
      result = recording;
      settle();
    },
  });
  const started = await session.start({ microphone: false, systemAudio: true });
  if (started) {
    await delay(config.durationMs ?? 1200);
    await session.stop();
  }
  await Promise.race([completed, delay(5000)]);
  session.dispose();
  const recording = result as { blob: Blob; mimeType: string } | null;
  const empty: AudioProbeResult = {
    warnings,
    error,
    mimeType: null,
    channels: 0,
    sampleRate: 0,
  };
  if (recording === null) return empty;
  const audioContext = new AudioContext({ sampleRate: 48_000 });
  const buffer = await audioContext
    .decodeAudioData(await recording.blob.arrayBuffer())
    .finally(() => void audioContext.close());
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, index) =>
    buffer.getChannelData(index).slice(),
  );
  const data: StoredAudioData = { channels, sampleRate: buffer.sampleRate };
  (globalThis as unknown as { __audioQualityData?: StoredAudioData }).__audioQualityData = data;
  return {
    warnings,
    error,
    mimeType: recording.mimeType,
    channels: buffer.numberOfChannels,
    sampleRate: buffer.sampleRate,
  };
}
