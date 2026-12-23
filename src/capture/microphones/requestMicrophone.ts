/** Builds microphone constraints with the optional device selection. */
function buildMicrophoneConstraints(deviceId?: string): MediaTrackConstraints {
  const constraints: MediaTrackConstraints = {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  };
  if (deviceId) constraints.deviceId = { exact: deviceId };
  return constraints;
}

/** Requests a microphone stream using the optional device selection. */
export async function requestMicrophone(deviceId?: string): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({
    audio: buildMicrophoneConstraints(deviceId),
  });
}
