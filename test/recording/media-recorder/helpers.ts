import { vi } from "vitest";

/** Minimal MediaRecorder stub with instance tracking and controllable state. */
export class FakeMediaRecorder {
  static instances: FakeMediaRecorder[] = [];
  static isTypeSupported = vi.fn(() => true);
  state: "inactive" | "recording" | "paused" = "inactive";
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onerror: (() => void) | null = null;
  onstop: (() => void) | null = null;

  constructor(
    public stream: MediaStream,
    public options: MediaRecorderOptions,
  ) {
    FakeMediaRecorder.instances.push(this);
  }

  start(): void {
    this.state = "recording";
  }

  stop(): void {
    this.state = "inactive";
    this.onstop?.();
  }

  pause(): void {
    this.state = "paused";
  }

  resume(): void {
    this.state = "recording";
  }
}

/** Creates a capture stub with a single video track. */
export function createCapture() {
  const tracks = [{ stop: vi.fn() }];
  return {
    tracks,
    capture: {
      videoTrack: tracks[0],
      audioTrack: null,
      release: vi.fn(),
    } as never,
  };
}
