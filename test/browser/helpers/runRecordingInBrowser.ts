import type {
  SessionError,
  SessionRunOptions,
  SessionRunOutcome,
  SessionWarning,
} from "./sessionTypes";

export const runRecordingInBrowser = async (
  config: SessionRunOptions,
): Promise<SessionRunOutcome> => {
  if (config.fallback) {
    Object.defineProperty(globalThis, "VideoEncoder", { configurable: true, value: undefined });
    Object.defineProperty(globalThis, "AudioEncoder", { configurable: true, value: undefined });
  }
  const modulePath = "/dist/index.mjs";
  const api = (await import(modulePath)) as {
    createRecorderSession(input: Record<string, unknown>): {
      start(options?: Record<string, unknown>): Promise<boolean>;
      stop(): Promise<void>;
      dispose(): void;
      getStatus(): string;
    };
  };
  const warnings: SessionWarning[] = [];
  let error: SessionError | null = null;
  let stopError: SessionError | null = null;
  let micError: SessionError | null = null;
  let result: SessionRunOutcome["result"] = null;
  let blob: Blob | null = null;
  let settle!: () => void;
  const autoStopped = new Promise<void>((resolve) => {
    settle = resolve;
  });
  const session = api.createRecorderSession({
    ...(config.settings ?? {}),
    onElapsed: () => {},
    onStopped: (recording: { blob: Blob; mimeType: string; durationMs: number }) => {
      blob = recording.blob;
      result = {
        size: recording.blob.size,
        mimeType: recording.mimeType,
        durationMs: recording.durationMs,
        width: null,
        height: null,
      };
      settle();
    },
    onError: (caught: SessionError) => {
      error = { code: caught.code, message: caught.message };
      settle();
    },
    onWarning: (message: string, caught?: unknown) => {
      const detail = caught instanceof Error ? `${caught.name}: ${caught.message}` : String(caught);
      warnings.push({ message, error: detail });
    },
  });
  let started = false;
  try {
    started = await session.start({
      ...(config.start ?? {}),
      onMicrophoneError: (caught: SessionError) => {
        micError = { code: caught.code, message: caught.message };
      },
    });
    if (config.waitForAutoStop) {
      await Promise.race([
        autoStopped,
        new Promise<void>((resolve) => setTimeout(resolve, config.timeoutMs ?? 4000)),
      ]);
    } else {
      await new Promise<void>((resolve) => setTimeout(resolve, config.durationMs ?? 600));
      await session.stop();
    }
  } catch (caught) {
    stopError = caught as SessionError;
  }
  const settledResult = result as SessionRunOutcome["result"];
  if (blob !== null && settledResult !== null) {
    const url = URL.createObjectURL(blob);
    const video = document.createElement("video");
    video.muted = true;
    video.preload = "metadata";
    video.src = url;
    await new Promise<void>((resolve) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => resolve();
      setTimeout(resolve, 2000);
    });
    settledResult.width = video.videoWidth || null;
    settledResult.height = video.videoHeight || null;
    URL.revokeObjectURL(url);
  }
  const status = session.getStatus();
  session.dispose();
  return { started, warnings, error, stopError, micError, result, status };
};
