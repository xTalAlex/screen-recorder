// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";

import { mixAudioTracks } from "@src/capture/audio";

import { installFakeAudioContext, installFakeMediaStream } from "./helpers/fakeAudioContext";

const tracks = [
  { kind: "audio", stop: vi.fn() },
  { kind: "audio", stop: vi.fn() },
] as unknown as MediaStreamTrack[];

describe("mixAudioTracks", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("closes the context and falls back to the first track on partial failure", () => {
    installFakeMediaStream();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { close } = installFakeAudioContext({ sourceError: new Error("source failed") });

    const mixed = mixAudioTracks(tracks);

    expect(mixed).toEqual({ track: tracks[0], context: null });
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("closes the context and falls back when the destination has no track", () => {
    installFakeMediaStream();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { close } = installFakeAudioContext({ destinationTracks: [] });

    const mixed = mixAudioTracks(tracks);

    expect(mixed).toEqual({ track: tracks[0], context: null });
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("keeps the context open when mixing succeeds", () => {
    installFakeMediaStream();
    const { context, close } = installFakeAudioContext({ destinationTracks: [tracks[0]] });

    const mixed = mixAudioTracks(tracks);

    expect(mixed.track).toBe(tracks[0]);
    expect(mixed.context).toBe(context);
    expect(close).not.toHaveBeenCalled();
  });
});
