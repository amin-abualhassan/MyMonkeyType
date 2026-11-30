import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { dataPlugin } from "./plugins/data-plugin.ts";
import { contentPlugin } from "./plugins/content-plugin.ts";
import { graderPlugin } from "./plugins/grader-plugin.ts";

const appDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(appDir, "..");

// MMT_PORT / MMT_DATA_DIR / MMT_CONTENT_DIR let the e2e suite run its own
// server against scratch copies, so tests never touch the user's real files.
const port = Number(process.env["MMT_PORT"] ?? 4545);
const dataDir = path.resolve(
  process.env["MMT_DATA_DIR"] ?? path.join(repoRoot, "data"),
);
const contentDir = path.resolve(
  process.env["MMT_CONTENT_DIR"] ?? path.join(repoRoot, "content"),
);

const content = contentPlugin({ contentDir });
const grader = graderPlugin({ contentDir, getIndex: content.getIndex });

export default defineConfig({
  root: appDir,
  plugins: [
    react(),
    tailwindcss(),
    dataPlugin({
      dataDir,
      contentDir,
      health: () => ({ grader: grader.pool.health() }),
    }),
    grader,
    content,
  ],
  server: {
    port,
    strictPort: true,
    host: "localhost",
    open: process.env["MMT_OPEN"] === "1",
  },
  // Monaco's own module graph has files named …telemetry…, …Tracker…,
  // pixelRatio…; pre-bundling folds them into a few chunks, so the browser
  // never requests such a URL (an ad blocker would block it). Listed here so
  // it never depends on the dependency scan finding them.
  optimizeDeps: {
    include: [
      "monaco-editor/editor/editor.api.js",
      "monaco-editor/editor/contrib/bracketMatching/browser/bracketMatching.js",
      "monaco-editor/editor/contrib/suggest/browser/suggestController.js",
      "monaco-editor/editor/contrib/wordOperations/browser/wordOperations.js",
      "monaco-editor/languages/definitions/python/python.js",
    ],
  },
  preview: { port, strictPort: true },
  build: { outDir: path.join(repoRoot, "dist") },
});
