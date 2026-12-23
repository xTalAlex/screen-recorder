/** Microphone device option returned by enumerateDevices. */
export interface MicrophoneDevice {
  deviceId: string;
  label: string;
}

/** Options for listing available microphones. */
export interface ListMicrophonesOptions {
  /** Prefix used for unlabeled input devices (default: "Microphone"). */
  defaultLabelPrefix?: string;
}
