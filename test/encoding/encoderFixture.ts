import { vi } from "vitest";

/** Creates a fake mediabunny module with overridable codec lookups. */
export function createMediabunny(overrides: Record<string, unknown> = {}) {
  return {
    Quality: class {
      constructor(public options: unknown) {}
    },
    getFirstEncodableVideoCodec: vi.fn(async (codecs: string[]) =>
      codecs[0] ?? null,
    ),
    getFirstEncodableAudioCodec: vi.fn(async (codecs: string[]) =>
      codecs[0] ?? null,
    ),
    ...overrides,
  } as unknown as typeof import("mediabunny");
}
