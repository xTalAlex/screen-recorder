import { mixAudioTracks, type MixedAudio } from "@src/capture/audio/mixAudioTracks";
import { createRecordingError } from "@src/errors";
import { reportWarning, type WarningHandler } from "@src/support/report";
import { cleanupSafely } from "@src/support/safeRun";
import { withTimeout } from "@src/support/withTimeout";

/** Upper bound for resuming an audio context before warning about silence. */
export const AUDIO_RESUME_TIMEOUT_MS = 3_000;

/** Checks whether a track has not ended. */
function isLiveTrack(track: MediaStreamTrack): boolean {
  return track.readyState !== "ended";
}

/** Throws when the selected or mixed audio track is no longer live. */
function assertLiveAudioTrack(track: MediaStreamTrack): void {
  if (!isLiveTrack(track)) {
    throw createRecordingError("Capture audio track ended");
  }
}

/** Drops audio tracks that ended while waiting for the microphone prompt. */
function filterLiveAudioTracks(
  tracks: MediaStreamTrack[],
  onWarning?: WarningHandler,
): MediaStreamTrack[] {
  const liveTracks = tracks.filter(isLiveTrack);
  if (liveTracks.length < tracks.length) {
    reportWarning("Discarded audio tracks that ended during capture", undefined, onWarning);
  }
  return liveTracks;
}

/** Resumes the mixer context with a timeout and warns when audio may stay silent. */
async function resumeAudioContext(
  context: AudioContext | null,
  onWarning?: WarningHandler,
): Promise<void> {
  if (context !== null) {
    const resuming = Promise.resolve().then(() => context.resume());
    await withTimeout(resuming, AUDIO_RESUME_TIMEOUT_MS, "Timed out resuming audio context").catch(
      (error) => {
        reportWarning("Audio context could not resume; recording may be silent", error, onWarning);
      },
    );
  }
}

/** Chooses the warning text for a recording without any audio track. */
function silentRecordingMessage(microphoneEnabled: boolean): string {
  return microphoneEnabled
    ? "Screen recording has no audio; the recording will be silent"
    : "Screen recording has no audio and microphone capture is disabled; the recording will be silent";
}

/** Mixes available audio tracks and reports recordings that would be silent. */
export async function prepareCaptureAudio(
  screenStream: MediaStream,
  micStream: MediaStream | null,
  onWarning?: WarningHandler,
  microphoneEnabled = true,
  systemAudioExpected = true,
): Promise<MixedAudio> {
  const screenTracks = screenStream.getAudioTracks();
  const micTracks = micStream?.getAudioTracks() ?? [];
  const tracks = [...screenTracks, ...micTracks];
  const liveTracks = filterLiveAudioTracks(tracks, onWarning);
  const hasScreenAudio = screenTracks.some(isLiveTrack);
  const hasMicrophoneAudio = micTracks.some(isLiveTrack);
  if (systemAudioExpected && !hasScreenAudio && hasMicrophoneAudio) {
    reportWarning(
      "Screen audio is unavailable; recording microphone audio only",
      undefined,
      onWarning,
    );
  }
  const mixed = mixAudioTracks(liveTracks, onWarning);
  try {
    if (mixed.track === null) {
      reportWarning(silentRecordingMessage(microphoneEnabled), undefined, onWarning);
    } else {
      assertLiveAudioTrack(mixed.track);
    }
    const liveSources = liveTracks.filter(isLiveTrack);
    await resumeAudioContext(mixed.context, onWarning);
    if (liveSources.some((track) => !isLiveTrack(track))) {
      reportWarning("Audio tracks ended while resuming audio context", undefined, onWarning);
    }
    if (mixed.track !== null) {
      assertLiveAudioTrack(mixed.track);
    }
  } catch (error) {
    if (mixed.context !== null) {
      cleanupSafely(() => void mixed.context?.close().catch(() => {}));
    }
    throw error;
  }
  return mixed;
}
