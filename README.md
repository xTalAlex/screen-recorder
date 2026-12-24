# @talale/screen-recorder

Browser screen and audio recorder with WebCodecs encoding, MediaRecorder fallback and pause/resume.

## Features

- Captures screen video plus system and microphone audio via `getDisplayMedia` / `getUserMedia`.
- Mixes multiple audio tracks with a Web `AudioContext`.
- Encodes with WebCodecs through [mediabunny](https://mediabunny.dev) (VP9/VP8 + Opus in WebM, AVC + AAC in MP4), loaded lazily only while recording.
- Falls back to `MediaRecorder` when WebCodecs is unavailable.
- Microphone selection and runtime mute, optional strict microphone mode, pause/resume, elapsed timer, maximum duration and output size limits.
- Validated settings, explicit session lifecycle states and framework-agnostic core with no UI dependencies.
- Structured `RecorderError` objects with stable codes across public APIs.
- Safe to import during SSR (browser APIs are only touched at runtime).

The package only records and encodes; UI, preview, upload and storage stay in the consuming application. Recordings are accumulated in memory as a `Blob` before `onStopped`, so keep `sizeBudgetBytes` and `maxDurationMs` bounded for the target devices.

## Installation

```bash
npm install @talale/screen-recorder
```

## Usage

```ts
import {
  createRecorderSession,
  isRecordingSupported,
  listMicrophones,
} from "@talale/screen-recorder";

const microphones = await listMicrophones();
const supported = isRecordingSupported();

const session = createRecorderSession({
  maxDurationMs: 10 * 60 * 1000,
  sizeBudgetBytes: 50 * 1024 * 1024,
  onElapsed: (ms) => console.log(ms),
  onStopped: (result) => {
    // result: { blob, mimeType, durationMs }
    console.log(result.mimeType, result.durationMs, result.blob.size);
  },
  onError: (error) => console.error(error.code, error.message, error.cause),
});

await session.start({
  microphoneDeviceId: microphones[0]?.deviceId,
  microphoneMuted: false,
});

session.pause();
session.resume();
session.setMicrophoneMuted(true);
await session.stop();
session.dispose();
```

`session.start()` resolves to `true` when capture started and `false` when the user cancelled the share picker or the pending start was stopped/disposed before it completed. A session is a state machine: calling `start()` while starting, recording, paused, stopping or after `dispose()` rejects with a `RecorderError`; real capture/starting failures reject with a `RecorderError`; `stop()` during permission prompts cancels the pending start; `dispose()` is permanent and cancels any pending or active recording while releasing all capture tracks. After a normal `stop()`, the session returns to idle and can be started again. `session.getStatus()` returns the current session status (`idle`, `beginning`, `recording`, `paused`, `ending`, `disposed`), and the optional `onStateChange(status)` callback is invoked whenever it changes.

Errors reported by the session callbacks (`onError`, `onMicrophoneError`) and `start()` rejections use the plain `RecorderError` shape `{ code, message, cause? }`: `code` is one of `unsupported`, `permission-denied`, `cancelled` or `recording-failed`, and the original browser error is preserved in `cause`. User cancellation remains a `false` result, not an error. The same normalization is applied by `listMicrophones()` on rejection. The default classifier and wrapper are exported as `getRecorderErrorCode(error)` and `toRecorderError(error, classify?)` for consumers that need to reuse or customize the mapping.

`session.start(options?)` accepts:

| Option               | Description                                                                                   |
| -------------------- | --------------------------------------------------------------------------------------------- |
| `microphoneDeviceId` | Select a specific microphone input.                                                           |
| `microphoneMuted`    | Start with the microphone track muted.                                                        |
| `requireMicrophone`  | Fail `start()` if microphone capture fails instead of continuing without it.                  |
| `onMicrophoneError`  | Called with a `RecorderError` when optional microphone capture fails and recording continues. |

## API

### `createRecorderSession(options)`

Creates a recorder session. Besides the callbacks below, all `RecorderSettings` fields can be passed as options; invalid numeric values (non-finite, zero/negative, or video dimensions below 2) throw a `RangeError`.

| Option                         | Default    | Description                                                                                                                                                                   |
| ------------------------------ | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onElapsed`                    | —          | Called every 200 ms with elapsed recording time, excluding pauses (required).                                                                                                 |
| `onStateChange`                | —          | Called when the session status changes; optional.                                                                                                                             |
| `onStopped`                    | —          | Called with the recording result when `stop()` completes (required).                                                                                                          |
| `onError`                      | —          | Called with a `RecorderError` when recording or encoding fails (required).                                                                                                    |
| `maxDurationMs`                | 10 minutes | Maximum recording duration; recording stops automatically.                                                                                                                    |
| `sizeBudgetBytes`              | 50 MB      | Output size budget; recording stops at 90% using actual encoded bytes. The fallback checks bytes per data chunk, so its limit may be approximate by up to one chunk interval. |
| `frameRateFps`                 | 15         | Capture frame rate.                                                                                                                                                           |
| `maxVideoWidth`                | 1280       | Maximum encoded video width (aspect ratio preserved, even dimensions).                                                                                                        |
| `maxVideoHeight`               | 720        | Maximum encoded video height.                                                                                                                                                 |
| `audioBitrateBps`              | 48000      | Audio bitrate for Opus/AAC encoding (48 kbps mono).                                                                                                                           |
| `fallbackVideoBitrateBps`      | 600000     | Video bitrate used by the `MediaRecorder` fallback.                                                                                                                           |
| `videoKeyframeIntervalSeconds` | 5          | Forced keyframe interval for WebCodecs encoding.                                                                                                                              |

The returned session exposes `start(options?)`, `stop()`, `pause()`, `resume()`, `setMicrophoneMuted(muted)`, `getStatus()` and `dispose()`.

### `isRecordingSupported()`

Returns whether the current browser is in a secure context, exposes `getDisplayMedia` and has either `VideoEncoder` or a `MediaRecorder` with a supported MIME type.

### `listMicrophones(options?)`

Lists available audio input devices. Requests microphone permission when labels are hidden. Pass `defaultLabelPrefix` to customize unlabeled device names (default: `"Microphone"`).

### Exported defaults and types

Settings defaults are exported as individual constants (`DEFAULT_MAX_DURATION_MS`, `DEFAULT_SIZE_BUDGET_BYTES`, `DEFAULT_FRAME_RATE_FPS`, ...), `DEFAULT_RECORDER_SETTINGS`, `AUTO_STOP_SIZE_RATIO` and `resolveRecorderSettings(overrides)`. TypeScript types include `RecorderSession`, `RecorderSessionOptions`, `RecorderStartOptions`, `SessionStatus`, `RecorderError`, `RecorderErrorCode`, `RecorderErrorClassifier`, `RecorderSettings`, `RecorderSettingsOverrides`, `RecordingResult`, `MicrophoneDevice` and `ListMicrophonesOptions`.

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
