# @talale/screen-recorder

[![CI](https://github.com/xTalAlex/screen-recorder/actions/workflows/ci.yml/badge.svg)](https://github.com/xTalAlex/screen-recorder/actions/workflows/ci.yml)

**Headless screen recorder for the web** — capture screen and audio in the browser with your own UI.

A small, framework-agnostic library that records the screen, mixes system and microphone audio, and returns a ready-to-use `Blob`. It ships no UI: you build the interface, the library handles capture, encoding and the recording lifecycle.

## Features

- Screen and audio capture, with microphone selection, mute and optional system-audio opt-out.
- Audio gain and limiter protection with configurable master gain and mono/stereo output (stereo default).
- WebCodecs encoding through [mediabunny](https://mediabunny.dev) with automatic `MediaRecorder` fallback.
- Mid-recording capture size changes are letterboxed into the initial video frame.
- Pause/resume, elapsed time, duration and size-budget auto-stop.
- Structured `RecorderError` and `RecorderWarning` values with isolated user callbacks.
- Optional observable controller with stable, frozen snapshots.
- SSR-safe imports and no network requests or telemetry.

## Installation

```bash
npm install @talale/screen-recorder
```

Works with any package manager. The package is ESM-only, ships TypeScript declarations, supports Node.js 20+ at runtime and requires Node.js 22.18+ for development and CI tooling.

## Quick start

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
    const extension = result.mimeType.startsWith("video/mp4") ? "mp4" : "webm";
    const url = URL.createObjectURL(result.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `recording.${extension}`;
    link.click();
    URL.revokeObjectURL(url);
  },
  onError: (error: RecorderError) => console.error(error.code, error.message),
});

try {
  const started = await session.start({
    microphoneDeviceId: microphones[0]?.deviceId,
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

Recordings are held in memory before `onStopped`, so keep `sizeBudgetBytes` and `maxDurationMs` bounded for the target devices. Revoke download and preview URLs when they are no longer needed.

## Controller

Use `createRecorderController` when you want lifecycle wiring and one observable snapshot for your UI:

```ts
import { createRecorderController } from "@talale/screen-recorder";

const recorder = createRecorderController({
  preview: true,
  onStopped: (result) => console.log(result.mimeType, result.blob.size),
});

const unsubscribe = recorder.subscribe(() => {
  console.log(recorder.getSnapshot().status);
});

await recorder.start();
await recorder.stop();
recorder.dispose();
unsubscribe();
```

See the [API reference](docs/api.md#createrecordercontrolleroptions) for controller options, snapshot fields and the React example.

## Documentation

- [API reference](docs/api.md) — sessions, controller, callbacks, errors and microphone listing.
- [Browser support](docs/browser-support.md) — requirements, encoding fallback and compatibility.
- [Privacy](docs/privacy.md) — local processing, permissions and identifiers.
- [Browser validation](docs/browser-validation.md) — automated runs and the manual real-browser checklist.
- [Changelog](CHANGELOG.md) — releases and breaking changes.

## Development

```bash
npm install
npm run format:check
npm run typecheck
npm run lint
npm test
npm run build
npm run check:package
npm run smoke:package
npm run test:browser
```

Browser tests need Playwright browsers installed once with `npx playwright install --with-deps`. ESLint runs type-aware promise checks alongside browser compatibility rules, with `tsc --noEmit` as the strict type gate. Release and publish rules are in the [API stability notes](docs/browser-support.md#stability-and-versioning).

## License

MIT. The only runtime dependency is [`mediabunny`](https://mediabunny.dev), licensed under MPL-2.0; it is not bundled, is imported dynamically when WebCodecs recording starts and adds roughly 12 MB to installed dependencies (including its runtime type dependencies).
