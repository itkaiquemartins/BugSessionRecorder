import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  root: resolve(__dirname, "src/sidepanel"),
  // Relative base so asset URLs resolve under chrome-extension://<id>/sidepanel/
  // instead of the extension root (absolute "/assets/..." → blank panel).
  base: "./",
  plugins: [react()],
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
    },
  },
  build: {
    outDir: resolve(__dirname, "dist/sidepanel"),
    emptyOutDir: true,
    rollupOptions: {
      input: resolve(__dirname, "src/sidepanel/index.html"),
    },
  },
});
