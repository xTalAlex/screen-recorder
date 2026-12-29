import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

execFileSync("npm", ["run", "build"], { stdio: "inherit" });
const directory = mkdtempSync(join(tmpdir(), "screen-recorder-smoke-"));
try {
  const packed = JSON.parse(
    execFileSync("npm", ["pack", "--json", "--pack-destination", directory], { encoding: "utf8" }),
  );
  const tarball = join(directory, Object.values(packed)[0].filename);
  writeFileSync(join(directory, "package.json"), '{"private":true,"type":"module"}\n');
  execFileSync("npm", ["install", "--ignore-scripts", "--no-audit", "--no-fund", tarball], {
    cwd: directory,
    stdio: "inherit",
  });
  writeFileSync(
    join(directory, "smoke.mjs"),
    'import { configureDiagnostics, createRecorderController, getRecorderErrorCode, resetDiagnostics, toRecorderError } from "@talale/screen-recorder";\n' +
      'if (typeof createRecorderController !== "function" || typeof configureDiagnostics !== "function" || typeof resetDiagnostics !== "function") throw new Error("Public exports missing");\n' +
      "const restore = configureDiagnostics(); restore(); resetDiagnostics();\n" +
      'const denied = Object.assign(new Error("denied"), { name: "NotAllowedError" });\n' +
      "const error = toRecorderError(denied);\n" +
      'if (error.code !== "permission-denied" || getRecorderErrorCode(denied) !== "permission-denied") throw new Error("Error API failed");\n',
  );
  execFileSync(process.execPath, ["smoke.mjs"], { cwd: directory, stdio: "inherit" });
} finally {
  rmSync(directory, { recursive: true, force: true });
}
