// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";

import { mixAudioTracks } from "@src/capture/audio";

const tracks = [
  { kind: "audio", stop: vi.fn() },
  { kind: "audio", stop: vi.fn() },
] as unknown as MediaStreamTrack[];

function stubMediaStream() {
  vi.stubGlobal(
    "MediaStream",
    vi.fn(function FakeMediaStream(list: MediaStreamTrack[]) {
      return { getTracks: () => list };
    }),
  );
}

function stubAudioContext(
  overrides: {
    destinationTracks?: unknown[];
    sourceError?: Error;
  } = {},
) {
  const close = vi.fn().mockResolvedValue(undefined);
  const destination = {
    stream: { getAudioTracks: () => overrides.destinationTracks ?? [tracks[0]] },
  };
  const context = {
    createMediaStreamDestination: () => destination,
    createMediaStreamSource: () => {
      if (overrides.sourceError) {
        throw overrides.sourceError;
      }
      return { connect: vi.fn() };
    },
    close,
  };
  vi.stubGlobal(
    "AudioContext",
    vi.fn(function FakeAudioContext() {
      return context;
    }),
  );
  return { context, close };
}

describe("mixAudioTracks", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("closes the context and falls back to the first track on partial failure", () => {
    stubMediaStream();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { close } = stubAudioContext({ sourceError: new Error("source failed") });

    const mixed = mixAudioTracks(tracks);

    expect(mixed).toEqual({ track: tracks[0], context: null });
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("closes the context and falls back when the destination has no track", () => {
    stubMediaStream();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { close } = stubAudioContext({ destinationTracks: [] });

    const mixed = mixAudioTracks(tracks);

    expect(mixed).toEqual({ track: tracks[0], context: null });
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("keeps the context open when mixing succeeds", () => {
    stubMediaStream();
    const { context, close } = stubAudioContext();

    const mixed = mixAudioTracks(tracks);

    expect(mixed.track).toBe(tracks[0]);
    expect(mixed.context).toBe(context);
    expect(close).not.toHaveBeenCalled();
  });
});
