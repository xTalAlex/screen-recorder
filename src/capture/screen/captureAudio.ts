import { mixAudioTracks, type MixedAudio } from "@src/capture/audio/mixAudioTracks";
import { requestMicrophone } from "@src/capture/microphones";
import type { CaptureOptions } from "@src/capture/screen/types";
import { invokeCallback } from "@src/support/callbacks";
import { reportWarning, type WarningHandler } from "@src/support/report";
import { withTimeout } from "@src/support/withTimeout";

/** Upper bound for resuming an audio context before warning about silence. */
export const AUDIO_RESUME_TIMEOUT_MS = 3_000;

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
      if (options.requireMicrophone) throw error;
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
  const mixed = mixAudioTracks(tracks, onWarning);
  if (mixed.track === null) {
    reportWarning(
      "Screen recording has no audio; the recording will be silent",
      undefined,
      onWarning,
    );
  }
  await resumeAudioContext(mixed.context, onWarning);
  return mixed;
}
