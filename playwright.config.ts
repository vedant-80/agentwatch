import { defineConfig } from "@playwright/test";
import { runnerPort, storeOrigin, storeServer, webOrigin, webServer } from "./local-servers";

const reuseExistingServer = !process.env.CI;

/**
 * Name: preview
 * Purpose: Build the command that serves one app's production bundle on its documented loopback port.
 * Inputs:
 *   - app: The workspace app name, either "web" or "store".
 *   - server: The app's host and port from local-servers.ts.
 *
 * Output:
 *   - A string shell command that runs vite preview with a strict port.
 */
function preview(app: "web" | "store", server: { host: string; port: number }): string {
  return `pnpm --filter @agentwatch/${app} exec vite preview --host ${server.host} --port ${server.port} --strictPort`;
}

export default defineConfig({
  testDir: "./e2e",
  workers: 1, // The local experiment intentionally owns one browser slot.
  use: { baseURL: webOrigin },
  webServer: [
    { command: "pnpm --filter @agentwatch/runner dev", port: runnerPort, reuseExistingServer },
    { command: preview("web", webServer), url: webOrigin, reuseExistingServer },
    { command: preview("store", storeServer), url: storeOrigin, reuseExistingServer },
  ],
});
