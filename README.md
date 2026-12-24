# @talale/screen-recorder

[![CI](https://github.com/xTalAlex/screen-recorder/actions/workflows/ci.yml/badge.svg)](https://github.com/xTalAlex/screen-recorder/actions/workflows/ci.yml)

**Headless screen recorder for the web** — capture screen and audio in the browser with your own UI.

A small, framework-agnostic library that records the screen and audio, mixes the available tracks and returns a ready-to-use `Blob`. It ships no UI: you build the interface, the library handles capture, encoding and the recording lifecycle.

## Why this package

- **Screen + audio capture** — records screen video and mixes system audio and microphone input into a single output.
- **WebCodecs encoding** — encodes with [mediabunny](https://mediabunny.dev) (VP9/VP8 + Opus in WebM, AVC + AAC in MP4) and falls back to `MediaRecorder` automatically.
- **Microphone control** — choose an input device, mute/unmute at runtime and optionally require microphone capture.
- **Recording controls** — pause/resume, elapsed timer, automatic stop on maximum duration and output size budget.
- **Sensible defaults** — tuned for reasonable recording length and quality; frame rate, resolution, bitrates, keyframes and limits are all configurable.
- **Headless by design** — no UI dependencies and no framework lock-in. Preview, upload and storage stay in your application.
- **Optional observable controller** — lifecycle wiring and a stable snapshot store, useful for driving your own UI.
- **Structured errors** — every public API reports the same `RecorderError` shape with stable error codes.
- **SSR-safe** — browser APIs are only touched at runtime, so importing during server rendering is safe.

## Installation

```bash
npm install @talale/screen-recorder
```

Works with any package manager (`pnpm add`, `yarn add`, `bun add`). The package is ESM-only and ships TypeScript declarations.

## Usage

```ts
import {
  createRecorderSession,
  isRecordingSupported,
  listMicrophones,
  type RecorderError,
} from "@talale/screen-recorder";

if (!isRecordingSupported()) {
  throw new Error("Screen recording is not supported in this browser");
}

const microphones = await listMicrophones();

const session = createRecorderSession({
  maxDurationMs: 10 * 60 * 1000,
  sizeBudgetBytes: 50 * 1024 * 1024,
  onElapsed: (ms) => console.log(`${Math.floor(ms / 1000)}s`),
  onStopped: (result) => {
    // result: { blob, mimeType, durationMs }
    console.log(result.mimeType, result.durationMs, result.blob.size);
  },
  onError: (error: RecorderError) => {
    console.error(error.code, error.message, error.cause);
  },
});

try {
  const started = await session.start({
    microphoneDeviceId: microphones[0]?.deviceId,
    microphoneMuted: false,
  });

  if (started) {
    session.pause();
    session.resume();
    session.setMicrophoneMuted(true);
    await session.stop();
  }
} finally {
  session.dispose();
}
```

### What happens

1. `start()` asks the browser for screen capture and, if available, a microphone track.
2. Audio tracks from the screen and microphone are mixed with the Web Audio API when needed.
3. Video and audio are encoded with WebCodecs through `mediabunny`, falling back to `MediaRecorder`.
4. `stop()` finalizes the recording and delivers `{ blob, mimeType, durationMs }` to `onStopped`.
5. `dispose()` releases capture tracks and listeners and cancels any pending or active recording.

Recordings are accumulated in memory as a `Blob` before `onStopped`, so keep `sizeBudgetBytes` and `maxDurationMs` bounded for the target devices.

### Session lifecycle

- `start()` moves the session through `beginning` to `recording`.
  - Resolves to `true` when capture starts.
  - Resolves to `false` when the user cancels the share picker or the pending start is stopped/disposed.
  - Rejects with a `RecorderError` if capture fails or the session is not idle (for example, already recording or disposed).
- `pause()` / `resume()` toggle between `recording` and `paused`.
- `stop()` (or an automatic limit / ended screen track) moves through `ending` and reports the result via `onStopped` or failure via `onError`. After a normal stop, the session returns to `idle` and can be started again.
- `stop()` during permission prompts cancels the pending start.
- `dispose()` is permanent: it cancels any pending or active recording, releases all capture tracks and moves the session to `disposed`.
- `getStatus()` returns the current status: `idle`, `beginning`, `recording`, `paused`, `ending` or `disposed`.

### High-level controller

`createRecorderController` is an optional framework-agnostic observable store around the session. Use it when you want lifecycle wiring and a single snapshot to drive your UI; use `createRecorderSession` directly when you need full control.

```ts
import { createRecorderController } from "@talale/screen-recorder";

const recorder = createRecorderController({
  maxDurationMs: 10 * 60 * 1000,
  sizeBudgetBytes: 50 * 1024 * 1024,
  preview: true,
  onStopped: (result) => console.log(result.mimeType, result.blob.size),
});

const unsubscribe = recorder.subscribe(() => {
  const snapshot = recorder.getSnapshot();
  console.log(
    snapshot.status,
    snapshot.recordingSupported,
    snapshot.elapsedMs,
    snapshot.previewUrl,
  );
});

recorder.checkBrowserSupport();
await recorder.start();
recorder.togglePause();
await recorder.stop();
recorder.discard();
unsubscribe();
recorder.dispose();
```

Controller options extend `RecorderSettingsOverrides` and accept `preview` (default `false`), `defaultMicrophoneLabelPrefix`, `listMicrophones` (custom loader, default `listMicrophones`), initial `selectedMicrophoneId` and `microphoneMuted`, default `requireMicrophone` / `onMicrophoneError` for starts, `onStopped(result)` / `onError(error)` callbacks for recording lifecycle and error events, and `classifyError` to customize error codes.

`getSnapshot()` returns the current snapshot with `status` (`idle`, `requesting`, `recording`, `paused`, `stopping`, `stopped`, `error`, `disposed`), `recordingSupported` (`null` until `checkBrowserSupport()` is called), `elapsedMs`, `microphoneMuted`, `selectedMicrophoneId`, `microphones`, `microphonesLoading`, `microphonesError`, `result`, `previewUrl` and `error` (`RecorderError | null`). Snapshots are stable between changes, and `subscribe(listener)` returns an unsubscribe function — compatible with vanilla JS, React (`useSyncExternalStore`), Vue, Alpine and others. Preview object URLs are created when `preview` is enabled (default `false`) and revoked on `discard()`, `start()` and `dispose()`.

`start(options?)` accepts `RecorderStartOptions`; per-start `microphoneDeviceId` and `microphoneMuted` update controller state and take precedence over controller defaults. `start()` resolves to `true` when capture starts and `false` on user cancellation; a real start failure updates the snapshot to `error`, invokes `onError` and rejects with the same `RecorderError`. `checkBrowserSupport()` updates `recordingSupported` and notifies subscribers only when the value changes. `loadMicrophones()` updates `microphones` / `microphonesLoading`, records failures in `microphonesError`, invokes `onError` and rejects with the same `RecorderError` without clearing the previous list; stale concurrent responses and responses after `dispose()` are ignored. `discard()` only clears completed (`stopped` or `error`) results. `dispose()` moves the controller to `disposed`, revokes preview URLs and clears listeners. `onStopped` is called after a successful stop; `onError` is called for start, recording, stop and microphone-loading failures with the same `RecorderError` stored in the snapshot; `classifyError` customizes error codes across all controller errors. The controller exposes `getSnapshot()`, `subscribe(listener)`, `checkBrowserSupport()`, `loadMicrophones()`, `setSelectedMicrophoneId(deviceId)`, `setMicrophoneMuted(muted)`, `start(options?)`, `stop()`, `pause()`, `resume()`, `togglePause()`, `discard()` and `dispose()`. Browser APIs are only touched when methods are called, so creating a controller during SSR is safe.

## API

### `createRecorderSession(options)`

Creates a recorder session. Callbacks are required unless marked optional; all numeric settings are optional and fall back to the defaults below. Invalid numeric values (non-finite, zero/negative, or video dimensions below 2) throw a `RangeError`.

#### Callbacks

| Option          | Required | Description                                                               |
| --------------- | -------- | ------------------------------------------------------------------------- |
| `onElapsed`     | yes      | Called every 200 ms with elapsed recording time, excluding pauses.        |
| `onStopped`     | yes      | Called with the recording result when `stop()` completes.                 |
| `onError`       | yes      | Called with a `RecorderError` when recording, encoding or stopping fails. |
| `onStateChange` | no       | Called with the new status whenever the session lifecycle changes.        |

#### Recording settings

| Option                         | Default    | Description                                                                                                                                                                   |
| ------------------------------ | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `maxDurationMs`                | 10 minutes | Maximum recording duration; recording stops automatically.                                                                                                                    |
| `sizeBudgetBytes`              | 50 MB      | Output size budget; recording stops at 90% using actual encoded bytes. The fallback checks bytes per data chunk, so its limit may be approximate by up to one chunk interval. |
| `frameRateFps`                 | 15         | Capture frame rate.                                                                                                                                                           |
| `maxVideoWidth`                | 1280       | Maximum encoded video width (aspect ratio preserved, even dimensions).                                                                                                        |
| `maxVideoHeight`               | 720        | Maximum encoded video height.                                                                                                                                                 |
| `audioBitrateBps`              | 48000      | Audio bitrate for Opus/AAC encoding (48 kbps mono).                                                                                                                           |
| `fallbackVideoBitrateBps`      | 600000     | Video bitrate used by the `MediaRecorder` fallback.                                                                                                                           |
| `videoKeyframeIntervalSeconds` | 5          | Forced keyframe interval for WebCodecs encoding.                                                                                                                              |

#### `start(options?)`

| Option               | Description                                                                                   |
| -------------------- | --------------------------------------------------------------------------------------------- |
| `microphoneDeviceId` | Select a specific microphone input.                                                           |
| `microphoneMuted`    | Start with the microphone track muted.                                                        |
| `requireMicrophone`  | Fail `start()` if microphone capture fails instead of continuing without it.                  |
| `onMicrophoneError`  | Called with a `RecorderError` when optional microphone capture fails and recording continues. |

#### Returned session

| Method                      | Description                                                                                           |
| --------------------------- | ----------------------------------------------------------------------------------------------------- |
| `start(options?)`           | Requests capture and starts recording; resolves to `true`/`false` or rejects with `RecorderError`.    |
| `stop()`                    | Stops recording and emits the result via `onStopped`; stop failures are reported via `onError`.       |
| `pause()` / `resume()`      | Pauses or resumes an active recording and its elapsed clock.                                          |
| `setMicrophoneMuted(muted)` | Mutes or unmutes the microphone track at runtime.                                                     |
| `getStatus()`               | Returns the current session status: `idle`, `beginning`, `recording`, `paused`, `ending`, `disposed`. |
| `dispose()`                 | Permanently cancels recording, releases capture tracks and unload guard.                              |

### `createRecorderController(options)`

Creates an observable controller around a recorder session. Accepts all `RecorderSettings` overrides plus `preview`, `defaultMicrophoneLabelPrefix`, `listMicrophones`, `selectedMicrophoneId`, `microphoneMuted`, `requireMicrophone`, `onMicrophoneError`, `onStopped`, `onError` and `classifyError`, and returns:

| Method                        | Description                                                                                                                       |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `getSnapshot()`               | Returns the current immutable snapshot; the reference is stable until the next change.                                            |
| `subscribe(listener)`         | Registers a change listener and returns an unsubscribe function.                                                                  |
| `checkBrowserSupport()`       | Checks browser support, updates `recordingSupported` and notifies only when the value changes.                                    |
| `loadMicrophones()`           | Loads audio inputs into `microphones`; failures are stored in `microphonesError` and reject with `RecorderError`.                 |
| `setSelectedMicrophoneId(id)` | Updates `selectedMicrophoneId` used for the next start.                                                                           |
| `setMicrophoneMuted(muted)`   | Updates `microphoneMuted` and applies it to the active microphone track.                                                          |
| `start(options?)`             | Requests capture and starts recording; resolves to `true`/`false` or rejects with the same `RecorderError` shown in the snapshot. |
| `stop()`                      | Stops the active recording; stop failures are reported in the snapshot error.                                                     |
| `pause()` / `resume()`        | Pauses or resumes an active recording.                                                                                            |
| `togglePause()`               | Pauses a recording or resumes a paused one.                                                                                       |
| `discard()`                   | Clears a completed (`stopped` or `error`) result and returns to `idle`.                                                           |
| `dispose()`                   | Permanently cancels recording, clears listeners and moves to `disposed`.                                                          |

### Errors

Errors reported by session callbacks (`onError`, `onMicrophoneError`), `start()` rejections, `listMicrophones()` rejections, controller `onError` and controller snapshot errors all use the same plain shape:

```ts
interface RecorderError {
  code: "unsupported" | "permission-denied" | "cancelled" | "recording-failed";
  message: string;
  cause?: unknown;
}
```

| Code                | Meaning                                                     |
| ------------------- | ----------------------------------------------------------- |
| `unsupported`       | Screen capture or encoding is not supported by the browser. |
| `permission-denied` | Permission was denied or blocked by browser security rules. |
| `cancelled`         | The operation was aborted.                                  |
| `recording-failed`  | Capture, encoding or stopping failed for another reason.    |

`cause` preserves the original browser error. User cancellation of the share picker remains a `false` result from `start()`, not an error. The default classifier and wrapper are exported as `getRecorderErrorCode(error)` and `toRecorderError(error, classify?)`.

### `isRecordingSupported()`

Returns whether the current browser is in a secure context, exposes `getDisplayMedia` and has either `VideoEncoder` or a `MediaRecorder` with a supported MIME type.

### `listMicrophones(options?)`

Lists available audio input devices. Requests microphone permission when labels are hidden. Pass `defaultLabelPrefix` to customize unlabeled device names (default: `"Microphone"`). Rejects with a `RecorderError` if device enumeration fails.

### Exported defaults and types

- **Defaults and helpers**: `DEFAULT_MAX_DURATION_MS`, `DEFAULT_SIZE_BUDGET_BYTES`, `DEFAULT_FRAME_RATE_FPS`, `DEFAULT_MAX_VIDEO_WIDTH`, `DEFAULT_MAX_VIDEO_HEIGHT`, `DEFAULT_AUDIO_BITRATE_BPS`, `DEFAULT_FALLBACK_VIDEO_BITRATE_BPS`, `DEFAULT_VIDEO_KEYFRAME_INTERVAL_SECONDS`, `DEFAULT_RECORDER_SETTINGS`, `AUTO_STOP_SIZE_RATIO`, `resolveRecorderSettings(overrides)`.
- **Types**: `RecorderSession`, `RecorderSessionOptions`, `RecorderStartOptions`, `SessionStatus`, `RecorderController`, `RecorderControllerOptions`, `RecorderControllerStartOptions`, `RecorderControllerStatus`, `RecorderSnapshot`, `MicrophoneLister`, `RecorderError`, `RecorderErrorCode`, `RecorderErrorClassifier`, `RecorderSettings`, `RecorderSettingsOverrides`, `RecordingResult`, `MicrophoneDevice`, `ListMicrophonesOptions`, `CaptureOptions`, `ScreenCapture`.

## Browser support

The package targets desktop browsers (declared in `browserslist` and enforced by `eslint-plugin-compat`). Mobile browsers and in-app WebViews are listed for reference but are not supported because `getDisplayMedia` screen capture is unavailable or unreliable there. SSR imports are supported on Node.js 20+.

### Compatibility requirements

- A secure context (HTTPS or localhost) and a user gesture to open the screen-share picker.
- `navigator.mediaDevices.getDisplayMedia` with screen video capture support.
- Encoding via WebCodecs (`VideoEncoder`/`AudioEncoder` with a supported codec) or a `MediaRecorder` with a supported MIME type as fallback.
- `AudioContext` when both system audio and microphone audio are captured and need mixing.

| Browser          | Minimum version | Blocking feature                |
| ---------------- | --------------- | ------------------------------- |
| Chrome           | 119             | `beforeunload prompt`           |
| Edge             | 119             | `beforeunload prompt`           |
| Firefox          | 116             | `enumerateDevices()`            |
| Safari           | 14.1            | `AudioContext`, `MediaRecorder` |
| Opera            | 105             | `beforeunload prompt`           |
| Samsung Internet | No              | `getDisplayMedia()`             |
| Opera Android    | No              | `getDisplayMedia()`             |
| WebView Android  | No              | `getDisplayMedia()`             |
| WebView iOS      | No              | `beforeunload prompt`           |

WebCodecs offers the best size/quality ratio through [mediabunny](https://mediabunny.dev). Browsers without WebCodecs or with an unsupported codec combination fall back to `MediaRecorder` automatically. System-audio capture and codec availability vary by browser and OS; the bundled unit suite mocks browser media APIs, so validate the target browser matrix with real recordings before release.

## Development

```bash
npm install
npm run format:check
npm test
npm run typecheck
npm run lint
npm run build
```

The package is ESM-only, built with [tsdown](https://tsdown.dev), and ships TypeScript declarations. `mediabunny` stays an external dependency and is only imported dynamically when a WebCodecs recording starts.

## License

MIT
