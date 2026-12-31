# API reference

The package exports a recorder session, an optional observable controller, microphone listing, browser capability helpers and structured error and warning utilities. See the [README](../README.md) for a quick start.

## Public exports

- **Functions**: `createRecorderSession`, `createRecorderController`, `isRecordingSupported`, `listMicrophones`, `configureDiagnostics`, `resetDiagnostics`, `getRecorderErrorCode`, `toRecorderError`.
- **Defaults**: `DEFAULT_MAX_DURATION_MS`, `DEFAULT_SIZE_BUDGET_BYTES`, `DEFAULT_FRAME_RATE_FPS`, `DEFAULT_MAX_VIDEO_WIDTH`, `DEFAULT_MAX_VIDEO_HEIGHT`, `DEFAULT_AUDIO_BITRATE_BPS`, `DEFAULT_AUDIO_GAIN`, `DEFAULT_AUDIO_OUTPUT_STEREO`, `DEFAULT_FALLBACK_VIDEO_BITRATE_BPS`, `DEFAULT_VIDEO_KEYFRAME_INTERVAL_SECONDS`, `DEFAULT_RECORDER_SETTINGS`, `AUTO_STOP_SIZE_RATIO`, `resolveRecorderSettings`.
- **Types**: `DiagnosticHandlers`, `RecorderSession`, `RecorderSessionOptions`, `RecorderStartOptions`, `SessionStatus`, `RecorderController`, `RecorderControllerOptions`, `RecorderControllerStartOptions`, `RecorderControllerStatus`, `RecorderSnapshot`, `MicrophoneLister`, `RecorderError`, `RecorderErrorCode`, `RecorderErrorClassifier`, `RecorderWarning`, `RecorderWarningCode`, `RecorderSettings`, `RecorderSettingsOverrides`, `RecordingResult`, `MicrophoneDevice`, `ListMicrophonesOptions`, `WarningHandler`.

## `createRecorderSession(options)`

Creates a recorder session. Lifecycle callbacks are required; numeric and boolean settings are optional and use the defaults below. Invalid numeric settings throw `RangeError`; non-boolean `audioOutputStereo` throws `TypeError`.

### Session callbacks

| Option          | Required | Description                                                               |
| --------------- | -------- | ------------------------------------------------------------------------- |
| `onElapsed`     | yes      | Called every 200 ms with elapsed recording time, excluding pauses.        |
| `onStopped`     | yes      | Called with the recording result when `stop()` completes.                 |
| `onError`       | yes      | Called with a `RecorderError` when recording, encoding or stopping fails. |
| `onStateChange` | no       | Called with the new status whenever the session lifecycle changes.        |
| `onWarning`     | no       | Receives structured recoverable warnings instead of `console.warn`.       |

### Recording settings

| Option                         | Default    | Description                                                                          |
| ------------------------------ | ---------- | ------------------------------------------------------------------------------------ |
| `maxDurationMs`                | 10 minutes | Maximum recording duration; recording stops automatically.                           |
| `sizeBudgetBytes`              | 50 MB      | Output size budget; recording stops at 90% of measured encoded bytes.                |
| `frameRateFps`                 | 15         | Requested capture frame rate.                                                        |
| `maxVideoWidth`                | 1280       | Requested maximum video width; WebCodecs scales to even dimensions within the bound. |
| `maxVideoHeight`               | 720        | Requested maximum video height; same behavior as `maxVideoWidth`.                    |
| `audioBitrateBps`              | 128000     | Audio bitrate for Opus/AAC encoding.                                                 |
| `audioGain`                    | 0.7        | Master linear gain applied to captured audio before the limiter and encoder.         |
| `audioOutputStereo`            | `true`     | Encode stereo audio; set `false` to downmix to mono in Web Audio.                    |
| `fallbackVideoBitrateBps`      | 600000     | Video bitrate for the `MediaRecorder` fallback.                                      |
| `videoKeyframeIntervalSeconds` | 5          | Forced keyframe interval for WebCodecs encoding.                                     |

