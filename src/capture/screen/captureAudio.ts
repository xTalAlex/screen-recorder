import { requestMicrophone } from "@src/capture/microphones";
import type { CaptureOptions } from "@src/capture/screen/types";
import { invokeCallback } from "@src/support/callbacks";

/** Acquires optional microphone audio, reporting failures unless it is required. */
export async function captureMicrophone(options: CaptureOptions): Promise<MediaStream | null> {
  let micStream: MediaStream | null = null;
  if (options.microphone !== false) {
    try {
      micStream = await requestMicrophone(
        options.microphoneDeviceId,
        options.microphoneConstraints,
      );
    } catch (error) {
      if (options.requireMicrophone) throw error;
      invokeCallback(() => options.onMicrophoneError?.(error));
    }
  }
  return micStream;
}
