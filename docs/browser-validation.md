# Browser validation record

The Playwright suite (`npm run test:browser`) runs the built package in Chromium, Firefox and
WebKit against a canvas and Web Audio fake capture harness. It verifies WebCodecs and
MediaRecorder flows, limits, microphone errors, browser-initiated screen-share stop and
pause/resume; it does not exercise the real `getDisplayMedia` picker.

## Automated runs

Latest local run: 2026-12-29 (Playwright 1.66.1, Ubuntu Linux).

| Browser      | Passed | Skipped | Notes                                                                  |
| ------------ | ------ | ------- | ---------------------------------------------------------------------- |
| Chromium 161 | 11     | 0       | Full suite                                                             |
| Firefox 162  | 11     | 0       | Full suite                                                             |
| WebKit 27.2  | 2      | 9       | Headless WebKit lacks video encoding/MIME support; skips are annotated |

Every browser project runs the non-encoding validation cases (required microphone denial and
contradictory start options), so no project is skipped entirely.

## Manual checklist before 1.0

Run with real hardware and record date, browser version, OS, and outcome for each column.
Safari is mandatory because headless WebKit cannot validate the encoding paths. Include a
run with a small `sizeBudgetBytes` where the budget is reached while paused, without
resuming, to verify the paused auto-stop path.

| Check                                                               | Chrome | Firefox | Safari |
| ------------------------------------------------------------------- | ------ | ------- | ------ |
| Real `getDisplayMedia` picker starts and records the screen         | ☐      | ☐       | ☐      |
| Stopping screen sharing from the browser bar delivers a recording   | ☐      | ☐       | ☐      |
| WebCodecs output plays and seeks with expected container extension  | ☐      | ☐       | ☐      |
| MediaRecorder fallback output plays when WebCodecs is unavailable   | ☐      | ☐       | ☐      |
| System audio and microphone mix without silence warnings            | ☐      | ☐       | ☐      |
| Optional microphone denial keeps recording; required denial rejects | ☐      | ☐       | ☐      |
| Pause/resume excludes paused time and produces a playable file      | ☐      | ☐       | ☐      |
| `maxDurationMs` and `sizeBudgetBytes` auto-stop as configured       | ☐      | ☐       | ☐      |
| Size-limit auto-stop also fires while paused                        | ☐      | ☐       | ☐      |
| `dispose()` releases tracks, timers and object URLs                 | ☐      | ☐       | ☐      |
