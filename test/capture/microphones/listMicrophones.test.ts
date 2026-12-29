// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { listMicrophones } from "@src/capture/microphones";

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

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns labeled microphones", async () => {
    enumerateDevicesMock.mockResolvedValue([
      { kind: "audioinput", deviceId: "mic-1", groupId: "g1", label: "USB Mic" },
      { kind: "videoinput", deviceId: "cam-1", label: "Camera" },
    ]);

    await expect(listMicrophones()).resolves.toEqual([
      { deviceId: "mic-1", groupId: "g1", label: "USB Mic" },
    ]);
    expect(getUserMediaMock).not.toHaveBeenCalled();
  });

  it("requests permission and reloads labels when they are hidden", async () => {
    const stop = vi.fn();
    enumerateDevicesMock
      .mockResolvedValueOnce([{ kind: "audioinput", deviceId: "mic-1", groupId: "g1", label: "" }])
      .mockResolvedValueOnce([
        { kind: "audioinput", deviceId: "mic-1", groupId: "g1", label: "Built-in Mic" },
      ]);
    getUserMediaMock.mockResolvedValue({
      getTracks: () => [{ stop }],
    });

    await expect(listMicrophones({ requestPermission: true })).resolves.toEqual([
      { deviceId: "mic-1", groupId: "g1", label: "Built-in Mic" },
    ]);
    expect(getUserMediaMock).toHaveBeenCalledWith({ audio: true });
    expect(stop).toHaveBeenCalled();
  });

  it("rethrows unexpected permission request failures", async () => {
    enumerateDevicesMock.mockResolvedValue([]);
    const failure = Object.assign(new Error("boom"), { name: "UnknownError" });
    getUserMediaMock.mockRejectedValue(failure);

    await expect(listMicrophones({ requestPermission: true })).rejects.toMatchObject({
      code: "recording-failed",
      message: "boom",
      cause: failure,
    });
  });

  it("rejects environments without device enumeration as unsupported", async () => {
    vi.stubGlobal("navigator", { mediaDevices: {} });

    await expect(listMicrophones()).rejects.toMatchObject({ code: "unsupported" });
  });

  it("rejects enumeration failures with a structured error", async () => {
    const error = new Error("Permission denied");
    error.name = "NotAllowedError";
    enumerateDevicesMock.mockRejectedValue(error);

    const rejection = await listMicrophones().catch((caught) => caught);

    expect(rejection).toMatchObject({
      code: "permission-denied",
      message: "Permission denied",
      cause: error,
    });
  });
});
