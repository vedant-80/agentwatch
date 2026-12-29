import { defineConfig } from "@playwright/test";
import { storeOrigin, webOrigin } from "./local-servers";

const reuseExistingServer = !process.env.CI;

export default defineConfig({
  testDir: "./e2e",
  workers: 1, // The local experiment intentionally owns one browser slot.
  use: { baseURL: webOrigin },
  webServer: [
    { command: "pnpm --filter @agentwatch/runner dev", port: 5175, reuseExistingServer },
    { command: "pnpm --filter @agentwatch/web exec vite preview --host 127.0.0.1 --port 5173 --strictPort", url: webOrigin, reuseExistingServer },
    { command: "pnpm --filter @agentwatch/store exec vite preview --host 127.0.0.1 --port 5174 --strictPort", url: storeOrigin, reuseExistingServer },
  ],
});
