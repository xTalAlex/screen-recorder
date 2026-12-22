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
