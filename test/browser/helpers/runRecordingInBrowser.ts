import type {
  BrowserSession,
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
    createRecorderSession(input: Record<string, unknown>): BrowserSession;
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
  const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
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
    onWarning: (warning: { code: string; message: string; cause?: unknown }) => {
      const { cause } = warning;
      const detail = cause instanceof Error ? `${cause.name}: ${cause.message}` : String(cause);
      warnings.push({ code: warning.code, message: warning.message, error: detail });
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
    if (config.endScreenShareAfterMs !== undefined) {
      await delay(config.endScreenShareAfterMs);
      (globalThis as { __fakeCaptureEndShare?: () => void }).__fakeCaptureEndShare?.();
    }
    if (config.waitForAutoStop) {
      await Promise.race([autoStopped, delay(config.timeoutMs ?? 4000)]);
    } else {
      if (config.pauseAfterMs !== undefined) {
        await delay(config.pauseAfterMs);
        session.pause();
        await delay(config.pauseDurationMs ?? 300);
        session.resume();
      }
      await delay(config.durationMs ?? 600);
      await session.stop();
    }
  } catch (caught) {
    const { code, name, message } = caught as SessionError;
    stopError = { code, name, message };
  }
  const settledResult = result as SessionRunOutcome["result"];
  if (blob !== null && settledResult !== null) {
    const url = URL.createObjectURL(blob);
    const video = Object.assign(document.createElement("video"), { muted: true, src: url });
    await new Promise<void>((resolve) => {
      video.onloadedmetadata = video.onerror = () => resolve();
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
