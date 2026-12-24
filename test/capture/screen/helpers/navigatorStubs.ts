import { vi } from "vitest";

/** Installs navigator.mediaDevices stubs for screen capture tests. */
export function installNavigatorStubs() {
  const getDisplayMedia = vi.fn();
  const getUserMedia = vi.fn();
  vi.stubGlobal("navigator", {
    mediaDevices: { getDisplayMedia, getUserMedia },
  });
  return { getDisplayMedia, getUserMedia };
}
