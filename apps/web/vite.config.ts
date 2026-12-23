import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { webServer } from "../../local-servers";

export default defineConfig({
  plugins: [react()],
  server: webServer,
});
