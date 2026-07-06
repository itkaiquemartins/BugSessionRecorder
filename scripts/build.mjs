import { build } from "vite";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { mkdir, copyFile, readFile, writeFile, rm } from "node:fs/promises";
import { existsSync } from "node:fs";

const root = dirname(fileURLToPath(import.meta.url)) + "/..";
const distDir = resolve(root, "dist");

async function main() {
  await rm(distDir, { recursive: true, force: true });
  await mkdir(distDir, { recursive: true });

  console.log("→ building side panel...");
  await build({ configFile: resolve(root, "vite.config.sidepanel.ts") });

  console.log("→ building background + content scripts...");
  const extensionEntries = [
    { name: "background", path: "src/background/index.ts" },
    { name: "content-isolated", path: "src/content/isolated.ts" },
    { name: "content-main", path: "src/content/main-world.ts" },
  ];
  for (const entry of extensionEntries) {
    process.env.BSR_ENTRY_NAME = entry.name;
    process.env.BSR_ENTRY_PATH = entry.path;
    await build({ configFile: resolve(root, "vite.config.extension.ts") });
  }
  delete process.env.BSR_ENTRY_NAME;
  delete process.env.BSR_ENTRY_PATH;

  console.log("→ copying manifest + icons...");
  const manifestRaw = await readFile(resolve(root, "manifest.template.json"), "utf-8");
  await writeFile(resolve(distDir, "manifest.json"), manifestRaw);

  const iconsDir = resolve(root, "public/icons");
  const distIconsDir = resolve(distDir, "icons");
  await mkdir(distIconsDir, { recursive: true });
  // Copy only the sizes the manifest references — not source/master images
  // (e.g. code.png) that may also live in public/icons.
  for (const size of [16, 48, 128]) {
    const filename = `icon${size}.png`;
    const src = resolve(iconsDir, filename);
    if (existsSync(src)) {
      await copyFile(src, resolve(distIconsDir, filename));
    }
  }

  console.log("✓ build complete → dist/");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
