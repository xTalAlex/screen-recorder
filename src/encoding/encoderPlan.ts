import { DEFAULT_RECORDER_SETTINGS, type RecorderSettings } from "@src/settings";
import { pickContainerPlan } from "@src/encoding/containerPlan";
import type { EncoderPlan } from "@src/encoding/types";

type Mediabunny = typeof import("mediabunny");

/** Picks the best supported WebCodecs container and codec pair. */
export async function pickEncoderPlan(
  mediabunny: Mediabunny,
  width: number,
  height: number,
  hasAudio: boolean,
  settings: RecorderSettings = DEFAULT_RECORDER_SETTINGS,
): Promise<EncoderPlan | null> {
  const base = { width, height, hasAudio, settings };
  let plan = await pickContainerPlan(mediabunny, {
    ...base,
    container: "webm",
    videoCodecs: ["vp9", "vp8"],
    audioCodecs: ["opus"],
  });
  if (plan === null) {
    plan = await pickContainerPlan(mediabunny, {
      ...base,
      container: "mp4",
      videoCodecs: ["avc"],
      audioCodecs: ["aac"],
    });
  }
  return plan;
}
