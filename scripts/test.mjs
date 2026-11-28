import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

// Clean up after the worker exits so Windows has released every SQLite file handle.
const directory = mkdtempSync(path.join(tmpdir(), "khurak-test-"));
try {
  const files = readdirSync("tests")
    .filter((name) => name.endsWith(".test.ts"))
    .map((name) => path.join("tests", name));
  const result = spawnSync(
    process.execPath,
    ["--import", "tsx", "--test", ...files],
    {
      stdio: "inherit",
      env: { ...process.env, KHURAK_TEST_DIR: directory },
    },
  );
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  rmSync(directory, {
    recursive: true,
    force: true,
    maxRetries: 5,
    retryDelay: 100,
  });
}
