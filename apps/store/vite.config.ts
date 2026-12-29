import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { storeServer } from "../../local-servers.ts";

export default defineConfig({
  plugins: [react()],
  server: storeServer,
});
