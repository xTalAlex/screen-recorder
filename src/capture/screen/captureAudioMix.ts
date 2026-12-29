import { mixAudioTracks, type MixedAudio } from "@src/capture/audio/mixAudioTracks";
import { isLiveTrack, normalizeMediaStream } from "@src/capture/screen/captureAudioStreams";
import { createRecordingError } from "@src/errors";
import { resumeAudioContext, silentRecordingMessage } from "@src/capture/screen/captureAudioResume";
export { AUDIO_RESUME_TIMEOUT_MS } from "@src/capture/screen/captureAudioResume";
import { reportWarning, type WarningHandler } from "@src/support/report";
import { cleanupSafely } from "@src/support/safeRun";

/** Prepared mixed audio plus normalized streams without dead tracks. */
export interface PreparedCaptureAudio extends MixedAudio {
  screenStream: MediaStream;
  micStream: MediaStream | null;
}

/** Throws when the selected or mixed audio track is no longer live. */
function assertLiveAudioTrack(track: MediaStreamTrack): void {
  if (!isLiveTrack(track)) throw createRecordingError("Capture audio track ended");
}

/** Mixes live audio, normalizes streams and enforces required-microphone liveness. */
export async function prepareCaptureAudio(
  screenStream: MediaStream,
  micStream: MediaStream | null,
  onWarning?: WarningHandler,
  microphoneEnabled = true,
  systemAudioExpected = true,
  requireMicrophone = false,
): Promise<PreparedCaptureAudio> {
  const originalScreenAudioCount = screenStream.getAudioTracks().length;
  let screenSource = screenStream;
  if (!systemAudioExpected) {
    const audioTracks = screenStream.getAudioTracks();
    audioTracks.forEach((track) => cleanupSafely(() => track.stop()));
    if (typeof MediaStream === "function") {
      const nonAudio = screenStream.getTracks().filter((track) => track.kind !== "audio");
      screenSource = new MediaStream(nonAudio);
    }
  }
  const normalizedScreen = normalizeMediaStream(screenSource);
  const normalizedMic = micStream === null ? null : normalizeMediaStream(micStream);
  const removedTracks = normalizedScreen.removed + (normalizedMic?.removed ?? 0);
  let screen = normalizedScreen.stream;
  let mic = normalizedMic?.stream ?? null;
  if (removedTracks > 0) {
    reportWarning("Discarded audio tracks that ended during capture", undefined, onWarning);
  }
  const screenTracks = screen.getAudioTracks();
  const micTracks = mic?.getAudioTracks() ?? [];
  if (
    systemAudioExpected &&
    originalScreenAudioCount === 0 &&
    screenTracks.length === 0 &&
    micTracks.length > 0
  ) {
    reportWarning(
      "Screen audio is unavailable; recording microphone audio only",
      undefined,
      onWarning,
    );
  }
  const sourceTracks = [...screenTracks, ...micTracks];
  const mixed = mixAudioTracks(sourceTracks, onWarning);
  const retainedSources = sourceTracks.filter(isLiveTrack);
  try {
    if (mixed.track === null && removedTracks === 0) {
      reportWarning(silentRecordingMessage(microphoneEnabled), undefined, onWarning);
    } else if (mixed.track !== null) {
      assertLiveAudioTrack(mixed.track);
    }
    await resumeAudioContext(mixed.context, onWarning);
    const lostDuringResume = retainedSources.some((track) => !isLiveTrack(track));
    const afterScreen = normalizeMediaStream(screen);
    const afterMic = mic === null ? null : normalizeMediaStream(mic);
    screen = afterScreen.stream;
    mic = afterMic?.stream ?? null;
    if (lostDuringResume) {
      reportWarning("Audio tracks ended while resuming audio context", undefined, onWarning);
    }
    const finalTrack = mixed.track !== null && isLiveTrack(mixed.track) ? mixed.track : null;
    const finalMicAlive = mic?.getAudioTracks().some(isLiveTrack) ?? false;
    if (requireMicrophone && !finalMicAlive) {
      throw createRecordingError("Required microphone track ended during capture");
    }
    if (!requireMicrophone && !finalMicAlive) mic = null;
    return { track: finalTrack, context: mixed.context, screenStream: screen, micStream: mic };
  } catch (error) {
    if (mixed.context !== null) {
      cleanupSafely(() => void mixed.context?.close().catch(() => {}));
    }
    throw error;
  }
}
