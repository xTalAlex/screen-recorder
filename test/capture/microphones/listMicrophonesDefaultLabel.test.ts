// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { listMicrophones } from "@src/capture/microphones";

describe("listMicrophones default labels", () => {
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

  it("uses a default label prefix for unlabeled devices", async () => {
    enumerateDevicesMock.mockResolvedValue([
      { kind: "audioinput", deviceId: "mic-1", groupId: "g1", label: "" },
    ]);
    getUserMediaMock.mockRejectedValue(
      Object.assign(new Error("denied"), { name: "NotAllowedError" }),
    );

    await expect(listMicrophones({ defaultLabelPrefix: "Microfono" })).resolves.toEqual([
      { deviceId: "mic-1", groupId: "g1", label: "Microfono 1" },
    ]);
  });
});
