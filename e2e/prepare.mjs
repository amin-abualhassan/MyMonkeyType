// Runs before the e2e dev server starts: fresh scratch copies of content/
// and an empty data folder under e2e/.tmp, so tests can edit content and
// write history without touching the user's files.
import { cpSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tmp = path.join(root, "e2e", ".tmp");

rmSync(tmp, { recursive: true, force: true });
cpSync(path.join(root, "content"), path.join(tmp, "content"), {
  recursive: true,
  filter: (src) => !src.includes("__pycache__"),
});
// test-only snippets (e.g. the 150-line fixture), never in the real content/
cpSync(
  path.join(root, "e2e", "fixtures", "content"),
  path.join(tmp, "content"),
  {
    recursive: true,
  },
);
mkdirSync(path.join(tmp, "data"), { recursive: true });
console.log(`e2e scratch ready in ${tmp}`);
