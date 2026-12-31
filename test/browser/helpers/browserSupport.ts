import type { Page } from "@playwright/test";

/** Checks whether the browser build can encode at least one video format. */
export async function supportsVideoEncoding(page: Page): Promise<boolean> {
  return page.evaluate(async () => {
    if (typeof MediaRecorder !== "undefined") {
      const mimeTypes = [
        "video/webm;codecs=vp9",
        "video/webm;codecs=vp8",
        "video/webm",
        "video/mp4",
      ];
      if (mimeTypes.some((type) => MediaRecorder.isTypeSupported(type))) return true;
    }
    if (typeof VideoEncoder !== "function") return false;
    const configs = [
      { codec: "vp8", width: 640, height: 360 },
      { codec: "vp09.00.10.08", width: 640, height: 360 },
      { codec: "avc1.42001f", width: 640, height: 360 },
    ];
    const results = await Promise.all(
      configs.map((config) => VideoEncoder.isConfigSupported(config).catch(() => null)),
    );
    return results.some((result) => result?.supported === true);
  });
}

/** Checks whether the browser can encode WebCodecs video and Opus audio. */
export async function supportsWebCodecsAudio(page: Page): Promise<boolean> {
  return page.evaluate(async () => {
    if (typeof VideoEncoder !== "function" || typeof AudioEncoder !== "function") return false;
    const audio = await AudioEncoder.isConfigSupported({
      codec: "opus",
      sampleRate: 48_000,
      numberOfChannels: 2,
      bitrate: 128_000,
    }).catch(() => null);
    const videoConfigs = [
      { codec: "vp8", width: 640, height: 360 },
      { codec: "vp09.00.10.08", width: 640, height: 360 },
      { codec: "avc1.42001f", width: 640, height: 360 },
    ];
    const videoResults = await Promise.all(
      videoConfigs.map((config) => VideoEncoder.isConfigSupported(config).catch(() => null)),
    );
    return audio?.supported === true && videoResults.some((result) => result?.supported === true);
  });
}

/** Checks whether the browser exposes a usable MediaRecorder fallback. */
export async function supportsMediaRecorder(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    if (typeof MediaRecorder === "undefined") return false;
    const mimeTypes = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm", "video/mp4"];
    return mimeTypes.some((type) => MediaRecorder.isTypeSupported(type));
  });
}
