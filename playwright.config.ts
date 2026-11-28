import { defineConfig } from "@playwright/test";
import { tmpdir } from "node:os";
import path from "node:path";

const port = Number(process.env.KHURAK_E2E_PORT || 3187);
const baseURL = "http://127.0.0.1:" + port;
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  timeout: 60000,
  reporter: "list",
  use: {
    baseURL,
    channel: process.platform === "win32" ? "chrome" : undefined,
    viewport: { width: 1365, height: 920 },
  },
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port " + port,
    url: baseURL + "/api/health",
    reuseExistingServer: false,
    timeout: 90000,
    env: {
      APP_ORIGIN: baseURL,
      STORAGE_MODE: "local",
      KHURAK_DATA_DIR: path.join(tmpdir(), "khurak-e2e-" + process.pid),
      ENABLE_LIVE: "false",
      GEMINI_API_KEY: "",
      NEXT_TELEMETRY_DISABLED: "1",
    },
  },
});
