// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";

import { mixAudioTracks } from "@src/capture/audio";
import { DEFAULT_AUDIO_GAIN } from "@src/settings";

import { installFakeAudioContext, installFakeMediaStream } from "./helpers/fakeAudioContext";

const track = { kind: "audio", stop: vi.fn() } as unknown as MediaStreamTrack;

describe("mixAudioTracks processing chain", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("creates a 48 kHz audio context without resampling", () => {
    installFakeMediaStream();
    const { AudioContextStub } = installFakeAudioContext({ destinationTracks: [track] });

    mixAudioTracks([track]);

    expect(AudioContextStub).toHaveBeenCalledWith({ sampleRate: 48_000 });
  });

  it("routes a single track through gain and limiter nodes", () => {
    installFakeMediaStream();
    const { context, source, gainNode, limiter } = installFakeAudioContext({
      destinationTracks: [track],
    });

    const mixed = mixAudioTracks([track], undefined, 0.5);

    expect(mixed.context).toBe(context);
    expect(source.connect).toHaveBeenCalledWith(gainNode);
    expect(gainNode.connect).toHaveBeenCalledWith(limiter);
    expect(gainNode.gain.value).toBe(0.5);
    expect(limiter.threshold.value).toBe(-3);
    expect(limiter.knee.value).toBe(0);
    expect(limiter.ratio.value).toBe(20);
    expect(limiter.attack.value).toBeCloseTo(0.003);
    expect(limiter.release.value).toBeCloseTo(0.25);
  });

  it("sets the destination channel count from the stereo flag", () => {
    installFakeMediaStream();
    const stereo = installFakeAudioContext({ destinationTracks: [track] });
    mixAudioTracks([track]);
    expect(stereo.destination.channelCount).toBe(2);
    const mono = installFakeAudioContext({ destinationTracks: [track] });
    mixAudioTracks([track], undefined, undefined, false);
    expect(mono.destination.channelCount).toBe(1);
  });

  it("uses the default master gain when none is provided", () => {
    installFakeMediaStream();
    const { gainNode } = installFakeAudioContext({ destinationTracks: [track] });

    mixAudioTracks([track]);

    expect(gainNode.gain.value).toBe(DEFAULT_AUDIO_GAIN);
    expect(DEFAULT_AUDIO_GAIN).toBe(0.7);
  });

  it("falls back silently for a single track when routing fails", () => {
    installFakeMediaStream();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { close } = installFakeAudioContext({ sourceError: new Error("no audio context") });

    const mixed = mixAudioTracks([track]);

    expect(mixed).toEqual({ track, context: null });
    expect(close).toHaveBeenCalledTimes(1);
    expect(warn).not.toHaveBeenCalled();
  });
});
