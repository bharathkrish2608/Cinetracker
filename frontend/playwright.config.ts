import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "@playwright/test";

const frontendRoot = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  testDir: "./tests",
  expect: {
    timeout: 15_000,
  },
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://localhost:5173",
    browserName: "chromium",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command:
        "powershell.exe -NoProfile -ExecutionPolicy Bypass -File ..\\backend\\scripts\\run_local_server.ps1",
      cwd: frontendRoot,
      url: "http://127.0.0.1:8000/api/v1/health/",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: "npm run dev",
      cwd: resolve(frontendRoot),
      url: "http://localhost:5173",
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
  ],
});
