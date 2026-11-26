import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { dataPlugin } from "./plugins/data-plugin.ts";

const appDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(appDir, "..");

// MMT_PORT / MMT_DATA_DIR let the e2e suite run its own server against a
// scratch data folder, so tests never touch the user's real history.
const port = Number(process.env["MMT_PORT"] ?? 4545);
const dataDir = path.resolve(
  process.env["MMT_DATA_DIR"] ?? path.join(repoRoot, "data"),
);

export default defineConfig({
  root: appDir,
  plugins: [react(), tailwindcss(), dataPlugin({ dataDir })],
  server: {
    port,
    strictPort: true,
    host: "localhost",
    open: process.env["MMT_OPEN"] === "1",
  },
  preview: { port, strictPort: true },
  build: { outDir: path.join(repoRoot, "dist") },
});
