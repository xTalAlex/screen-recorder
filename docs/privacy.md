# Privacy

All processing happens in the browser. The package performs no uploads, network requests, analytics or telemetry, and stores nothing beyond the in-memory streams and `Blob` you receive.

## Permission prompts

- `start()` prompts for screen capture and, unless `microphone: false`, for microphone capture.
- `listMicrophones()` prompts only when called with `requestPermission: true` and device labels or devices are hidden.

## Identifiers and logs

Microphone labels and device ids can reveal hardware details; only load and display them when your UI needs device selection. Default warnings omit labels and device ids. Object URLs created for previews or downloads stay local until you revoke them.
