import type { Page } from "@playwright/test";

import type { CleanupHolder, FakeCaptureOptions } from "./fakeCaptureTypes";

/** Serves the library page and installs a canvas-backed fake screen capture. */
export async function installFakeCapture(page: Page, options: FakeCaptureOptions = {}) {
  await page.goto("/test/browser/harness.html");
  await page.click("#activate");
  await page.evaluate(async (config) => {
    const width = config.width ?? 640;
    const height = config.height ?? 360;
    const fps = config.fps ?? 15;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    document.body.append(canvas);
    const context = canvas.getContext("2d")!;
    let tick = 0;
    const draw = () => {
      tick += 1;
      context.fillStyle = `hsl(${tick % 360} 80% 45%)`;
      context.fillRect(0, 0, width, height);
      if (config.noise) {
        for (let i = 0; i < 600; i += 1) {
          context.fillStyle = `hsl(${(i * 47 + tick * 97) % 360} 85% 45%)`;
          context.fillRect((i * 37 + tick * 17) % width, (i * 53 + tick * 29) % height, 24, 24);
        }
      }
      context.fillStyle = "#fff";
      context.fillRect((tick * 7) % width, 20, 80, 80);
    };
    draw();
    const timer = window.setInterval(draw, 1000 / fps);
    const videoTrack = canvas.captureStream(fps).getVideoTracks()[0]!;
    const addListener = videoTrack.addEventListener.bind(videoTrack);
    let onEnded: (() => void) | null = null;
    videoTrack.addEventListener = ((
      type: string,
      listener: EventListenerOrEventListenerObject | null,
      options?: AddEventListenerOptions | boolean,
    ) => {
      if (type === "ended" && typeof listener === "function") onEnded = listener as () => void;
      if (listener !== null) addListener(type, listener, options);
    }) as typeof videoTrack.addEventListener;
    const audioTracks: MediaStreamTrack[] = [];
    let audioContext: AudioContext | null = null;
    const addTone = (frequency: number) => {
      const oscillator = audioContext!.createOscillator();
      oscillator.frequency.value = frequency;
      const gain = audioContext!.createGain();
      gain.gain.value = 0.1;
      const destination = audioContext!.createMediaStreamDestination();
      oscillator.connect(gain).connect(destination);
      oscillator.start();
      return destination.stream.getAudioTracks()[0]!;
    };
    if (config.audio || config.microphone) {
      audioContext = new AudioContext();
      void audioContext.resume().catch(() => {});
    }
    const micTrack = config.microphone ? addTone(660) : null;
    const screenAudio = config.audio ? addTone(440) : null;
    if (screenAudio !== null) audioTracks.push(screenAudio);
    const devices = Object.getPrototypeOf(navigator.mediaDevices) as MediaDevices;
    Object.defineProperty(devices, "getDisplayMedia", {
      configurable: true,
      value: async () =>
        new MediaStream(screenAudio === null ? [videoTrack] : [videoTrack, screenAudio]),
    });
    Object.defineProperty(devices, "getUserMedia", {
      configurable: true,
      value: async () => {
        if (micTrack === null) {
          throw Object.assign(new Error("Microphone permission denied"), {
            name: "NotAllowedError",
          });
        }
        return new MediaStream([micTrack]);
      },
    });
    (globalThis as unknown as CleanupHolder).__fakeCaptureEndShare = () => {
      videoTrack.stop();
      onEnded?.();
    };
    (globalThis as unknown as CleanupHolder).__fakeCaptureCleanup = () => {
      window.clearInterval(timer);
      videoTrack.stop();
      micTrack?.stop();
      audioTracks.forEach((track) => track.stop());
      void audioContext?.close();
    };
  }, options);
}
/** Stops the fake capture tracks and timers created for the test. */
export async function cleanupFakeCapture(page: Page): Promise<void> {
  await page.evaluate(() => {
    (globalThis as unknown as CleanupHolder).__fakeCaptureCleanup?.();
  });
}
