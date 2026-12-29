import { mixAudioTracks, type MixedAudio } from "@src/capture/audio/mixAudioTracks";
import { requestMicrophone } from "@src/capture/microphones";
import type { CaptureOptions } from "@src/capture/screen/types";
import { createRecordingError } from "@src/errors";
import { markCaptureFailure } from "@src/errors/capture";
import { invokeCallback } from "@src/support/callbacks";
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

/** Acquires optional microphone audio, reporting failures unless it is required. */
export async function captureMicrophone(options: CaptureOptions): Promise<MediaStream | null> {
  let micStream: MediaStream | null = null;
  if (options.microphone !== false) {
    try {
      micStream = await requestMicrophone(
        options.microphoneDeviceId,
        options.microphoneConstraints,
        options.onWarning,
      );
    } catch (error) {
      if (options.requireMicrophone) throw markCaptureFailure(error);
      invokeCallback(() => options.onMicrophoneError?.(error));
    }
  }
  return micStream;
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

/** Mixes available audio tracks and reports recordings that would be silent. */
export async function prepareCaptureAudio(
  screenStream: MediaStream,
  micStream: MediaStream | null,
  onWarning?: WarningHandler,
): Promise<MixedAudio> {
  const tracks = [...screenStream.getAudioTracks(), ...(micStream?.getAudioTracks() ?? [])];
  const liveTracks = filterLiveAudioTracks(tracks, onWarning);
  const mixed = mixAudioTracks(liveTracks, onWarning);
  try {
    if (mixed.track === null) {
      reportWarning(
        "Screen recording has no audio; the recording will be silent",
        undefined,
        onWarning,
      );
    } else {
      assertLiveAudioTrack(mixed.track);
    }
    await resumeAudioContext(mixed.context, onWarning);
  } catch (error) {
    if (mixed.context !== null) {
      cleanupSafely(() => void mixed.context?.close().catch(() => {}));
    }
    throw error;
  }
  return mixed;
}
