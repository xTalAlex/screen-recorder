# Browser support

The package ships ES2020 syntax without runtime polyfills and targets the desktop browsers declared in `browserslist`, checked with `eslint-plugin-compat`. Mobile browsers and in-app WebViews are not supported because `getDisplayMedia` screen capture is unavailable or unreliable there. Runtime installs and SSR imports support Node.js 20+. The development toolchain requires Node.js 22.18+; CI runs Node 22.18 and 24.

## Requirements

- A secure context (HTTPS or localhost) and a user gesture to open the screen-share picker.
- `navigator.mediaDevices.getDisplayMedia` with screen video capture. System audio is requested by default; pass `systemAudio: false` for video-only capture. The browser or OS may still omit system audio.
- `navigator.mediaDevices.getUserMedia` when microphone capture is enabled (default `true`; pass `microphone: false` to skip it).
- WebCodecs (`VideoEncoder`, plus `AudioEncoder` when audio is captured) or the `MediaRecorder` fallback.
- `AudioContext` whenever audio is captured, to apply gain/limiting and mix system and microphone audio.
- `navigator.mediaDevices.enumerateDevices` for `listMicrophones()`. Labels require microphone permission; automatic prompting requires `requestPermission: true`.

## Support floor

| Browser          | Support floor | Reason                                                          |
| ---------------- | ------------- | --------------------------------------------------------------- |
| Chrome           | 119           | Declared baseline aligned with the ES2020 build target.         |
| Edge             | 119           | Declared baseline aligned with the ES2020 build target.         |
| Firefox          | 116           | Declared baseline aligned with the ES2020 build target.         |
| Safari           | 14.1          | ES2020 target with `AudioContext` and `MediaRecorder`.          |
| Opera            | 105           | Declared baseline aligned with the ES2020 build target.         |
| Samsung Internet | No            | `getDisplayMedia()` screen capture is unavailable.              |
| Opera Android    | No            | `getDisplayMedia()` screen capture is unavailable.              |
| WebView Android  | No            | `getDisplayMedia()` screen capture is unavailable.              |
| WebView iOS      | No            | Desktop screen capture and background recording are unreliable. |

## Encoding features

| Feature                  | Chrome / Edge | Firefox | Safari | Used for                                          |
| ------------------------ | ------------- | ------- | ------ | ------------------------------------------------- |
| WebCodecs `VideoEncoder` | 94+           | 130+    | 16.4+  | Preferred encoding via `mediabunny` (WebM/MP4)    |
| WebCodecs `AudioEncoder` | 94+           | 130+    | 16.4+  | Preferred audio encoding when audio is present    |
| `MediaRecorder`          | 47+           | 25+     | 14.1+  | Automatic fallback                                |
| `AudioContext`           | 35+           | 25+     | 14.1+  | Audio gain/limiter and system + microphone mixing |
| `getDisplayMedia`        | 72+           | 66+     | 13.1+  | Screen capture; system audio varies by OS         |
| `enumerateDevices`       | 51+           | 39+     | 11+    | Microphone discovery                              |

WebCodecs gives the best size/quality ratio. When WebCodecs or a matching codec pair is unavailable, recording falls back to `MediaRecorder` and emits a warning: browser capture defaults apply, and resolution scaling, frame-rate encoding and keyframe settings may be ignored.

## Validation

The unit suite mocks browser media APIs. The Playwright suite runs Chromium, Firefox and WebKit against a fake capture harness; it does not exercise the real picker and WebKit is not Safari. See [browser validation](browser-validation.md) for automated results and the manual real-browser checklist.

## Stability and versioning

The package follows semantic versioning. Below `1.0`, minor releases may include breaking API changes; patch releases are reserved for backward-compatible fixes. Public API surface means the exports listed in the [API reference](api.md) and in `src/index.ts`; internal modules and deep imports are not part of the contract. Changes to defaults, lifecycle semantics, browser requirements or error codes are treated as potentially breaking and documented in the release notes.
