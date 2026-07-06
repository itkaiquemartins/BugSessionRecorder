import { resolve } from "node:path";
import { defineConfig } from "vite";

// Background + content scripts must each be a fully self-contained, single-
// entry IIFE bundle (no code-splitting, no dynamic import()) so they keep
// working under strict host-page CSP. Rollup refuses multi-entry iife/umd
// output when entries share chunks, so scripts/build.mjs runs this config
// three times (once per entry), selecting the entry via env vars.
const entryName = process.env.BSR_ENTRY_NAME;
const entryPath = process.env.BSR_ENTRY_PATH;
if (!entryName || !entryPath) {
  throw new Error("BSR_ENTRY_NAME and BSR_ENTRY_PATH must be set (see scripts/build.mjs)");
}

export default defineConfig({
  // Vite copies publicDir into outDir on every build by default. Since this
  // config runs 3 times (once per entry) with emptyOutDir:false, that would
  // dump all of public/ (including source assets like icons/code.png) into
  // dist/ three times over. scripts/build.mjs copies exactly the icon files
  // the manifest needs, so disable Vite's automatic copy here.
  publicDir: false,
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
    },
  },
  build: {
    outDir: resolve(__dirname, "dist"),
    emptyOutDir: false,
    minify: false,
    target: "es2020",
    rollupOptions: {
      input: { [entryName]: resolve(__dirname, entryPath) },
      output: {
        format: "iife",
        entryFileNames: "[name].js",
      },
    },
  },
});
