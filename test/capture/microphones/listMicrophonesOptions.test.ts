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
    enumerateDevicesMock.mockResolvedValue([{ kind: "audioinput", deviceId: "mic-1", label: "" }]);

    const microphones = await listMicrophones({ requestPermission: false });

    expect(getUserMediaMock).not.toHaveBeenCalled();
    expect(microphones).toEqual([{ deviceId: "mic-1", label: "Microphone 1" }]);
  });

  it("drops empty and duplicate device ids", async () => {
    enumerateDevicesMock.mockResolvedValue([
      { kind: "audioinput", deviceId: "", label: "Hidden" },
      { kind: "audioinput", deviceId: "mic-1", label: "Mic" },
      { kind: "audioinput", deviceId: "mic-1", label: "Mic duplicate" },
    ]);

    await expect(listMicrophones({ requestPermission: false })).resolves.toEqual([
      { deviceId: "mic-1", label: "Mic" },
    ]);
  });
});
