import { defineConfig } from "@playwright/test";
import { storeOrigin, webOrigin } from "./local-servers";

const reuseExistingServer = !process.env.CI;

export default defineConfig({
  testDir: "./e2e",
  use: { baseURL: webOrigin },
  webServer: [
    { command: "pnpm --filter @agentwatch/runner dev", port: 5175, reuseExistingServer },
    { command: "pnpm --filter @agentwatch/web dev", url: webOrigin, reuseExistingServer },
    { command: "pnpm --filter @agentwatch/store dev", url: storeOrigin, reuseExistingServer },
  ],
});
