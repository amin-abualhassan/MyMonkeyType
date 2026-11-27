/**
 * Playwright global setup: proves that an E2E run never touches the user's
 * real data/. It fingerprints every file under data/ before the run and
 * returns the teardown, which fails the run if any byte changed, a file was
 * added or a file disappeared. The suite's own server writes to the scratch
 * folder from MMT_DATA_DIR (playwright.config.ts) instead.
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { E2E_DATA_DIR } from "../playwright.config.ts";

export const REAL_DATA_DIR = path.resolve("data");

/** sha256 of every file under `dir`, by posix path relative to it. */
export function fingerprint(dir: string): Map<string, string> {
  const out = new Map<string, string>();
  if (!existsSync(dir)) return out;
  const walk = (at: string) => {
    for (const name of readdirSync(at)) {
      const full = path.join(at, name);
      if (statSync(full).isDirectory()) walk(full);
      else
        out.set(
          path.relative(dir, full).split(path.sep).join("/"),
          createHash("sha256").update(readFileSync(full)).digest("hex"),
        );
    }
  };
  walk(dir);
  return out;
}

/** What changed between two fingerprints ("" = nothing). */
export function diffFingerprints(
  before: Map<string, string>,
  after: Map<string, string>,
): string {
  const lines: string[] = [];
  for (const [file, hash] of before) {
    if (!after.has(file)) lines.push(`removed: ${file}`);
    else if (after.get(file) !== hash) lines.push(`changed: ${file}`);
  }
  for (const file of after.keys())
    if (!before.has(file)) lines.push(`added: ${file}`);
  return lines.join("\n");
}

export default function globalSetup(): () => void {
  if (path.resolve(E2E_DATA_DIR) === REAL_DATA_DIR) {
    throw new Error("the E2E data folder must not be the real data/");
  }
  const before = fingerprint(REAL_DATA_DIR);
  return () => {
    const changes = diffFingerprints(before, fingerprint(REAL_DATA_DIR));
    if (changes) {
      throw new Error(
        `the E2E run changed the real data/ folder (is the app on :4545 in use?):\n${changes}`,
      );
    }
    console.log(
      `data guard: data/ unchanged (${before.size} files, byte-for-byte)`,
    );
  };
}
