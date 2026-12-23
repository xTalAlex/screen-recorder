import { vi } from "vitest";

export const captureMocks = {
  captureScreen: vi.fn(),
  isCaptureCancelled: vi.fn(),
};

export const pipelineMocks = { startRecorder: vi.fn() };