Numeric ranges: `maxDurationMs` 1–86,400,000, `sizeBudgetBytes` ≥ 1, `frameRateFps` 1–240, `audioBitrateBps` 1–1,000,000, `audioGain` 0.1–2, `fallbackVideoBitrateBps` 1–100,000,000, `videoKeyframeIntervalSeconds` 1–3600. `undefined` overrides use defaults. Audio tracks are routed through a master gain, limiter and 48 kHz Web Audio graph before encoding to keep peaks below full scale; `audioOutputStereo: false` downmixes to mono inside Web Audio. WebCodecs audio bypasses mediabunny resampling and encodes the selected channel layout at 48 kHz; the fallback receives the same mono/stereo track and keeps browser defaults for the rest. WebCodecs locks output dimensions when recording starts; if the captured track changes size, for example when a tab switches to a responsive viewport, later frames are letterboxed into the initial frame.

### `session.start(options?)`

| Option                  | Description                                                                                                                |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `microphoneDeviceId`    | Select a specific microphone input.                                                                                        |
| `microphoneMuted`       | Start with the microphone track muted.                                                                                     |
| `microphone`            | Set `false` to skip microphone capture and its prompt (default `true`). Cannot be combined with `requireMicrophone: true`. |
| `systemAudio`           | Set `false` to request video-only screen capture without system audio (default `true`).                                    |
| `microphoneConstraints` | Constraints merged into the default microphone constraints.                                                                |
| `requireMicrophone`     | Fail `start()` when microphone capture fails or returns no live audio track (default `false`).                             |
| `onMicrophoneError`     | Called with a `RecorderError` when optional microphone capture fails.                                                      |

Invalid capture option types throw `TypeError`; contradictory microphone options throw `RangeError`, both before any prompt. Explicit `undefined` constraint members are ignored, typed constraints are validated and cyclic `advanced` references are rejected.

### Session methods

| Method                      | Description                                                                                     |
| --------------------------- | ----------------------------------------------------------------------------------------------- |
| `start(options?)`           | Requests capture and starts recording; resolves `true`/`false` or rejects with `RecorderError`. |
| `stop()`                    | Stops recording and reports the result through `onStopped` or `onError`.                        |
| `pause()` / `resume()`      | Pauses or resumes recording and elapsed time.                                                   |
| `setMicrophoneMuted(muted)` | Mutes or unmutes the microphone track at runtime.                                               |
| `getStatus()`               | Returns `idle`, `beginning`, `recording`, `paused`, `ending` or `disposed`.                     |
| `dispose()`                 | Permanently cancels recording, releases capture and deactivates the unload guard.               |

### Session lifecycle

- `start()` moves through `beginning` to `recording`. It resolves `false` when the share picker is cancelled or the pending start is stopped/disposed, and rejects when capture fails or the session is not idle.
- With `requireMicrophone: true`, a denied, missing, empty or dead microphone rejects with a `RecorderError` instead of continuing without microphone audio.
- `stop()`, auto-stop and ended screen tracks move through `ending` and report one outcome. The first terminal operation that claims finalization wins; concurrent `stop()` or failure calls wait for the same outcome without duplicate notifications.
- An automatic stop that already claimed finalization preserves its result; concurrent failure or stop requests share that outcome instead of cancelling it.
- `dispose()` is permanent and never invokes `onStopped` or `onError`. Disposing while stop or a deferred controller completion is pending suppresses that notification. `onStateChange("disposed")` still reports the state.
- Empty output rejects in both WebCodecs and MediaRecorder. Timeout, finalization and cancel durations are bounded. If MediaRecorder stop times out, partial chunks are discarded.
- Recordings never stop captured tracks themselves; the session releases capture tracks on stop, failure and dispose. The unload guard stays active until finalization completes.

### Callbacks and reentrancy

Callbacks and `subscribe` listeners are isolated: synchronous exceptions and rejected async callbacks, including async listeners and `onWarning` handlers, are reported without interrupting the recording lifecycle, state updates or remaining listeners. `onElapsed` reports repeated failures only once per session. `classifyError` failures and invalid runtime codes fall back safely.

Internal diagnostics are global and default to protected `console.warn`/`console.error`. `configureDiagnostics({ warning, error })` replaces them for the whole page and returns a restore function; omitted handlers disable that diagnostic, including `configureDiagnostics()` which disables all console diagnostics. `resetDiagnostics()` restores the console defaults. Dispatch never throws, even if a diagnostic hook or console method throws; a throwing `onWarning` handler reports through the diagnostic error hook and remains non-fatal.

