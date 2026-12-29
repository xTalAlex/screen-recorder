import { requestMicrophone } from "@src/capture/microphones";
import type { CaptureOptions } from "@src/capture/screen/types";
import { createRecordingError, markCaptureFailure } from "@src/errors";
import { invokeCallback } from "@src/support/callbacks";
import { cleanupSafely } from "@src/support/safeRun";

/** Stops a rejected microphone stream and returns a capture error. */
function rejectEmptyMicrophone(stream: MediaStream): Error {
  stream.getTracks().forEach((track) => cleanupSafely(() => track.stop()));
  return createRecordingError("Microphone capture returned no live audio track");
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
      const hasLiveAudio = micStream.getAudioTracks().some((track) => track.readyState !== "ended");
      if (!hasLiveAudio) {
        throw rejectEmptyMicrophone(micStream);
      }
    } catch (error) {
      micStream = null;
      if (options.requireMicrophone) throw markCaptureFailure(error);
      invokeCallback(() => options.onMicrophoneError?.(error));
    }
  }
  return micStream;
}
