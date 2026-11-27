import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { diffFingerprints, fingerprint } from "../e2e/data-guard.ts";
import { E2E_DATA_DIR } from "../playwright.config.ts";

const dirs: string[] = [];
function scratch(): string {
  const d = mkdtempSync(path.join(os.tmpdir(), "mmt-guard-"));
  dirs.push(d);
  return d;
}
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("E2E data guard", () => {
  it("the E2E server uses a scratch data folder, never data/", () => {
    expect(path.resolve(E2E_DATA_DIR)).not.toBe(path.resolve("data"));
    expect(path.resolve(E2E_DATA_DIR)).toContain(path.join("e2e", ".tmp"));
  });

  it("sees every added, changed and removed file", () => {
    const d = scratch();
    mkdirSync(path.join(d, "backups", "x"), { recursive: true });
    writeFileSync(path.join(d, "history.jsonl"), "a\n");
    writeFileSync(path.join(d, "user.json"), "{}");
    writeFileSync(path.join(d, "backups", "x", "user.json"), "{}");
    const before = fingerprint(d);
    expect(diffFingerprints(before, fingerprint(d))).toBe("");

    writeFileSync(path.join(d, "history.jsonl"), "a\nb\n");
    rmSync(path.join(d, "user.json"));
    writeFileSync(path.join(d, "backups", "x", "history.jsonl"), "");
    expect(diffFingerprints(before, fingerprint(d)).split("\n").sort()).toEqual(
      [
        "added: backups/x/history.jsonl",
        "changed: history.jsonl",
        "removed: user.json",
      ],
    );
  });
});
