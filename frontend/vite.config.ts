/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const apiTarget = process.env.API_TARGET ?? "http://localhost:8000";
const port = Number(process.env.WEB_PORT ?? 5173);

export default defineConfig({
  plugins: [react()],
  // The end-to-end tests run their own dev server with a separate cache, so it can run beside `npm run dev`.
  cacheDir: process.env.VITE_CACHE_DIR ?? "node_modules/.vite",
  // Scan every page up front, so lazy pages never trigger a dependency re-bundle and reload.
  optimizeDeps: { entries: ["index.html", "src/pages/*.tsx"] },
  server: {
    port,
    strictPort: true,
    proxy: {
      "/api": { target: apiTarget, changeOrigin: false },
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    css: false,
  },
});