Warning handlers and the warning diagnostic receive a `RecorderWarning` object with a stable `code`, a human-readable `message` and an optional `cause`. Filter by `code` instead of message text:

```ts
onWarning: (warning) => {
  if (warning.code === "system-audio-unavailable") return;
  console.warn(warning.message, warning.cause);
};
```

Session-level `onStopped` and `onError` run while the session is still `ending`; await `stop()` or return from the callback before restarting. Controller completion notifications, including snapshots delivered to subscribers, wait until the session is `idle`, so callbacks and listeners can safely call `start()` again.

## `createRecorderController(options)`

Creates an observable controller around a session. It accepts all `RecorderSettings` overrides plus `preview` (default `false`), `defaultMicrophoneLabelPrefix`, `listMicrophones`, `selectedMicrophoneId`, `microphoneMuted`, `microphone`, `systemAudio`, `requireMicrophone`, `onMicrophoneError`, `onStopped`, `onError`, `onWarning` and `classifyError`.

| Method                                   | Description                                                                                                                                                                    |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `getSnapshot()`                          | Returns the current frozen snapshot; its reference is stable until the next change.                                                                                            |
| `subscribe(listener)`                    | Registers a listener and returns an unsubscribe function.                                                                                                                      |
| `checkBrowserSupport()`                  | Checks support and updates `recordingSupported` only when it changes.                                                                                                          |
| `loadMicrophones(options?)`              | Loads audio inputs with optional listing/permission options; failures update `microphonesError` and reject with `RecorderError`. Invalid options follow the same failure path. |
| `setSelectedMicrophoneId(id)`            | Updates the microphone used for the next start.                                                                                                                                |
| `setMicrophoneMuted(muted)`              | Updates `microphoneMuted` and the active microphone track.                                                                                                                     |
| `start(options?)`                        | Starts recording; resolves `true`/`false` or rejects with the snapshot error.                                                                                                  |
| `stop()`                                 | Stops recording; failures update the snapshot error.                                                                                                                           |
| `pause()` / `resume()` / `togglePause()` | Controls active recording and pause state.                                                                                                                                     |
| `discard()`                              | Clears a completed (`stopped`/`error`) result and returns to `idle`.                                                                                                           |
| `dispose()`                              | Cancels recording, clears listeners, suppresses pending completion notifications and moves to `disposed`.                                                                      |

Snapshots expose `status`, `recordingSupported`, `elapsedMs`, microphone state, `result`, `previewUrl` and `error`. Snapshots and microphone arrays are frozen, and each emit creates a fresh snapshot reference even when values are unchanged. Exotic wrappers disable standard mutators, though JavaScript reflection can still invoke built-in prototype methods directly. Listener sets are snapshotted at emit start, so unsubscribing during an emit affects later emits only. Preview URLs are revoked on `discard()`, `start()` and `dispose()`.

Invalid `start()` options throw before changing the snapshot. Other failures update the snapshot and invoke `onError` once.

### React example

Keep the controller client-only, provide a static server snapshot and handle action promises:

```tsx
import { useSyncExternalStore } from "react";
import { createRecorderController, type RecorderSnapshot } from "@talale/screen-recorder";

const serverSnapshot: RecorderSnapshot = {
  status: "idle",
  recordingSupported: null,
  elapsedMs: 0,
  microphoneMuted: false,
  selectedMicrophoneId: "",
  microphones: [],
  microphonesLoading: false,
  microphonesError: null,
  result: null,
  previewUrl: null,
  error: null,
};

let recorder: ReturnType<typeof createRecorderController> | undefined;
function getRecorder() {
  recorder ??= createRecorderController({ preview: true });
  return recorder;
}

export function disposeRecorder() {
  recorder?.dispose();
  recorder = undefined;
}

function subscribe(listener: () => void) {
  return getRecorder().subscribe(listener);
}

function getSnapshot() {
  return typeof window === "undefined" ? serverSnapshot : getRecorder().getSnapshot();
}

function getServerSnapshot() {
  return serverSnapshot;
}

export function RecordButton() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const active = snapshot.status === "recording" || snapshot.status === "paused";

  const toggle = () => {
    if (typeof window === "undefined") return;
    const action = active ? getRecorder().stop() : getRecorder().start();
    void action.catch((error: unknown) => console.error(error));
  };

  return (
    <button
      disabled={snapshot.status === "requesting" || snapshot.status === "stopping"}
      onClick={toggle}
    >
      {active ? "Stop" : "Record"}
    </button>
  );
}
```

