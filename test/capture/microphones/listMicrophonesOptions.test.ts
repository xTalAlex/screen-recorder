// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { listMicrophones } from "@src/capture/microphones";

describe("listMicrophones options", () => {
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

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("skips the permission prompt when requestPermission is false", async () => {
    enumerateDevicesMock.mockResolvedValue([
      { kind: "audioinput", deviceId: "mic-1", groupId: "g1", label: "" },
    ]);

    const microphones = await listMicrophones({ requestPermission: false });

    expect(getUserMediaMock).not.toHaveBeenCalled();
    expect(microphones).toEqual([{ deviceId: "mic-1", groupId: "g1", label: "Microphone 1" }]);
  });

  it("propagates a denied permission request", async () => {
    enumerateDevicesMock.mockResolvedValue([]);
    getUserMediaMock.mockRejectedValue(
      Object.assign(new Error("denied"), { name: "NotAllowedError" }),
    );

    await expect(listMicrophones({ requestPermission: true })).rejects.toMatchObject({
      code: "permission-denied",
      message: "denied",
    });
  });

  it("requests permission when the initial device list is empty", async () => {
    const stop = vi.fn();
    enumerateDevicesMock
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        { kind: "audioinput", deviceId: "mic-1", groupId: "g1", label: "USB Mic" },
      ]);
    getUserMediaMock.mockResolvedValue({ getTracks: () => [{ stop }] });

    await expect(listMicrophones({ requestPermission: true })).resolves.toEqual([
      { deviceId: "mic-1", groupId: "g1", label: "USB Mic" },
    ]);
    expect(getUserMediaMock).toHaveBeenCalledWith({ audio: true });
  });

  it("drops the default alias when physical devices are listed", async () => {
    enumerateDevicesMock.mockResolvedValue([
      { kind: "audioinput", deviceId: "default", label: "Default - Mic" },
      { kind: "audioinput", deviceId: "communications", label: "Communications - Mic" },
      { kind: "audioinput", deviceId: "mic-1", groupId: "g1", label: "Mic" },
    ]);

    await expect(listMicrophones({ requestPermission: false })).resolves.toEqual([
      { deviceId: "mic-1", groupId: "g1", label: "Mic" },
    ]);
  });

  it("drops empty and duplicate device ids", async () => {
    enumerateDevicesMock.mockResolvedValue([
      { kind: "audioinput", deviceId: "", label: "Hidden" },
      { kind: "audioinput", deviceId: "mic-1", groupId: "g1", label: "Mic" },
      { kind: "audioinput", deviceId: "mic-1", groupId: "g1", label: "Mic duplicate" },
    ]);

    await expect(listMicrophones({ requestPermission: false })).resolves.toEqual([
      { deviceId: "mic-1", groupId: "g1", label: "Mic" },
    ]);
  });
});
