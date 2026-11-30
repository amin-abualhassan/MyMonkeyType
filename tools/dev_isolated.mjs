// Runs the dev server against a scratch data folder (browser checks never
// touch data/). usage: node tools/dev_isolated.mjs <port> <data-dir> [content-dir]
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";

const [port = "4549", dataDir, contentDir] = process.argv.slice(2);
if (!dataDir) {
  console.error(
    "usage: node tools/dev_isolated.mjs <port> <data-dir> [content-dir]",
  );
  process.exit(1);
}
const data = path.resolve(dataDir);
if (data === path.resolve("data")) {
  console.error("refusing to use the real data/ folder");
  process.exit(1);
}
mkdirSync(data, { recursive: true });
const env = { ...process.env, MMT_PORT: port, MMT_DATA_DIR: data };
if (contentDir) env.MMT_CONTENT_DIR = path.resolve(contentDir);
const child = spawn("pnpm", ["dev"], { stdio: "inherit", env, shell: true });
child.on("exit", (code) => process.exit(code ?? 0));
