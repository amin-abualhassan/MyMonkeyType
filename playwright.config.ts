import path from "node:path";
import { defineConfig } from "@playwright/test";

// The suite runs its own dev server on 4546 with a scratch data folder, so it
// never collides with the user's server on 4545 or touches data/.
// MMT_E2E_PORT: a second checkout can run its own suite at the same time
export const E2E_PORT = Number(process.env["MMT_E2E_PORT"] ?? 4546);
export const E2E_DATA_DIR = path.resolve("e2e/.tmp/data");
export const E2E_CONTENT_DIR = path.resolve("e2e/.tmp/content");

export default defineConfig({
  testDir: "e2e",
  outputDir: "test-results",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  timeout: 30_000,
  // fails the run if any file under the real data/ changed (P2-8 data safety)
  globalSetup: "./e2e/data-guard.ts",
  use: {
    baseURL: `http://localhost:${E2E_PORT}`,
    // installed Chrome instead of Playwright's download (see DECISIONS.md)
    channel: "chrome",
    headless: true,
    viewport: { width: 1400, height: 900 },
  },
  projects: [
    { name: "default", testIgnore: /(content|media|questions)[\\/]/ },
    {
      // every question through /api/answer (`pnpm e2e:questions`)
      name: "questions",
      testMatch: /questions[\\/].*\.spec\.ts/,
      timeout: 120_000,
    },
    {
      name: "content",
      testMatch: /content[\\/].*\.spec\.ts/,
      timeout: 600_000,
    },
    {
      // recordings for review (`pnpm e2e:gif`), not part of `pnpm check`
      name: "media",
      testMatch: /media[\\/].*\.spec\.ts/,
      timeout: 300_000,
    },
  ],
  webServer: {
    command: "node e2e/prepare.mjs && pnpm dev",
    url: `http://localhost:${E2E_PORT}/api/health`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      MMT_PORT: String(E2E_PORT),
      MMT_DATA_DIR: E2E_DATA_DIR,
      MMT_CONTENT_DIR: E2E_CONTENT_DIR,
    },
  },
});
