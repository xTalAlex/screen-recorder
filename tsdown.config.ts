import { fileURLToPath } from "node:url";
import { defineConfig } from "tsdown";

export default defineConfig({
  alias: {
    "@src": fileURLToPath(new URL("./src", import.meta.url)),
  },
  entry: ["src/index.ts"],
  format: ["esm"],
  target: "es2022",
  dts: true,
  clean: true,
  deps: {
    neverBundle: ["mediabunny"],
  },
});
