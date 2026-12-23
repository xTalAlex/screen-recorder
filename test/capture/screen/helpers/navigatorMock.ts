import { vi } from "vitest";

/** Installs navigator.mediaDevices mocks for screen capture tests. */
export function installNavigatorMock() {
  const getDisplayMedia = vi.fn();
  const getUserMedia = vi.fn();
  vi.stubGlobal("navigator", {
    mediaDevices: { getDisplayMedia, getUserMedia },
  });
  return { getDisplayMedia, getUserMedia };
}
