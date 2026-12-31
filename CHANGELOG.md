# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html)
with the pre-1.0 caveats described in the README.

## [Unreleased]

## [0.7.0] - 2026-12-31

### Breaking

- Default WebCodecs audio output changed from 48 kbps mono to 128 kbps stereo. Set
  `audioOutputStereo: false` to restore mono downmixing and `audioBitrateBps: 48_000`
  to restore the previous bitrate; output size allocation and video bitrate budget
  change accordingly.

### Changed

- WebCodecs audio is encoded at 48 kHz in the selected channel layout without
  mediabunny resampling, matching the Web Audio capture graph and avoiding periodic
  audio artifacts.

### Added

- `audioOutputStereo` setting (default `true`) and `DEFAULT_AUDIO_OUTPUT_STEREO` export
  to choose between stereo output and mono downmixing in Web Audio.

### Fixed

- Prevent crackling from the WebCodecs audio resampler by creating the capture
  `AudioContext` at 48 kHz and removing the mono/resampling transform.

## [0.6.2] - 2026-12-30

### Changed

- Audio tracks are always routed through a configurable master gain (`audioGain`, default
  0.7) and limiter before encoding, preserving headroom and preventing full-scale clipping
  and Opus overshoots.
- WebCodecs recording now requires `AudioContext` whenever audio is captured.

### Added

- `audioGain` recorder setting and `DEFAULT_AUDIO_GAIN` export.

### Fixed

- Prevent crackling and clipping from hot system or microphone audio by attenuating and
  limiting peaks before encoding.
- Keep WebCodecs recording running when the captured track changes size, such as when a
  recorded tab switches to the browser inspector's responsive viewport, by letterboxing
  later frames into the initial video box.

## [0.6.0] - 2026-12-29

### Breaking

- Warning handlers and `DiagnosticHandlers.warning` now receive a structured
  `RecorderWarning` object (`code`, `message`, optional `cause`) instead of separate
  message and error arguments. Use stable `RecorderWarningCode` values to filter warnings.

### Changed

- Centralized warning codes and structured warning factories in a single runtime
  catalog, with documentation checks for every warning code.
- Updated ESLint and `@eslint/js` to v10, tsdown to 0.23.13 and pinned GitHub Actions
  `checkout`/`setup-node` to v7.

### Fixed

- Read exotic error `code`, `message` and `cause` getters once during error normalization
  so custom classifiers never emit non-string messages.
- Classify capture and device errors through the guarded name reader instead of invoking
  untrusted `name` getters directly.
- Drop a `deviceId` constraint override when retrying a missing microphone with the
  default device.
- Release captured tracks immediately when stopping or failing a session while recorder
  startup is still pending.

## [0.5.0] - 2026-12-29

### Breaking

- `listMicrophones()` no longer prompts implicitly by default, exposes required `groupId`,
  hides the `communications` alias like `default`, and propagates permission errors.
- Removed unused public type exports (`ActiveRecording`, `CaptureOptions`,
  `RecorderOptions`, `ScreenCapture`); recordings and captures remain opaque session
  internals.

### Added

- Playwright browser suite covering WebCodecs and MediaRecorder flows, auto-stop limits,
  microphone validation, browser-initiated screen-share stop and pause/resume, with a
  manual real-browser checklist template.
- Explicit `systemAudio: false` capture opt-out.
- `configureDiagnostics()`, `resetDiagnostics()`, `loadMicrophones(options)` and a
  clean-consumer smoke test against the packed tarball.

### Changed

- CI browser job, pinned GitHub Actions with explicit permissions and job timeouts.
- Pinned runtime, dev and lockfile dependencies, kept Node 20+ runtime engines while
  declaring Node 22.18+ dev tooling and CI, enabled type-aware ESLint promise rules and
  included CHANGELOG and docs in the tarball.
- Controller completion notifications, including snapshots delivered to subscribers, wait
  until the session returns to idle so callbacks and listeners can safely restart.
- Documented first-wins finalization, dispose suppression, timeout partial-result loss and
  fallback degradation semantics.
- Controller `start()` forwards `microphoneConstraints`, rejects startup failures with the
  corresponding `RecorderError` stored in the snapshot and invokes `onError` once.
- Clarified silent-recording warnings to distinguish a disabled microphone from an empty
  audio capture.

### Fixed

- Stop paused recordings when the size budget is reached instead of waiting for resume.
- Isolate synchronous and asynchronous callback failures, validate custom error codes,
  protect throwing error getters and keep repeated elapsed-callback failures to one report.
- Reject empty MediaRecorder results, preserve WebCodecs pause state on failed actions,
  revalidate capture before fallback, bound sequential WebCodecs startup timeouts and report
  fallback setting degradation.
- Validate all capture option types, stop discarded microphone tracks after mix failures,
  recheck audio liveness after context resume, reject empty or dead required microphones and
  keep the unload guard active through finalization.
- Deep-freeze controller snapshots and nested microphone/result/error objects, contain async
  listeners and warning handlers, protect console/diagnostic failures and clear pending
  completion closures after dispose.
- Reject dead required microphones after acquisition and audio-context resume, enforce
  `systemAudio: false` even if screen audio is returned, and clear track-ended handlers on
  normal capture release.
- Validate contradictory microphone options before capture and throw `RangeError` instead of
  `RecorderError`; controller `start()` keeps its snapshot unchanged on invalid options.
