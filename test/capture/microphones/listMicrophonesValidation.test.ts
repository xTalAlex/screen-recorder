import { describe, expect, it, vi } from "vitest";

import { listMicrophones } from "@src/capture/microphones";

describe("listMicrophones option validation", () => {
  it("rejects invalid runtime options before touching browser APIs", async () => {
    const enumerateDevices = vi.fn();
    vi.stubGlobal("navigator", { mediaDevices: { enumerateDevices } });

    await expect(listMicrophones({ requestPermission: "yes" as never })).rejects.toThrow(TypeError);
    await expect(listMicrophones({ defaultLabelPrefix: 1 as never })).rejects.toThrow(TypeError);
    await expect(listMicrophones(null as never)).rejects.toThrow(TypeError);
    expect(enumerateDevices).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
