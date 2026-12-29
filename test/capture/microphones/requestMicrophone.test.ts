// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";

import { requestMicrophone } from "@src/capture/microphones";

describe("requestMicrophone device fallback", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("falls back to the default device when the selected device is stale", async () => {
    const getUserMedia = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error("missing"), { name: "OverconstrainedError" }))
      .mockResolvedValueOnce({ getTracks: () => [] });
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });

    await requestMicrophone("stale-mic");

    expect(getUserMedia).toHaveBeenCalledTimes(2);
    expect(getUserMedia.mock.calls[1]?.[0].audio.deviceId).toBeUndefined();
  });

  it("warns without exposing device identifiers or labels", async () => {
    const missing = Object.assign(new Error("missing"), { name: "NotFoundError" });
    const getUserMedia = vi
      .fn()
      .mockRejectedValueOnce(missing)
      .mockResolvedValueOnce({
        getAudioTracks: () => [{ label: "Built-in Mic" }],
        getTracks: () => [],
      });
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
    const onWarning = vi.fn();

    await requestMicrophone("stale-mic", undefined, onWarning);

    expect(onWarning).toHaveBeenCalledWith({
      code: "microphone-fallback",
      message: "Selected microphone is unavailable; using the default microphone",
      cause: missing,
    });
  });

  it("drops a deviceId override when falling back to the default microphone", async () => {
    const missing = Object.assign(new Error("missing"), { name: "OverconstrainedError" });
    const getUserMedia = vi
      .fn()
      .mockRejectedValueOnce(missing)
      .mockResolvedValueOnce({ getTracks: () => [] });
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
    const constraints: MediaTrackConstraints = { deviceId: { exact: "stale-mic" } };

    await requestMicrophone("stale-mic", constraints);

    expect(getUserMedia).toHaveBeenCalledTimes(2);
    expect(getUserMedia.mock.calls[1]?.[0].audio.deviceId).toBeUndefined();
    expect(constraints.deviceId).toEqual({ exact: "stale-mic" });
  });

  it("does not retry when permission is denied", async () => {
    const denied = Object.assign(new Error("denied"), { name: "NotAllowedError" });
    const getUserMedia = vi.fn().mockRejectedValue(denied);
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });

    await expect(requestMicrophone("mic-1")).rejects.toBe(denied);
    expect(getUserMedia).toHaveBeenCalledTimes(1);
  });
});
