import { mixAudioTracks, type MixedAudio } from "@src/capture/audio/mixAudioTracks";
import { requestMicrophone } from "@src/capture/microphones";
import type { CaptureOptions } from "@src/capture/screen/types";
import { invokeCallback } from "@src/support/callbacks";
import { reportWarning, type WarningHandler } from "@src/support/report";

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

/** Mixes screen and microphone audio and reports context resume failures. */
export async function prepareCaptureAudio(
  screenStream: MediaStream,
  micStream: MediaStream | null,
  onWarning?: WarningHandler,
): Promise<MixedAudio> {
  const tracks = [...screenStream.getAudioTracks(), ...(micStream?.getAudioTracks() ?? [])];
  const mixed = mixAudioTracks(tracks, onWarning);
  await mixed.context?.resume().catch((error) => {
    reportWarning("Audio context could not resume; recording may be silent", error, onWarning);
  });
  return mixed;
}
