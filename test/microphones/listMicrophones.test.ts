// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";

import { listMicrophones } from "../../src/microphones";

import { cleanupAfterEach } from "../helpers";

cleanupAfterEach();

describe("listMicrophones", () => {
  let enumerateDevicesMock: ReturnType<typeof vi.fn>;
  let getUserMediaMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    enumerateDevicesMock = vi.fn();
    getUserMediaMock = vi.fn();
    vi.stubGlobal("navigator", {
      mediaDevices: {
        enumerateDevices: enumerateDevicesMock,
        getUserMedia: getUserMediaMock,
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
    expect(getUserMediaMock).not.toHaveBeenCalled();
  });

  it("requests permission and reloads labels when they are hidden", async () => {
    const stop = vi.fn();
    enumerateDevicesMock
      .mockResolvedValueOnce([
        { kind: "audioinput", deviceId: "mic-1", label: "" },
      ])
      .mockResolvedValueOnce([
        { kind: "audioinput", deviceId: "mic-1", label: "Built-in Mic" },
      ]);
    getUserMediaMock.mockResolvedValue({
      getTracks: () => [{ stop }],
    });

    await expect(listMicrophones()).resolves.toEqual([
      { deviceId: "mic-1", label: "Built-in Mic" },
    ]);
    expect(getUserMediaMock).toHaveBeenCalledWith({ audio: true });
    expect(stop).toHaveBeenCalled();
  });

  it("uses a default label prefix for unlabeled devices", async () => {
    enumerateDevicesMock.mockResolvedValue([
      { kind: "audioinput", deviceId: "mic-1", label: "" },
    ]);
    getUserMediaMock.mockRejectedValue(new Error("denied"));

    await expect(
      listMicrophones({ defaultLabelPrefix: "Microfono" }),
    ).resolves.toEqual([{ deviceId: "mic-1", label: "Microfono 1" }]);
  });
});
