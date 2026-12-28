import { vi } from "vitest";

export const captureMocks = {
  captureScreen: vi.fn(),
};

export const pipelineMocks = { startRecorder: vi.fn() };
