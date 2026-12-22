# @talale/screen-recorder

Browser screen and audio recorder with WebCodecs encoding, MediaRecorder fallback and pause/resume.

## Features

- Captures screen video plus system and microphone audio via `getDisplayMedia` / `getUserMedia`.
- Mixes multiple audio tracks with a Web `AudioContext`.
- Encodes with WebCodecs through [mediabunny](https://mediabunny.dev) (VP9/VP8 + Opus in WebM, AVC + AAC in MP4), loaded lazily only while recording.
- Falls back to `MediaRecorder` when WebCodecs is unavailable.
- Microphone selection and runtime mute, pause/resume, elapsed timer, maximum duration and output size limits.
- Framework-agnostic core: no UI dependencies and safe to import during SSR (browser APIs are only touched at runtime).

The package only records and encodes; UI, preview, upload and storage stay in the consuming application.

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
  onError: (error) => console.error(error),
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

`session.start()` resolves to `true` when capture started and `false` when the user cancelled the share picker. Calling `dispose()` cancels an active recording and releases all capture tracks.

## API

### `createRecorderSession(options)`

Creates a recorder session. Besides the callbacks below, all `RecorderSettings` fields can be passed as options.

| Option       | Default        | Description                                                                 |
| ------------ | -------------- | --------------------------------------------------------------------------- |
| `onElapsed`  | —              | Called every 200 ms with elapsed recording time, excluding pauses (required). |
| `onStopped`  | —              | Called with the recording result when `stop()` completes (required).        |
| `onError`    | —              | Called when recording or encoding fails (required).                         |
| `maxDurationMs` | 10 minutes  | Maximum recording duration; recording stops automatically.                  |
| `sizeBudgetBytes` | 50 MB     | Nominal output size budget; recording stops at 90% of it.                   |
| `frameRateFps` | 15           | Capture frame rate.                                                         |
| `maxVideoWidth` | 1280        | Maximum encoded video width (aspect ratio preserved, even dimensions).      |
| `maxVideoHeight` | 720        | Maximum encoded video height.                                               |
| `audioBitrateBps` | 48000      | Audio bitrate for Opus/AAC encoding (48 kbps mono).                         |
| `fallbackVideoBitrateBps` | 600000 | Video bitrate used by the `MediaRecorder` fallback.                         |
| `videoKeyframeIntervalSeconds` | 5 | Forced keyframe interval for WebCodecs encoding.                            |

The returned session exposes `start(options?)`, `stop()`, `pause()`, `resume()`, `setMicrophoneMuted(muted)` and `dispose()`.

### `isRecordingSupported()`

Returns whether the current browser exposes `getDisplayMedia` and a video encoder (`VideoEncoder` or `MediaRecorder`).

### `listMicrophones(options?)`

Lists available audio input devices. Requests microphone permission when labels are hidden. Pass `defaultLabelPrefix` to customize unlabeled device names (default: `"Microphone"`).

### Exported defaults and types

Settings defaults are exported as individual constants (`DEFAULT_MAX_DURATION_MS`, `DEFAULT_SIZE_BUDGET_BYTES`, `DEFAULT_FRAME_RATE_FPS`, ...), `DEFAULT_RECORDER_SETTINGS`, `AUTO_STOP_SIZE_RATIO` and `resolveRecorderSettings(overrides)`. TypeScript types include `RecorderSession`, `RecorderSessionOptions`, `RecorderStartOptions`, `RecorderSettings`, `RecorderSettingsOverrides`, `RecordingResult`, `MicrophoneDevice` and `ListMicrophonesOptions`.

## Browser support

Modern Chromium-based browsers use the WebCodecs pipeline for the best size/quality ratio. Browsers without WebCodecs or with an unsupported codec combination fall back to `MediaRecorder` automatically. Screen capture itself requires `navigator.mediaDevices.getDisplayMedia`, so the recorder does not run in insecure contexts or on unsupported browsers.

## Development

```bash
npm install
npm test
npm run typecheck
npm run build
```

The package is ESM-only, built with [tsdown](https://tsdown.dev), and ships TypeScript declarations. `mediabunny` stays an external dependency and is only imported dynamically when a WebCodecs recording starts.

Releases are published from CI when a `v*` tag is pushed (requires the `NPM_TOKEN` repository secret, or configure npm Trusted Publishing for this repository and remove the token env). The first manual publish can be done with `npm publish --access public`.

## License

MIT
