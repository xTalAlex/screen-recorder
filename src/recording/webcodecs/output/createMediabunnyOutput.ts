import type { BufferTarget, Output } from "mediabunny";

import type { EncoderPlan } from "../../../encoding";

type Mediabunny = typeof import("mediabunny");

/** Creates the mediabunny output format, buffer target and output. */
export function createMediabunnyOutput(
  mediabunny: Mediabunny,
  plan: EncoderPlan,
): { output: Output; target: BufferTarget } {
  const format =
    plan.container === "webm"
      ? new mediabunny.WebMOutputFormat()
      : new mediabunny.Mp4OutputFormat();
  const target = new mediabunny.BufferTarget();
  const output = new mediabunny.Output({ format, target });
  return { output, target };
}