## Errors

Reported errors use one plain shape:

```ts
interface RecorderError {
  code: "unsupported" | "permission-denied" | "cancelled" | "recording-failed";
  message: string;
  cause?: unknown;
}
```

| Code                | Meaning                                                  |
| ------------------- | -------------------------------------------------------- |
| `unsupported`       | Screen capture or encoding is not supported.             |
| `permission-denied` | Permission was denied or blocked.                        |
| `cancelled`         | The operation was aborted.                               |
| `recording-failed`  | Capture, encoding or stopping failed for another reason. |

`cause` preserves the original browser error. Share-picker cancellation remains `false` from `start()`, not an error. Invalid numeric settings and contradictory microphone options throw `RangeError`; invalid capture option types throw `TypeError`. The default classifier and wrapper are exported as `getRecorderErrorCode(error)` and `toRecorderError(error, classify?)`. Throwing or invalid custom classifiers are logged and fall back to the default classification or existing normalized code.

## `listMicrophones(options?)`

Lists audio inputs with `deviceId`, `groupId` and `label`. Empty and duplicate ids are removed, as are the synthetic `default` and `communications` aliases when physical devices are listed. It does not prompt by default; pass `requestPermission: true` to request permission when labels are hidden or devices are missing. Permission denials and unexpected failures reject with `RecorderError`; a missing-device `NotFoundError` keeps the current list. Unsupported environments reject with `unsupported`. `defaultLabelPrefix` customizes generic labels (default `"Microphone"`).

## `isRecordingSupported()`

Returns whether the current browser is in a secure context, exposes `getDisplayMedia` and has either `VideoEncoder` or `MediaRecorder`. Codec and MIME support are checked when recording starts.

## Warnings and fallbacks

Warnings are structured `RecorderWarning` objects with a stable `code`, human-readable `message` and optional `cause`. Both `onWarning` and `DiagnosticHandlers.warning` receive this shape.

| Code                          | Meaning                                                                                                       |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `system-audio-unavailable`    | System audio was requested but not returned; microphone-only recording continues.                             |
| `discarded-audio-tracks`      | Audio tracks had already ended during capture and were stopped and removed.                                   |
| `microphone-ended`            | The optional microphone track ended during capture; recording continues without microphone audio.             |
| `audio-ended-during-resume`   | Source audio tracks ended while resuming the audio context.                                                   |
| `audio-context-resume-failed` | The audio context could not resume; recording may be silent.                                                  |
| `silent-recording`            | No live audio track remains; the message distinguishes a disabled microphone from an empty capture.           |
| `mixer-fallback`              | Web Audio mixing failed; only the first audio track is used and the remaining tracks are dropped and stopped. |
| `microphone-fallback`         | The selected microphone disappeared and the default microphone was used instead.                              |
| `audio-ended-before-fallback` | The audio track ended before `MediaRecorder` fallback; recording continues video-only.                        |
| `media-recorder-fallback`     | WebCodecs is unavailable or failed; `MediaRecorder` fallback is used and encoding settings may be ignored.    |

- `systemAudio: false` suppresses the system-audio expectation and ignores/stops any screen audio the browser returns anyway.
- Mixer fallback reports dropped track counts without labels or device ids.
- A selected microphone that disappeared falls back to the default device with a privacy-safe warning.
- WebCodecs encoder plans include video plus requested audio or fall back completely; they never silently produce video-only WebCodecs output.
- `MediaRecorder` fallback emits one warning that resolution scaling, frame-rate encoding and keyframe settings may be ignored. If only audio died before fallback, recording continues video-only with a warning.
- Tracks that end during audio-context resume are detected and reported. A required microphone that ends after acquisition or during resume rejects capture; an optional dead microphone becomes `null`.
