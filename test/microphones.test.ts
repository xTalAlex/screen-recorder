// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";

import { listMicrophones } from "../src/microphones";

import { cleanupAfterEach } from "./helpers";

cleanupAfterEach();

describe("listMicrophones", () => {
  let enumerateDevicesMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    enumerateDevicesMock = vi.fn();
    vi.stubGlobal("navigator", {
      mediaDevices: {
        enumerateDevices: enumerateDevicesMock,
        getUserMedia: vi.fn(),
      },
    });
  });

  it("returns labeled microphones", async () => {
    enumerateDevicesMock.mockResolvedValue([
      { kind: "audioinput", deviceId: "mic-1", label: "USB Mic" },
      { kind: "videoinput", deviceId: "cam-1", label: "Camera" },
    ]);

    await expect(listMicrophones()).resolves.toEqual([
      { deviceId: "mic-1", label: "USB Mic" },
    ]);
  });
});
