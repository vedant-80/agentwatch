import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { webServer } from "../../local-servers.ts";

export default defineConfig({
  plugins: [react()],
  server: webServer,
});