- Warn specifically when an optional microphone ends after normalization, keep silence
  warnings independent from earlier warnings and preserve `DOMException` causes in snapshots.
- Validate direct-session callbacks, nested microphone constraints and microphone listing
  options.
- Bound fallback cancellation by the shared startup deadline, allow video-only fallback when
  only audio dies, avoid duplicate system-audio/fallback warnings and test WebCodecs rollback.
- Normalize capture streams to live tracks only, degrade optional microphones without
  rejecting, preserve fallback causes, validate cyclic `advanced` constraints, clone/freeze
  snapshot values without mutating caller objects, align Node 22.18 engines and CI, and fix
  SSR/React documentation semantics.
- Reject invalid constraint ranges and negative values, keep optional microphones degrading
  on every liveness window, warn for dead mixer destinations and preserve exotic snapshot
  immutability without sharing mutable causes.
- Avoid dropping queued publish runs by removing workflow-level concurrency, complete
  WebCodecs rollback tests and align changelog sections.
- Defer recorder size-limit and error callbacks before they act on the session, and guard
  pause/resume and shared finalization against callback reentrancy.
- Isolate controller subscribers so one listener failure does not block the others.
- Treat explicitly `undefined` settings overrides as omitted and use their defaults.
- Preserve recording chunks and duration when MediaRecorder stops on its own after the
  browser ends screen sharing.
- Bound WebCodecs output cancellation during failed startup so MediaRecorder fallback can
  start.
- Guard pending starts with per-attempt abort controllers so stop, dispose or restart cannot
  mix captures and recordings from different attempts.
- Reject `start()` with `permission-denied` when `requireMicrophone: true` fails instead of
  treating the denial as share-picker cancellation.

## [0.4.0] - 2026-12-29

### Breaking

- `listMicrophones()` drops the synthetic `default` alias when physical devices are listed,
  requests permission when the initial list is empty, and rejects unsupported environments
  with an `unsupported` error.

### Changed

- Screen capture requests cap frame rate and video dimensions with `max` constraints.
- Contradictory `microphone: false` and `requireMicrophone: true` options are rejected before
  prompting for capture.

### Fixed

- Bound MediaRecorder stop/cancel and WebCodecs finalization/cancellation with timeouts,
  detach recorder handlers after settling, and preserve the first recorder error.
- Validate capture track liveness after the microphone prompt and drop ended audio tracks.
- Time out audio context resumption, report silent recordings, and describe retained and
  dropped tracks in mixer warnings.
- Warn when a selected microphone falls back to another device.
- Keep elapsed clocks unchanged when pause or resume fails in MediaRecorder, WebCodecs and
  session controls.
- Keep size-limit thresholds positive for tiny budgets.

## [0.3.0] - 2026-12-28

### Added

- Optional microphone capture with `microphone: false`, device selection, constraint
  overrides, `requireMicrophone`, `onMicrophoneError` and `onWarning` forwarding.
- Settings validation with `RangeError` for out-of-range or non-integer values.
- Budget-aware WebCodecs video bitrate derived from `sizeBudgetBytes` and `maxDurationMs`.
- Session and controller forwarding for microphone options, capture size hints and warning
  hooks.

### Changed

- WebCodecs video is scaled to even dimensions within the configured bounds and uses
  `fit: "contain"` to preserve aspect ratio.
- Error causes and cancellation classification are preserved in public `RecorderError` values.
- Build targets ES2020 syntax without runtime polyfills.

### Fixed

- Release screen, microphone, audio mixer and WebCodecs resources on failed captures and
  startup failures.
- Retry stale microphone devices and filter empty or duplicate device ids in `listMicrophones`.
- Isolate user callbacks from the recording lifecycle and make concurrent session stops await
  the same finalization.
- Harden MediaRecorder lifecycle, MIME selection, stop/cancel semantics and size-limit checks.
- Await WebCodecs stop finalization when cancel is called mid-stop and reject stop after cancel
  as cancelled.
- Clean up WebCodecs startup failures and defer size-limit and error notifications until the
  output is committed.

## [0.2.1] - 2026-12-28

### Fixed

- Concurrent session stop or failure calls now await the same finalization instead of
  resolving early.

## [0.2.0] - 2026-12-24

### Added

- Observable `createRecorderController` with immutable snapshots, `subscribe`, lifecycle
  actions (`start`, `stop`, `pause`, `resume`, `togglePause`, `discard`, `dispose`),
  browser-support checks, microphone loading and selection, runtime mute, opt-in preview
  object URLs, callbacks, custom microphone loader and error classification.
- Session lifecycle status exposed through `getStatus()`, `onStateChange` and `SessionStatus`.
- Unified `RecorderError` shape with stable codes (`unsupported`, `permission-denied`,
  `cancelled`, `recording-failed`), plus public `getRecorderErrorCode` and `toRecorderError`.

### Fixed

- Unsupported browser errors are tagged consistently through the structured error model.

## [0.1.1] - 2026-12-23

Patch release with no user-facing changes; package version bump after 0.1.0.

## [0.1.0] - 2026-12-22

### Added

- Initial screen recording session with screen capture, WebCodecs encoding through
  `mediabunny`, MediaRecorder fallback, pause/resume, size and duration limits, and a
  structured `RecorderError` model.
