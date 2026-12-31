import type { Page } from "@playwright/test";

import type { CleanupHolder } from "./fakeCaptureTypes";

/** Installs a fake screen capture whose stereo track carries 440 Hz left and 660 Hz right. */
export async function installStereoAudioCapture(page: Page): Promise<boolean> {
  await page.goto("/test/browser/harness.html");
  await page.click("#activate");
  return page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 180;
    document.body.append(canvas);
    const context = canvas.getContext("2d")!;
    let tick = 0;
    const draw = () => {
      tick += 1;
      context.fillStyle = `hsl(${tick % 360} 80% 45%)`;
      context.fillRect(0, 0, canvas.width, canvas.height);
    };
    draw();
    const timer = window.setInterval(draw, 100);
    const videoTrack = canvas.captureStream(15).getVideoTracks()[0]!;
    const audioContext = new AudioContext({ sampleRate: 48_000 });
    const resumed = audioContext.resume().catch(() => undefined);
    await Promise.race([resumed, new Promise<void>((resolve) => window.setTimeout(resolve, 1500))]);
    const destination = audioContext.createMediaStreamDestination();
    const merger = audioContext.createChannelMerger(2);
    const addTone = (frequency: number, channel: number) => {
      const oscillator = audioContext.createOscillator();
      oscillator.frequency.value = frequency;
      const gain = audioContext.createGain();
      gain.gain.value = 0.1;
      oscillator.connect(gain);
      gain.connect(merger, 0, channel);
      oscillator.start();
    };
    addTone(440, 0);
    addTone(660, 1);
    merger.connect(destination);
    const audioTrack = destination.stream.getAudioTracks()[0]!;
    const devices = Object.getPrototypeOf(navigator.mediaDevices) as MediaDevices;
    Object.defineProperty(devices, "getDisplayMedia", {
      configurable: true,
      value: async () => new MediaStream([videoTrack, audioTrack]),
    });
    Object.defineProperty(devices, "getUserMedia", {
      configurable: true,
      value: async () => {
        throw Object.assign(new Error("Microphone not used"), { name: "NotAllowedError" });
      },
    });
    (globalThis as unknown as CleanupHolder).__fakeCaptureCleanup = () => {
      window.clearInterval(timer);
      videoTrack.stop();
      audioTrack.stop();
      void audioContext.close();
    };
    return audioContext.state === "running";
  });
}
