# @talale/screen-recorder

[![CI](https://github.com/xTalAlex/screen-recorder/actions/workflows/ci.yml/badge.svg)](https://github.com/xTalAlex/screen-recorder/actions/workflows/ci.yml)

**Headless screen recorder for the web** — capture screen and audio in the browser with your own UI.

A small, framework-agnostic library that records the screen and audio, mixes the available tracks and returns a ready-to-use `Blob`. It ships no UI: you build the interface, the library handles capture, encoding and the recording lifecycle.

## Why this package

- **Screen + audio capture** — records screen video and mixes system audio and microphone input into a single output.
- **WebCodecs encoding** — encodes with [mediabunny](https://mediabunny.dev) (VP9/VP8 + Opus in WebM, AVC + AAC in MP4) and falls back to `MediaRecorder` automatically.
- **Microphone control** — choose an input device, mute/unmute at runtime, skip the microphone entirely or require it explicitly. Microphone failures never block video recording by default.
- **Recording controls** — pause/resume, elapsed timer, automatic stop on maximum duration and output size budget.
- **Sensible defaults** — tuned for reasonable recording length and quality; frame rate, resolution, bitrates, keyframes and limits are all configurable.
- **Headless and local by design** — no UI dependencies, no network calls and no telemetry. Preview, upload and storage stay in your application.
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
    const extension = result.mimeType.startsWith("video/mp4") ? "mp4" : "webm";
    const url = URL.createObjectURL(result.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `recording.${extension}`;
    link.click();
    URL.revokeObjectURL(url);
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
    // Set to false for screen-only recordings without a microphone prompt.
    microphone: true,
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

1. `start()` asks the browser for screen capture and, unless `microphone: false`, for a microphone track. A denied or missing microphone does not block recording unless `requireMicrophone: true` is set; recording continues with screen audio or video only.
2. Audio tracks from the screen and microphone are mixed with the Web Audio API when needed. If mixing or audio context resumption fails or times out, recording continues and a warning names the retained and dropped tracks, a silent recording (distinguishing disabled microphone capture from an empty audio capture), or a muted context. A selected microphone that disappeared falls back to the default device with a warning.
3. Video and audio are encoded with WebCodecs through `mediabunny`, falling back to `MediaRecorder` when WebCodecs, codecs or startup fail.
4. `stop()` finalizes the recording and delivers `{ blob, mimeType, durationMs }` to `onStopped`.
5. `dispose()` releases capture tracks and listeners and cancels any pending or active recording.

Recordings are accumulated in memory as a `Blob` before `onStopped`, so keep `sizeBudgetBytes` and `maxDurationMs` bounded for the target devices. Revoke object URLs created for downloads or previews when they are no longer needed.

User callbacks (`onElapsed`, `onStopped`, `onError`, `onStateChange`, `onMicrophoneError`, `onWarning`), controller `subscribe` listeners and `classifyError` are isolated: if one throws, the error is logged and the recording lifecycle, state updates and remaining listeners continue. A failing `classifyError` falls back to the default classification, or keeps the existing code for an already normalized error. Recoverable warnings use `console.warn` unless you provide `onWarning(message, error)`.

Internal recorder error and size-limit notifications are deferred to a microtask before they call back into the session, so callbacks can call public methods without breaking a status transition; a reentrant `stop()` or failure waits for the same finalization. Controller `onStopped` and controller `onError` notifications caused by a stop or recording failure are delivered after the session returns to idle, so those callbacks can safely call `start()` again. Session-level completion callbacks still run while the session is ending, so await `stop()` or return from the callback before restarting. Actions started from callbacks remain asynchronous, so use the returned promise or `getStatus()` instead of expecting completion before the callback returns.

### Session lifecycle

- `start()` moves the session through `beginning` to `recording`.
  - Resolves to `true` when capture starts.
  - Resolves to `false` when the user cancels the share picker or the pending start is stopped/disposed.
  - Rejects with a `RecorderError` if capture fails or the session is not idle (for example, already recording or disposed). With `requireMicrophone: true`, a denied or missing microphone rejects with `permission-denied` instead of resolving to `false`.
- `pause()` / `resume()` toggle between `recording` and `paused`.
- `stop()` (or an automatic limit / ended screen track) moves through `ending` and reports the result via `onStopped` or failure via `onError`. Concurrent `stop()` or failure calls wait for the same finalization instead of resolving early. After a normal stop, the session returns to `idle` and can be started again.
- `stop()` during permission prompts cancels the pending start.
- `dispose()` is permanent: it cancels any pending or active recording, releases all capture tracks and moves the session to `disposed`. Disposing while a stop is finalizing suppresses `onStopped`/`onError` and keeps the session disposed.
- `getStatus()` returns the current status: `idle`, `beginning`, `recording`, `paused`, `ending` or `disposed`.

Underlying recording controls follow the same contract in both encoding modes:

- `stop()` is idempotent and finalizes the recording. Calling `stop()` after `cancel()` rejects with a `cancelled` error. Stopping, finalizing and cancelling are bounded by internal timeouts, and encoder handlers are detached once the recording settles.
- `cancel()` before `stop()` aborts the recording and releases encoder resources; `cancel()` after `stop()` waits for finalization instead of interrupting it.
- The first encoder error wins and is reported by `stop()`.
- Recordings never stop captured tracks themselves; the session releases capture tracks on stop, failure and dispose.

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

`createRecorderController(options)` accepts the session settings plus controller options: `preview` (default `false`), microphone defaults (`defaultMicrophoneLabelPrefix`, `listMicrophones`, `selectedMicrophoneId`, `microphoneMuted`, `microphone`, `requireMicrophone`, `onMicrophoneError`), lifecycle callbacks (`onStopped`, `onError`), `onWarning` and `classifyError`.

`getSnapshot()` exposes `status`, `recordingSupported`, `elapsedMs`, microphone state, `result`, `previewUrl` and `error`. Snapshots stay stable between changes and `subscribe(listener)` returns an unsubscribe function — compatible with React `useSyncExternalStore` and similar stores. Preview URLs are revoked on `discard()`, `start()` and `dispose()`.

`start()` resolves to `true` when capture starts, `false` on user cancellation, or rejects with the same `RecorderError` stored in the snapshot. Startup failures invoke `onError` once and also reject `start()` with that error; invalid start options throw `RangeError` without changing the snapshot. Other failures update the snapshot and invoke `onError`; `discard()` clears only completed (`stopped`/`error`) results, and `dispose()` cancels recording and clears listeners. `stop()` waits for finalization even when already `stopping`. Browser APIs are only touched at runtime, so creating a controller is SSR-safe.

React integration with `useSyncExternalStore`:

```tsx
import { useSyncExternalStore } from "react";
import { createRecorderController } from "@talale/screen-recorder";

const recorder = createRecorderController({ preview: true });

export function RecordButton() {
  const snapshot = useSyncExternalStore(recorder.subscribe, recorder.getSnapshot);

  return (
    <button
      disabled={snapshot.status === "requesting" || snapshot.status === "stopping"}
      onClick={() => (snapshot.status === "recording" ? recorder.stop() : recorder.start())}
    >
      {snapshot.status === "recording" ? "Stop" : "Record"}
    </button>
  );
}
```

## API

### `createRecorderSession(options)`

Creates a recorder session. Callbacks are required unless marked optional; all numeric settings are optional and fall back to the defaults below. Settings must be integers within their supported ranges; fractional, non-finite or out-of-range values throw a `RangeError`.

#### Callbacks

| Option          | Required | Description                                                               |
| --------------- | -------- | ------------------------------------------------------------------------- |
| `onElapsed`     | yes      | Called every 200 ms with elapsed recording time, excluding pauses.        |
| `onStopped`     | yes      | Called with the recording result when `stop()` completes.                 |
| `onError`       | yes      | Called with a `RecorderError` when recording, encoding or stopping fails. |
| `onStateChange` | no       | Called with the new status whenever the session lifecycle changes.        |
| `onWarning`     | no       | Receives recoverable capture/encoding warnings instead of `console.warn`. |

#### Recording settings

| Option                         | Default    | Description                                                                                                                                                                                                                                                                                                   |
| ------------------------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `maxDurationMs`                | 10 minutes | Maximum recording duration; recording stops automatically.                                                                                                                                                                                                                                                    |
| `sizeBudgetBytes`              | 50 MB      | Output size budget; recording stops at 90% using measured encoded bytes. WebCodecs counts packet bytes (without container overhead) and derives the target video bitrate from the budget and duration; the fallback checks bytes per data chunk, so its limit may be approximate by up to one chunk interval. |
| `frameRateFps`                 | 15         | Capture frame rate.                                                                                                                                                                                                                                                                                           |
| `maxVideoWidth`                | 1280       | Maximum video width (2–7680, integer). Passed as a `getDisplayMedia` constraint (ideal and max); WebCodecs scales and preserves aspect ratio with even dimensions. Fallback browsers may ignore it.                                                                                                           |
| `maxVideoHeight`               | 720        | Maximum video height (2–7680, integer). Same behavior as `maxVideoWidth`.                                                                                                                                                                                                                                     |
| `audioBitrateBps`              | 48000      | Audio bitrate for Opus/AAC encoding (48 kbps mono).                                                                                                                                                                                                                                                           |
| `fallbackVideoBitrateBps`      | 600000     | Video bitrate used by the `MediaRecorder` fallback.                                                                                                                                                                                                                                                           |
| `videoKeyframeIntervalSeconds` | 5          | Forced keyframe interval for WebCodecs encoding (1–3600).                                                                                                                                                                                                                                                     |

Numeric ranges: `maxDurationMs` 1–86,400,000, `sizeBudgetBytes` ≥ 1, `frameRateFps` 1–240, `audioBitrateBps` 1–1,000,000, `fallbackVideoBitrateBps` 1–100,000,000. Explicit `undefined` override values are ignored and fall back to defaults. Exported defaults are frozen and safe to share. WebCodecs audio is mixed to mono at 48 kHz; the `MediaRecorder` fallback keeps browser audio defaults.

#### `start(options?)`

| Option                  | Description                                                                                                                                        |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `microphoneDeviceId`    | Select a specific microphone input.                                                                                                                |
| `microphoneMuted`       | Start with the microphone track muted.                                                                                                             |
| `microphone`            | Set to `false` to skip microphone capture and its permission prompt entirely (default: `true`). Cannot be combined with `requireMicrophone: true`. |
| `microphoneConstraints` | Extra constraints merged into the default microphone constraints (echo cancellation, noise suppression and auto gain are on by default).           |
| `requireMicrophone`     | Fail `start()` if microphone capture fails instead of continuing without it (default: `false`).                                                    |
| `onMicrophoneError`     | Called with a `RecorderError` when optional microphone capture fails and recording continues.                                                      |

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

Creates an observable controller around a recorder session. Accepts all `RecorderSettings` overrides plus `preview`, `defaultMicrophoneLabelPrefix`, `listMicrophones`, `selectedMicrophoneId`, `microphoneMuted`, `microphone`, `requireMicrophone`, `onMicrophoneError`, `onStopped`, `onError`, `onWarning` and `classifyError`, and returns:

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

`cause` preserves the original browser error. User cancellation of the share picker remains a `false` result from `start()`, not an error. Invalid numeric settings passed to `resolveRecorderSettings()` or `createRecorderSession()`, and contradictory microphone start options (`microphone: false` with `requireMicrophone: true`), throw a `RangeError` instead of a `RecorderError` before capture starts. The default classifier and wrapper are exported as `getRecorderErrorCode(error)` and `toRecorderError(error, classify?)`.

### `isRecordingSupported()`

Returns whether the current browser is in a secure context, exposes `getDisplayMedia` and has either `VideoEncoder` or `MediaRecorder`. Codec and MIME support are checked when recording starts, with a browser-default fallback for `MediaRecorder`.

### `listMicrophones(options?)`

Lists available audio input devices, filtering empty and duplicate device ids and the synthetic `default` alias when physical devices are listed. When labels are hidden or the initial list is empty it requests microphone permission to reveal devices and labels; pass `requestPermission: false` to skip the prompt (labels are then generic). A denied permission or missing device leaves the current list (possibly empty), while unexpected failures reject with a `RecorderError`. Unsupported environments reject with code `unsupported`. Pass `defaultLabelPrefix` to customize unlabeled device names (default: `"Microphone"`).

### Exported defaults and types

- **Defaults and helpers**: `DEFAULT_MAX_DURATION_MS`, `DEFAULT_SIZE_BUDGET_BYTES`, `DEFAULT_FRAME_RATE_FPS`, `DEFAULT_MAX_VIDEO_WIDTH`, `DEFAULT_MAX_VIDEO_HEIGHT`, `DEFAULT_AUDIO_BITRATE_BPS`, `DEFAULT_FALLBACK_VIDEO_BITRATE_BPS`, `DEFAULT_VIDEO_KEYFRAME_INTERVAL_SECONDS`, `DEFAULT_RECORDER_SETTINGS`, `AUTO_STOP_SIZE_RATIO`, `resolveRecorderSettings(overrides)`.
- **Types**: `RecorderSession`, `RecorderSessionOptions`, `RecorderStartOptions`, `SessionStatus`, `RecorderController`, `RecorderControllerOptions`, `RecorderControllerStartOptions`, `RecorderControllerStatus`, `RecorderSnapshot`, `MicrophoneLister`, `RecorderError`, `RecorderErrorCode`, `RecorderErrorClassifier`, `RecorderSettings`, `RecorderSettingsOverrides`, `RecordingResult`, `MicrophoneDevice`, `ListMicrophonesOptions`, `WarningHandler`.

### Privacy

All processing happens in the browser. The package performs no uploads, network requests, analytics or telemetry, and it stores nothing beyond the in-memory streams and `Blob` you receive. Browser permission prompts are triggered by:

- `start()` for screen capture and, unless `microphone: false`, for microphone capture.
- `listMicrophones()` when device labels are hidden or no devices are listed yet, unless `requestPermission: false`.

Microphone labels and device ids can reveal hardware details; only load and display them when your UI needs device selection. Object URLs created for previews or downloads stay local until you revoke them.

### Stability and versioning

The package follows semantic versioning. While the version is below `1.0`, minor releases may include breaking API changes; patch releases are reserved for backward-compatible fixes. Public API surface means the exports listed in this README and in `src/index.ts`; internal modules and deep imports are not part of the contract. Changes to defaults, lifecycle semantics, browser requirements or error codes are treated as potentially breaking and documented in the release notes.

## Browser support

The package ships ES2020 syntax without runtime polyfills and targets the desktop browsers declared in `browserslist` (checked with `eslint-plugin-compat`). The emitted ES2020 syntax is compatible with the oldest declared target, Safari 14.1. Mobile browsers and in-app WebViews are listed for reference but are not supported because `getDisplayMedia` screen capture is unavailable or unreliable there. SSR imports are supported on Node.js 20+.

### Compatibility requirements

- A secure context (HTTPS or localhost) and a user gesture to open the screen-share picker.
- `navigator.mediaDevices.getDisplayMedia` with screen video capture support. System audio is requested together with screen capture and has no separate opt-out option in this package; the browser or OS may still omit it depending on user choice and platform.
- `navigator.mediaDevices.getUserMedia` only when microphone capture is enabled (it is enabled by default; pass `microphone: false` to skip it).
- Encoding via WebCodecs (`VideoEncoder`, plus `AudioEncoder` when audio is captured) or a `MediaRecorder` fallback.
- `AudioContext` when system audio and microphone audio are both captured and need mixing.
- `navigator.mediaDevices.enumerateDevices` for `listMicrophones()`; labels require microphone permission.

| Browser          | Minimum version | Blocking feature                |
| ---------------- | --------------- | ------------------------------- |
| Chrome           | 119             | `beforeunload` prompt           |
| Edge             | 119             | `beforeunload` prompt           |
| Firefox          | 116             | `enumerateDevices()`            |
| Safari           | 14.1            | `AudioContext`, `MediaRecorder` |
| Opera            | 105             | `beforeunload` prompt           |
| Samsung Internet | No              | `getDisplayMedia()`             |
| Opera Android    | No              | `getDisplayMedia()`             |
| WebView Android  | No              | `getDisplayMedia()`             |
| WebView iOS      | No              | `beforeunload` prompt           |

### Encoding paths and browser features

| Feature                  | Chrome / Edge | Firefox | Safari | Used for                                           |
| ------------------------ | ------------- | ------- | ------ | -------------------------------------------------- |
| WebCodecs `VideoEncoder` | 94+           | 130+    | 16.4+  | Preferred encoding via `mediabunny` (WebM/MP4)     |
| WebCodecs `AudioEncoder` | 94+           | 130+    | 16.4+  | Preferred audio encoding when audio is present     |
| `MediaRecorder`          | 47+           | 25+     | 14.1+  | Automatic fallback without WebCodecs or codecs     |
| `AudioContext`           | 35+           | 25+     | 14.1+  | Mixing system and microphone audio                 |
| `getDisplayMedia`        | 72+           | 66+     | 13.1+  | Screen capture (system audio support varies by OS) |
| `enumerateDevices`       | 51+           | 39+     | 11+    | Microphone discovery                               |

WebCodecs gives the best size/quality ratio through [mediabunny](https://mediabunny.dev). When WebCodecs or a matching codec pair is unavailable, the package falls back to `MediaRecorder`: the browser's default capture pipeline is used, resolution/frame-rate hints passed to `getDisplayMedia` may be ignored, and keyframe/bitrate settings are best-effort. `maxVideoWidth`/`maxVideoHeight` do not post-process fallback recordings. `listMicrophones()` can request microphone permission to reveal labels; pass `requestPermission: false` to avoid the prompt. System-audio capture and codec availability vary by browser and OS; the bundled unit suite mocks browser media APIs, so validate the target browser matrix with real recordings before release.

## Development

```bash
npm install
npm run format:check
npm run typecheck
npm run lint
npm test
npm run test:coverage
npm run build
npm run check:package
npm run test:browser
```

Browser tests build the package and run Playwright against Chromium, Firefox and WebKit; install the browsers once with `npx playwright install --with-deps` before running them locally. CI runs formatting, type checking, linting (source and tests), coverage thresholds, build, package validation (`publint`, Are the Types Wrong and `npm pack --dry-run`) and the browser suite. Automated coverage and the manual real-browser checklist are recorded in [`docs/browser-validation.md`](docs/browser-validation.md).

The package is ESM-only, built with [tsdown](https://tsdown.dev), and ships TypeScript declarations. `mediabunny` stays an external dependency and is only imported dynamically when a WebCodecs recording starts.

## License

MIT. The only runtime dependency is [`mediabunny`](https://mediabunny.dev), licensed under MPL-2.0; it is not bundled, is imported dynamically when WebCodecs recording starts and adds roughly 12 MB to installed dependencies (including its runtime type dependencies).
